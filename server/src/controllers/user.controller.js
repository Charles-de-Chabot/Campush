const User = require('../models/User.model');
const Notification = require('../models/Notification.model');
const { validateAndLocatePoint } = require('../utils/geofencing');

/**
 * Active ou désactive le Mode Radar (opt-in RGPD) et met à jour la position de l'utilisateur
 */
exports.updateRadarAndPosition = async (req, res) => {
  try {
    const { isRadarActive, lng, lat, id_floor } = req.body;

    if (typeof isRadarActive === 'boolean') {
      req.user.isRadarActive = isRadarActive;
    }

    if (lng !== undefined && lat !== undefined) {
      const geoCheck = await validateAndLocatePoint(Number(lng), Number(lat), id_floor);
      req.user.currentPosition = {
        type: 'Point',
        coordinates: [Number(lng), Number(lat)],
      };
      req.user.id_building = geoCheck.building ? geoCheck.building._id : null;
      req.user.id_floor = geoCheck.floorId;
    } else if (id_floor !== undefined) {
      req.user.id_floor = id_floor;
    }

    await req.user.save();

    res.json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du Mode Radar.',
      error: error.message,
    });
  }
};

/**
 * Récupère les utilisateurs actuellement en Mode Radar actif sur le campus
 */
exports.getActiveRadarUsers = async (req, res) => {
  try {
    const radarUsers = await User.find({
      isActive: true,
      isRadarActive: true,
    }).select('prenom nom nickname role avatar currentPosition id_building id_floor updatedAt');

    res.json({
      success: true,
      users: radarUsers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs du Radar.',
      error: error.message,
    });
  }
};

/**
 * Récupère les notifications de l'utilisateur connecté
 */
exports.getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ id_user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({
      success: true,
      notifications,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notifications.',
      error: error.message,
    });
  }
};

/**
 * Marque toutes les notifications de l'utilisateur comme lues (isOpen = true)
 */
exports.markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { id_user: req.user._id, isOpen: false },
      { $set: { isOpen: true } }
    );

    res.json({
      success: true,
      message: 'Notifications marquées comme lues.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des notifications.',
      error: error.message,
    });
  }
};

/**
 * Met à jour le profil utilisateur (nickname, prénom, nom, téléphone, filière, photo avatar)
 * ainsi que ses préférences d'appareil (notifications, puissance des vibrations, affichage)
 */
exports.updateProfileAndSettings = async (req, res) => {
  try {
    const user = req.user;
    const {
      prenom,
      nom,
      nickname,
      telephone,
      filiere,
      removeAvatar,
      preferences,
    } = req.body;

    // 1. Vérification d'unicité du nickname s'il est modifié
    if (nickname !== undefined && nickname.trim() !== user.nickname) {
      const cleanNick = nickname.trim();
      if (cleanNick.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Le nickname doit contenir au moins 2 caractères.',
        });
      }
      const existingNick = await User.findOne({
        nickname: cleanNick,
        _id: { $ne: user._id },
      });
      if (existingNick) {
        return res.status(409).json({
          success: false,
          message: 'Ce nickname est déjà utilisé par un autre membre du campus.',
        });
      }
      user.nickname = cleanNick;
    }

    if (prenom !== undefined && prenom.trim()) user.prenom = prenom.trim();
    if (nom !== undefined && nom.trim()) user.nom = nom.trim();
    if (telephone !== undefined) user.telephone = String(telephone).trim();
    if (filiere !== undefined) user.filiere = String(filiere).trim();

    // 2. Gestion de la photo de profil (upload Multer ou suppression)
    if (req.file) {
      user.avatar = `/uploads/${req.file.filename}`;
    } else if (removeAvatar === 'true' || removeAvatar === true) {
      user.avatar = null;
    }

    // 3. Mise à jour des préférences (envoyées en JSON stringifié via FormData ou en objet direct)
    if (preferences !== undefined) {
      let parsedPrefs = preferences;
      if (typeof preferences === 'string') {
        try {
          parsedPrefs = JSON.parse(preferences);
        } catch (e) {
          parsedPrefs = null;
        }
      }

      if (parsedPrefs && typeof parsedPrefs === 'object') {
        user.preferences = {
          notifications: {
            ...(user.preferences?.notifications?.toObject?.() || user.preferences?.notifications || {}),
            ...(parsedPrefs.notifications || {}),
          },
          haptics: {
            ...(user.preferences?.haptics?.toObject?.() || user.preferences?.haptics || {}),
            ...(parsedPrefs.haptics || {}),
          },
          display: {
            ...(user.preferences?.display?.toObject?.() || user.preferences?.display || {}),
            ...(parsedPrefs.display || {}),
          },
        };
      }
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profil et paramètres mis à jour avec succès.',
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des paramètres.',
      error: error.message,
    });
  }
};


