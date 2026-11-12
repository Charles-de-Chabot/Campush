const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const connectDB = require('../src/config/db');
const User = require('../src/models/User.model');
const MapModel = require('../src/models/Map.model');
const Building = require('../src/models/Building.model');
const Signalment = require('../src/models/Signalment.model');
const Conversation = require('../src/models/Conversation.model');
const Message = require('../src/models/Message.model');
const Notification = require('../src/models/Notification.model');

const seedCampus = async () => {
  try {
    await connectDB();

    console.log('🧹 Nettoyage des 7 collections existantes...');
    await Promise.all([
      User.deleteMany({}),
      MapModel.deleteMany({}),
      Building.deleteMany({}),
      Signalment.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    // -------------------------------------------------------------------------
    // 1. COLLECTION MAPS — Périmètre Global L'IDEM Le Soler (GeoJSON [Lng, Lat])
    // -------------------------------------------------------------------------
    console.log("🗺️  Création du polygone de géofencing global (L'IDEM - Le Soler)...");
    const campusMap = await MapModel.create({
      label: "Campus L'IDEM - Le Soler (Périmètre Global)",
      cartography: {
        type: 'Polygon',
        coordinates: [
          [
            [2.793538, 42.680108],
            [2.795147, 42.680148],
            [2.795254, 42.679201],
            [2.794933, 42.678862],
            [2.792143, 42.678610],
            [2.792089, 42.679044],
            [2.793484, 42.679241],
            [2.793538, 42.680108],
          ],
        ],
      },
    });

    // -------------------------------------------------------------------------
    // 2. COLLECTION BUILDINGS — Les 4 Zones du Campus (avec sous-documents floors)
    // Coordonnées haute précision calées sur les contours exacts des bâtiments OSM
    // -------------------------------------------------------------------------
    console.log('🏢 Création des 4 bâtiments et zones du campus...');
    const [batimentPrincipal, studios, cafeteria, parkingEtudiant] = await Building.insertMany([
      {
        label: 'Bâtiment Principal',
        id_map: campusMap._id,
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [2.794418, 42.679826],
              [2.794846, 42.679878],
              [2.794879, 42.679681],
              [2.794935, 42.679686],
              [2.794995, 42.679360],
              [2.794511, 42.679306],
              [2.794418, 42.679826],
            ],
          ],
        },
        floors: [
          { level: 0, label: 'Rez-de-chaussée (Accueil & Admin)' },
          { level: 1, label: '1er étage (Salles Design & Dev)' },
          { level: 2, label: '2e étage (Animation 2D/3D & Audio)' },
        ],
      },
      {
        label: 'Studios',
        id_map: campusMap._id,
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [2.793685, 42.679947],
              [2.793831, 42.679962],
              [2.793838, 42.679922],
              [2.794024, 42.679932],
              [2.794017, 42.679952],
              [2.794176, 42.679967],
              [2.794189, 42.679893],
              [2.794229, 42.679898],
              [2.794289, 42.679459],
              [2.794402, 42.679469],
              [2.794428, 42.679331],
              [2.794070, 42.679291],
              [2.794043, 42.679375],
              [2.793971, 42.679365],
              [2.793937, 42.679617],
              [2.793758, 42.679602],
              [2.793685, 42.679947],
            ],
          ],
        },
        floors: [{ level: 0, label: 'Rez-de-chaussée (Plateaux & Studios)' }],
      },
      {
        label: 'Cafétéria',
        id_map: campusMap._id,
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [2.794545, 42.679102],
              [2.794705, 42.679116],
              [2.794722, 42.678980],
              [2.794562, 42.678966],
              [2.794545, 42.679102],
            ],
          ],
        },
        floors: [{ level: 0, label: 'Rez-de-chaussée (Espace Détente & Repas)' }],
      },
      {
        label: 'Parking Étudiant',
        id_map: campusMap._id,
        polygon: {
          type: 'Polygon',
          coordinates: [
            [
              [2.792150, 42.678685],
              [2.792587, 42.678835],
              [2.792862, 42.678935],
              [2.793274, 42.679005],
              [2.793452, 42.679035],
              [2.793494, 42.678790],
              [2.793274, 42.678758],
              [2.792587, 42.678675],
              [2.792165, 42.678635],
              [2.792150, 42.678685],
            ],
          ],
        },
        floors: [{ level: 0, label: 'Extérieur (Stationnement)' }],
      },
    ]);

    const rdcPrincipal = batimentPrincipal.floors.find((f) => f.level === 0)._id;
    const etage1Principal = batimentPrincipal.floors.find((f) => f.level === 1)._id;
    const etage2Principal = batimentPrincipal.floors.find((f) => f.level === 2)._id;
    const rdcStudios = studios.floors[0]._id;
    const rdcCafeteria = cafeteria.floors[0]._id;
    const rdcParking = parkingEtudiant.floors[0]._id;

    // -------------------------------------------------------------------------
    // 3. COLLECTION USERS — Comptes RBAC (admin, bde, agent, user)
    // -------------------------------------------------------------------------
    console.log('👥 Création des comptes utilisateurs...');
    const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || 'Password123!';
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const hashedPassword = await bcrypt.hash(defaultPassword, saltRounds);

    const [adminUser, bdeUser, agentUser, studentUser1, studentUser2] = await User.insertMany([
      {
        prenom: 'Claire',
        nom: 'Direction',
        nickname: 'admin_lidem',
        email: process.env.SEED_ADMIN_EMAIL || 'admin@lidem.eu',
        mdp: hashedPassword,
        role: 'admin',
        isActive: true,
        isRadarActive: false,
        currentPosition: { type: 'Point', coordinates: [2.79468, 42.67958] },
        id_building: batimentPrincipal._id,
        id_floor: rdcPrincipal,
      },
      {
        prenom: 'Thomas',
        nom: 'BDE',
        nickname: 'bde_lidem',
        email: process.env.SEED_BDE_EMAIL || 'bde@lidem.eu',
        mdp: hashedPassword,
        role: 'bde',
        isActive: true,
        isRadarActive: true,
        currentPosition: { type: 'Point', coordinates: [2.79464, 42.67952] },
        id_building: batimentPrincipal._id,
        id_floor: rdcPrincipal,
      },
      {
        prenom: 'Marc',
        nom: 'Maintenance',
        nickname: 'tech_marc',
        email: process.env.SEED_AGENT_EMAIL || 'agent@lidem.eu',
        mdp: hashedPassword,
        role: 'agent',
        isActive: true,
        isRadarActive: true,
        currentPosition: { type: 'Point', coordinates: [2.79402, 42.67965] },
        id_building: studios._id,
        id_floor: rdcStudios,
      },
      {
        prenom: 'Lucas',
        nom: 'Martin',
        nickname: 'lucas_dev',
        email: process.env.SEED_USER_EMAIL || 'etudiant@lidem.eu',
        mdp: hashedPassword,
        role: 'user',
        isActive: true,
        isRadarActive: true,
        currentPosition: { type: 'Point', coordinates: [2.79471, 42.67961] },
        id_building: batimentPrincipal._id,
        id_floor: etage1Principal,
      },
      {
        prenom: 'Emma',
        nom: 'Bernard',
        nickname: 'emma_3d',
        email: 'emma@lidem.eu',
        mdp: hashedPassword,
        role: 'user',
        isActive: true,
        isRadarActive: true,
        currentPosition: { type: 'Point', coordinates: [2.79462, 42.67906] },
        id_building: cafeteria._id,
        id_floor: rdcCafeteria,
      },
    ]);

    // -------------------------------------------------------------------------
    // 4. COLLECTION SIGNALEMENTS — Les Pushes Polymorphiques sur le Campus
    // -------------------------------------------------------------------------
    console.log('📌 Création des Pushes géolocalisés (Incidents, Objets, Events)...');
    const now = new Date();
    const inFourHours = new Date(now.getTime() + 4 * 60 * 60 * 1000);

    const pushes = await Signalment.insertMany([
      // Push 1 : Parking Étudiant (RDC / Extérieur) — Alerte véhicule
      {
        type: 'incident',
        isActive: true,
        id_user: studentUser1._id,
        position: { type: 'Point', coordinates: [2.79295, 42.67891] },
        id_building: parkingEtudiant._id,
        id_floor: rdcParking,
        boosters: [studentUser1._id, studentUser2._id],
        incidentDetails: {
          titre: 'Phares laissés allumés (Clio rouge)',
          description:
            "Une Clio rouge garée près de l'entrée ouest du parking a laissé ses feux de croisement allumés (Plaque AB-123-CD).",
          statut: 'en_attente',
          id_agent: null,
          medias: [],
        },
      },
      // Push 2 : Cafétéria (RDC) — Objet trouvé
      {
        type: 'lost_object',
        isActive: true,
        id_user: studentUser2._id,
        position: { type: 'Point', coordinates: [2.79463, 42.67905] },
        id_building: cafeteria._id,
        id_floor: rdcCafeteria,
        boosters: [studentUser2._id],
        foundObjectDetails: {
          label: 'Gourde isotherme noire Qwetch',
          description:
            'Trouvée à côté des micro-ondes de la cafétéria à 12h30. Je la dépose à l’accueil du Bâtiment Principal.',
          statut: 'a_l_accueil',
          medias: [],
        },
      },
      // Push 3 : Studios (RDC) — Panne en cours de traitement par Marc
      {
        type: 'incident',
        isActive: true,
        id_user: studentUser1._id,
        position: { type: 'Point', coordinates: [2.79401, 42.67963] },
        id_building: studios._id,
        id_floor: rdcStudios,
        boosters: [studentUser1._id, bdeUser._id],
        incidentDetails: {
          titre: 'Éclairage LED plateau vert HS',
          description:
            'Le panneau LED droit du fond vert dans le Studio Image ne s’allume plus (faux contact sur l’alimentation).',
          statut: 'en_cours',
          id_agent: agentUser._id,
          medias: [],
        },
      },
      // Push 4 : Bâtiment Principal (RDC) — Événement BDE
      {
        type: 'event',
        isActive: true,
        id_user: bdeUser._id,
        position: { type: 'Point', coordinates: [2.79469, 42.67954] },
        id_building: batimentPrincipal._id,
        id_floor: rdcPrincipal,
        boosters: [bdeUser._id, studentUser1._id, studentUser2._id],
        eventDetails: {
          label: 'Tournoi Smash Bros & Pizza Party BDE',
          description:
            'Rendez-vous dans le hall du RDC dès 17h30 pour le tournoi inter-promos Dev vs Animation !',
          startDate: now,
          endDate: inFourHours,
          medias: [],
        },
      },
      // Push 5 : Bâtiment Principal (1er étage) — Panne en attente
      {
        type: 'incident',
        isActive: true,
        id_user: studentUser1._id,
        position: { type: 'Point', coordinates: [2.79473, 42.67962] },
        id_building: batimentPrincipal._id,
        id_floor: etage1Principal,
        boosters: [studentUser1._id, studentUser2._id],
        incidentDetails: {
          titre: 'Vidéoprojecteur Salle 104 sans signal HDMI',
          description:
            'Le câble HDMI mural du vidéoprojecteur de la salle 104 (1er étage) clignote et perd le signal toutes les 10 secondes.',
          statut: 'en_attente',
          id_agent: null,
          medias: [],
        },
      },
      // Push 6 : Bâtiment Principal (2e étage) — Objet trouvé
      {
        type: 'lost_object',
        isActive: true,
        id_user: studentUser2._id,
        position: { type: 'Point', coordinates: [2.79465, 42.67971] },
        id_building: batimentPrincipal._id,
        id_floor: etage2Principal,
        boosters: [],
        foundObjectDetails: {
          label: 'Stylet Wacom Pro Pen 2',
          description:
            'Oublié sur le poste 12 de la salle Animation 3D au 2e étage. Disponible auprès de moi en salle 202.',
          statut: 'avec_moi',
          medias: [],
        },
      },
      // Push 7 : Bâtiment Principal (RDC) — Annonce Officielle Direction (Admin)
      {
        type: 'admin_announcement',
        isActive: true,
        id_user: adminUser._id,
        position: { type: 'Point', coordinates: [2.79482, 42.67948] },
        id_building: batimentPrincipal._id,
        id_floor: rdcPrincipal,
        boosters: [adminUser._id, bdeUser._id, studentUser1._id],
        adminAnnouncementDetails: {
          label: 'Masterclass Ubisoft & Conférence Direction',
          description:
            'Présence obligatoire de toutes les promos Dev & Animation à 14h00 dans l’Espace Culturel (RDC) pour la conférence annuelle.',
          priorite: 'important',
          medias: [],
        },
      },
    ]);

    // -------------------------------------------------------------------------
    // 5. COLLECTIONS CONVERSATIONS, MESSAGES & NOTIFS
    // -------------------------------------------------------------------------
    console.log('💬 Création d’une conversation et de notifications de démonstration...');
    const conv = await Conversation.create({
      participants: [studentUser1._id, agentUser._id],
      id_signalement: pushes[2]._id, // Panne Studio Image
      isActive: true,
    });

    await Message.insertMany([
      {
        id_conversation: conv._id,
        id_sender: agentUser._id,
        content: 'Salut Lucas, je suis aux Studios, je remplace le bloc secteur du panneau LED d’ici 15 minutes.',
        metadata: { pushId: pushes[2]._id },
        readAt: now,
        isActive: true,
      },
      {
        id_conversation: conv._id,
        id_sender: studentUser1._id,
        content: 'Super merci Marc ! On reprend le tournage juste après.',
        metadata: null,
        readAt: null,
        isActive: true,
      },
    ]);

    await Notification.insertMany([
      {
        id_user: studentUser1._id,
        id_signalement: pushes[2]._id,
        label: '🔧 Ton Push "Éclairage LED plateau vert HS" est maintenant EN COURS (pris en charge par Marc).',
        isOpen: false,
      },
      {
        id_user: studentUser1._id,
        id_signalement: pushes[3]._id,
        label: '📅 Nouvel Event sur le campus : "Tournoi Smash Bros & Pizza Party BDE" au RDC !',
        isOpen: false,
      },
    ]);

    // Synchronisation explicite des index 2dsphere
    await Promise.all([
      User.syncIndexes(),
      MapModel.syncIndexes(),
      Building.syncIndexes(),
      Signalment.syncIndexes(),
      Message.syncIndexes(),
    ]);

    console.log('\n✨ SEED CAMPUSH TERMINÉ AVEC SUCCÈS !');
    console.log('------------------------------------------------------------');
    console.log(`🔑 Mot de passe commun : ${defaultPassword}`);
    console.log(`   - Admin   : ${adminUser.email}`);
    console.log(`   - BDE     : ${bdeUser.email}`);
    console.log(`   - Agent   : ${agentUser.email}`);
    console.log(`   - Étudiant: ${studentUser1.email} / emma@lidem.eu`);
    console.log('------------------------------------------------------------');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur lors du seed :', err);
    process.exit(1);
  }
};

seedCampus();

