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

