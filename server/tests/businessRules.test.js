const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const User = require('../src/models/User.model');
const Signalment = require('../src/models/Signalment.model');

const signToken = (user) => {
  const secret =
    process.env.JWT_SECRET ||
    'campush_lidem_2026_super_secret_jwt_key_a_changer_en_prod';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn });
};

// Données de test
let studentToken;
let agentToken;
let adminToken;
let studentUser;
let agentUser;
let adminUser;

beforeAll(async () => {
  const mongoUri =
    process.env.MONGO_URI ||
    'mongodb://admin:campush_secret_2026@campush-mongodb:27017/campush?authSource=admin';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }

  // Récupération ou création des utilisateurs types pour les tests
  studentUser =
    (await User.findOne({ email: 'etudiant@lidem.school' })) ||
    (await User.findOne({ nickname: 'test_etudiant' }));
  agentUser =
    (await User.findOne({ role: 'agent' })) ||
    (await User.findOne({ nickname: 'test_agent' }));
  adminUser =
    (await User.findOne({ role: 'admin' })) ||
    (await User.findOne({ nickname: 'test_admin' }));

  if (!studentUser) {
    studentUser = await User.create({
      prenom: 'Test',
      nom: 'Etudiant',
      nickname: 'test_etudiant',
      email: 'test.etudiant@lidem.school',
      mdp: 'password123',
      role: 'user',
    });
  }

  if (!agentUser) {
    agentUser = await User.create({
      prenom: 'Test',
      nom: 'Agent',
      nickname: 'test_agent',
      email: 'tech.maintenance@externe.fr',
      mdp: 'password123',
      role: 'agent',
    });
  }

  if (!adminUser) {
    adminUser = await User.create({
      prenom: 'Test',
      nom: 'Admin',
      nickname: 'test_admin',
      email: 'admin.direction@lidem.eu',
      mdp: 'password123',
      role: 'admin',
    });
  }

  studentToken = signToken(studentUser);
  agentToken = signToken(agentUser);
  adminToken = signToken(adminUser);
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Règles Métier — RepairMap / Campush', () => {
  describe('1. Authentification & Attribution des Rôles par Domaine', () => {
    it('Attribue le rôle "user" pour une adresse @lidem.school', async () => {
      const email = `test.student.${Date.now()}@lidem.school`;
      const res = await request(app).post('/api/auth/register').send({
        prenom: 'Nouveau',
        nom: 'Student',
        nickname: `stud_${Date.now()}`,
        email,
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('user');
    });

    it('Attribue le rôle "admin" pour une adresse @lidem.eu', async () => {
      const email = `test.prof.${Date.now()}@lidem.eu`;
      const res = await request(app).post('/api/auth/register').send({
        prenom: 'Nouveau',
        nom: 'Prof',
        nickname: `prof_${Date.now()}`,
        email,
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('admin');
    });

    it('Attribue le rôle "agent" pour un prestataire externe (sans @lidem)', async () => {
      const email = `reparation.${Date.now()}@depannage-express.fr`;
      const res = await request(app).post('/api/auth/register').send({
        prenom: 'Reparateur',
        nom: 'Externe',
        nickname: `agent_${Date.now()}`,
        email,
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.role).toBe('agent');
    });
  });

  describe('2. Géofencing & Création de Signalement', () => {
    it('Refuse un signalement situé en dehors du périmètre du campus (Hors-Zone)', async () => {
      const res = await request(app)
        .post('/api/signalements')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          type: 'incident',
          titre: 'Panne à Perpignan centre',
          description: 'En dehors de L\'IDEM',
          lng: 2.8956, // Perpignan centre (hors campus)
          lat: 42.6986,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/Hors-zone/i);
    });

    it('Accepte un signalement dans l\'enceinte du campus L\'IDEM Le Soler', async () => {
      const res = await request(app)
        .post('/api/signalements')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          type: 'incident',
          titre: 'Projecteur en panne Test',
          description: 'Lampe HS en salle 102',
          lng: 2.7941,
          lat: 42.67945,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.signalment).toBeDefined();
      expect(res.body.signalment.type).toBe('incident');
    });
  });

  describe('3. Requêtes Géospatiales MongoDB ($near)', () => {
    it('Retourne les signalements triés par proximité via GET /api/signalements/nearby', async () => {
      const res = await request(app)
        .get('/api/signalements/nearby?lng=2.7941&lat=42.67945&maxDistance=200')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.signalments)).toBe(true);
      expect(res.body.signalments.length).toBeGreaterThan(0);
    });
  });

  describe('4. Contrôle d\'Accès & Workflow des Pannes (Agent / Admin)', () => {
    let incidentId;

    beforeAll(async () => {
      // Création d'un incident pour tester la prise en charge
      const inc = await Signalment.create({
        type: 'incident',
        isActive: true,
        id_user: studentUser._id,
        position: { type: 'Point', coordinates: [2.7941, 42.67945] },
        incidentDetails: {
          titre: 'Écran tactile défectueux',
          description: 'Ne répond plus',
          statut: 'en_attente',
        },
      });
      incidentId = inc._id;
    });

    it('Refuse la prise en charge ou résolution d\'une panne par un simple étudiant (403)', async () => {
      const res = await request(app)
        .patch(`/api/signalements/${incidentId}/status`)
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ statut: 'en_cours', assignToMe: true });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Autorise un Agent de maintenance à passer la panne "en_cours" et s\'y assigner (200)', async () => {
      const res = await request(app)
        .patch(`/api/signalements/${incidentId}/status`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ statut: 'en_cours', assignToMe: true });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.signalment.incidentDetails.statut).toBe('en_cours');
      expect(String(res.body.signalment.incidentDetails.id_agent._id || res.body.signalment.incidentDetails.id_agent)).toBe(String(agentUser._id));
    });

    it('Autorise un Agent à marquer la panne comme "resolu" (200)', async () => {
      const res = await request(app)
        .patch(`/api/signalements/${incidentId}/status`)
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ statut: 'resolu' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.signalment.incidentDetails.statut).toBe('resolu');
    });
  });
});
