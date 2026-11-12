const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const Building = require('../models/Building.model');
const Notification = require('../models/Notification.model');

const WELCOME_NOTIFICATION_TEXT =
  "Bienvenue sur Campush (L'IDEM Le Soler)\n\n" +
  "Campush est la carte interactive en direct du campus. Son objectif est simple : signaler rapidement une panne matérielle à l'équipe technique, retrouver un objet perdu et suivre les événements et annonces de l'école.\n\n" +
  "• + Push : Signalez une panne ou un objet trouvé à votre position (RDC ou étages).\n" +
  "• Booster : Votez sur une panne pour remonter son niveau d'urgence.\n" +
  "• Radar & Chat : Localisez vos camarades sur le campus et échangez en direct.\n\n" +
  "Rappel : Les signalements ne sont autorisés que dans le périmètre de l'école. Si vous faites partie du BDE, contactez l'administration pour activer votre accès BDE.";

const signToken = (user) => {
  const secret = process.env.JWT_SECRET || 'campush_lidem_2026_super_secret_jwt_key_a_changer_en_prod';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn });
};

exports.register = async (req, res) => {
  try {
    const { prenom, nom, nickname, email, password } = req.body;
    if (!prenom || !nom || !nickname || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez renseigner tous les champs obligatoires.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Attribution automatique du rôle selon le domaine de l'adresse email :
    // - @lidem.school -> 'user' (Étudiant, et futur BDE en attente de validation Admin)
    // - @lidem.eu     -> 'admin' (Administration & Professeurs L'IDEM)
    // - sans @lidem   -> 'agent' (Service de réparation / Maintenance)
    let assignedRole = 'user';
    if (normalizedEmail.endsWith('@lidem.school')) {
      assignedRole = 'user';
    } else if (normalizedEmail.endsWith('@lidem.eu')) {
      assignedRole = 'admin';
    } else if (!normalizedEmail.includes('@lidem')) {
      assignedRole = 'agent';
    } else {
      return res.status(400).json({
        success: false,
        message: 'Veuillez renseigner une adresse email valide.',
      });
    }

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { nickname: nickname.trim() }],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Cet email ou ce pseudo est déjà utilisé.',
      });
    }

    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Position par défaut : Bâtiment Principal RDC
    const batPrincipal = await Building.findOne({ label: 'Bâtiment Principal' });
    const rdcFloor = batPrincipal?.floors?.find((f) => f.level === 0)?._id || null;

    const user = await User.create({
      prenom: prenom.trim(),
      nom: nom.trim(),
      nickname: nickname.trim(),
      email: normalizedEmail,
      mdp: hashedPassword,
      role: assignedRole,
      isActive: true,
      isRadarActive: false,
      currentPosition: {
        type: 'Point',
        coordinates: [2.794664, 42.679556],
      },
      id_building: batPrincipal?._id || null,
      id_floor: rdcFloor,
    });

    // Crée automatiquement la notification explicative de bienvenue (une fois lue, elle ne gêne plus)
    await Notification.create({
      id_user: user._id,
      label: WELCOME_NOTIFICATION_TEXT,
      isOpen: false,
    });

    const token = signToken(user);
    const userObj = user.toObject();
    delete userObj.mdp;

    res.status(201).json({
      success: true,
      token,
      user: userObj,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du compte.',
      error: error.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez fournir votre email et votre mot de passe.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+mdp');
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides ou compte inactif.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.mdp);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides.',
      });
    }

    const token = signToken(user);
    const userObj = user.toObject();
    delete userObj.mdp;

    res.json({
      success: true,
      token,
      user: userObj,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la connexion.',
      error: error.message,
    });
  }
};

exports.getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
};

