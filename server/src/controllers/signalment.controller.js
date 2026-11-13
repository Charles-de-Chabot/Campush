const Signalment = require('../models/Signalment.model');
const Notification = require('../models/Notification.model');
const Building = require('../models/Building.model');
const User = require('../models/User.model');
const { validateAndLocatePoint } = require('../utils/geofencing');

/**
 * Récupère les signalements proches d'un point GPS grâce à la requête géospatiale $near de MongoDB
 * Ex: GET /api/signalements/nearby?lng=2.7941&lat=42.67945&maxDistance=50
 */
exports.getNearbySignalments = async (req, res) => {
  try {
    const { lng, lat, maxDistance = 100, type } = req.query;

    if (lng === undefined || lat === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Les coordonnées GPS (lng, lat) sont obligatoires pour la recherche géospatiale.',
      });
    }

    const filter = {
      isActive: true,
      position: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [Number(lng), Number(lat)],
          },
          $maxDistance: Number(maxDistance), // en mètres
        },
      },
    };

    if (type) {
      filter.type = type;
    }

    const signalments = await Signalment.find(filter)
      .populate('id_user', 'prenom nom nickname role avatar')
      .populate('id_building', 'label floors')
      .populate('incidentDetails.id_agent', 'prenom nom nickname role');

    res.json({
      success: true,
      count: signalments.length,
      maxDistance: Number(maxDistance),
      signalments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche géospatiale des Pushes proches.',
      error: error.message,
    });
  }
};

/**
 * Récupère tous les Pushes actifs (avec filtrage optionnel par type, bâtiment et étage)
 */
exports.getAllSignalments = async (req, res) => {
  try {
    const { type, id_building, id_floor } = req.query;
    const filter = { isActive: true };

    if (
      type &&
      ['incident', 'lost_object', 'event', 'admin_announcement'].includes(type)
    ) {
      filter.type = type;
    }

    if (id_building) {
      filter.id_building = id_building;
    }

    if (id_floor) {
      filter.id_floor = id_floor;
    }

    const signalments = await Signalment.find(filter)
      .populate('id_user', 'prenom nom nickname role avatar')
      .populate('id_building', 'label floors')
      .populate('incidentDetails.id_agent', 'prenom nom nickname role')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: signalments.length,
      signalments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des Pushes.',
      error: error.message,
    });
  }
};

/**
 * Récupère uniquement les Pushes créés par l'utilisateur connecté
 */
exports.getMySignalments = async (req, res) => {
  try {
    const signalments = await Signalment.find({
      id_user: req.user._id,
      isActive: true,
    })
      .populate('id_user', 'prenom nom nickname role avatar')
      .populate('id_building', 'label floors')
      .populate('incidentDetails.id_agent', 'prenom nom nickname role')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      signalments,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de vos Pushes.',
      error: error.message,
    });
  }
};

/**
 * Crée un nouveau Push géolocalisé avec contrôle strict du géofencing L'IDEM
 */
exports.createSignalment = async (req, res) => {
  try {
    const {
      type,
      lng,
      lat,
      id_floor,
      titre,
      label,
      description,
      startDate,
      endDate,
      objetStatut,
      priorite,
    } = req.body;

    if (!type || lng === undefined || lat === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Le type de Push et les coordonnées GPS (lng, lat) sont obligatoires.',
      });
    }

    // Seuls les membres du BDE ('bde') ou l'Administration ('admin') peuvent publier un Event
    if (type === 'event' && !['bde', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Seuls le BDE et l'Administration peuvent publier un événement.",
      });
    }

    // Seuls les Administrateurs (Direction, rôle 'admin') peuvent publier une Annonce Direction
    if (type === 'admin_announcement' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seule la Direction (rôle admin) peut publier une Annonce Officielle.',
      });
    }

    // Vérification du géofencing global L'IDEM Le Soler + détection auto du bâtiment
    const geoCheck = await validateAndLocatePoint(Number(lng), Number(lat), id_floor);
    if (!geoCheck.isInsideCampus) {
      return res.status(400).json({
        success: false,
        message:
          "Hors-zone : ce point se trouve en dehors du périmètre autorisé du campus de L'IDEM (Le Soler).",
      });
    }

    const mediaPaths = req.files
      ? req.files.map((file) => `/uploads/${file.filename}`)
      : req.file
      ? [`/uploads/${req.file.filename}`]
      : [];

    const payload = {
      type,
      isActive: true,
      id_user: req.user._id,
      position: {
        type: 'Point',
        coordinates: [Number(lng), Number(lat)],
      },
      id_building: geoCheck.building ? geoCheck.building._id : null,
      id_floor: geoCheck.floorId,
      boosters: [req.user._id],
    };

    if (type === 'incident') {
      payload.incidentDetails = {
        titre: titre || label || 'Incident signalé',
        description: description || '',
        statut: 'en_attente',
        id_agent: null,
        medias: mediaPaths,
      };
    } else if (type === 'lost_object') {
      payload.foundObjectDetails = {
        label: label || titre || 'Objet trouvé/perdu',
        description: description || '',
        statut: objetStatut || 'avec_moi',
        medias: mediaPaths,
      };
    } else if (type === 'event') {
      const start = startDate ? new Date(startDate) : new Date();
      const end = endDate
        ? new Date(endDate)
        : new Date(start.getTime() + 3 * 60 * 60 * 1000);
      payload.eventDetails = {
        label: label || titre || 'Événement Campus',
        description: description || '',
        startDate: start,
        endDate: end,
        medias: mediaPaths,
      };
    } else if (type === 'admin_announcement') {
      payload.adminAnnouncementDetails = {
        label: label || titre || 'Annonce Direction',
        description: description || '',
        priorite: priorite || 'important',
        medias: mediaPaths,
      };
    }

    const created = await Signalment.create(payload);
    const populated = await Signalment.findById(created._id)
      .populate('id_user', 'prenom nom nickname role avatar')
      .populate('id_building', 'label floors')
      .populate('incidentDetails.id_agent', 'prenom nom nickname role');

    // Diffusion temps réel via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('push:new', populated);
    }

    // Notification globale : envoyée automatiquement pour une Annonce Direction, un Event BDE,
    // ou tout Push publié par un Admin avec l'option de notification globale activée
    const shouldNotifyCampus =
      type === 'admin_announcement' ||
      type === 'event' ||
      (req.user.role === 'admin' && String(req.body.notifyAll) !== 'false');

    if (shouldNotifyCampus) {
      const allUsers = await User.find({ isActive: true }).select('_id');

      if (allUsers.length > 0) {
        const pushTitle =
          payload.adminAnnouncementDetails?.label ||
          payload.eventDetails?.label ||
          payload.incidentDetails?.titre ||
          payload.foundObjectDetails?.label ||
          titre ||
          label ||
          'Information Campus';

        const pushDesc =
          payload.adminAnnouncementDetails?.description ||
          payload.eventDetails?.description ||
          payload.incidentDetails?.description ||
          payload.foundObjectDetails?.description ||
          description ||
          '';

        const zoneLabel = geoCheck.building?.label
          ? ` (${geoCheck.building.label})`
          : '';

        const prefix =
          type === 'admin_announcement'
            ? '📢 Annonce Direction'
            : type === 'event'
            ? req.user.role === 'admin'
              ? '🎉 Événement Campus (Direction)'
              : '🎉 Événement BDE'
            : '📢 Info Direction';

        const notifText = `${prefix}${zoneLabel} : ${pushTitle}${
          pushDesc ? `\n${pushDesc}` : ''
        }`;

        const notifsToInsert = allUsers.map((u) => ({
          id_user: u._id,
          id_signalement: created._id,
          label: notifText,
          isOpen: false,
        }));
        const createdNotifs = await Notification.insertMany(notifsToInsert);
        if (io) {
          createdNotifs.forEach((n) => {
            io.to(`user:${n.id_user}`).emit('notif:received', n);
          });
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Nouveau Push publié sur la carte !',
      signalment: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du Push.',
      error: error.message,
    });
  }
};

/**
 * "Booster le Push" (Vote communautaire "Moi aussi")
 */
exports.toggleBoost = async (req, res) => {
  try {
    const signalment = await Signalment.findById(req.params.id);
    if (!signalment || !signalment.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Push introuvable.',
      });
    }

    const userIdStr = String(req.user._id);
    const alreadyBoosted = signalment.boosters.some((id) => String(id) === userIdStr);

    if (alreadyBoosted) {
      signalment.boosters = signalment.boosters.filter((id) => String(id) !== userIdStr);
    } else {
      signalment.boosters.push(req.user._id);
    }

    await signalment.save();

    const populated = await Signalment.findById(signalment._id)
      .populate('id_user', 'prenom nom nickname role avatar')
      .populate('id_building', 'label floors')
      .populate('incidentDetails.id_agent', 'prenom nom nickname role');

    const io = req.app.get('io');
    if (io) {
      io.emit('push:updated', populated);
    }

    res.json({
      success: true,
      boosted: !alreadyBoosted,
      boostCount: populated.boosters.length,
      signalment: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du Boost du Push.',
      error: error.message,
    });
  }
};

/**
 * Mise à jour du statut d'un Push (Qualification par un agent / admin ou auteur pour objet trouvé)
 */
exports.updateStatus = async (req, res) => {
  try {
    const { statut, assignToMe } = req.body;
    const signalment = await Signalment.findById(req.params.id);

    if (!signalment || !signalment.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Push introuvable.',
      });
    }

    let notifLabel = null;

    if (signalment.type === 'incident') {
      if (!['agent', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Seuls les agents techniques et la direction peuvent modifier le statut d’une panne.',
        });
      }

      if (statut && ['en_attente', 'en_cours', 'resolu'].includes(statut)) {
        signalment.incidentDetails.statut = statut;
      }
      if (assignToMe || statut === 'en_cours') {
        signalment.incidentDetails.id_agent = req.user._id;
      }

      const statusText =
        signalment.incidentDetails.statut === 'resolu'
          ? 'RÉSOLU ✅'
          : signalment.incidentDetails.statut === 'en_cours'
          ? 'EN COURS 🔧'
          : 'EN ATTENTE ⏳';

      notifLabel = `Ton Push "${signalment.incidentDetails.titre}" est passé au statut : ${statusText} (par ${req.user.prenom}).`;
    } else if (signalment.type === 'lost_object') {
      const isOwner = String(signalment.id_user) === String(req.user._id);
      const isAuthorized = ['agent', 'admin'].includes(req.user.role);
      if (!isOwner && !isAuthorized) {
        return res.status(403).json({
          success: false,
          message: 'Non autorisé à modifier cet objet.',
        });
      }

      if (statut && ['avec_moi', 'a_l_accueil', 'recupere'].includes(statut)) {
        signalment.foundObjectDetails.statut = statut;
        notifLabel = `Statut de l'objet "${signalment.foundObjectDetails.label}" mis à jour : ${statut}.`;
      }
    }

    await signalment.save();

    const populated = await Signalment.findById(signalment._id)
      .populate('id_user', 'prenom nom nickname role avatar')
      .populate('id_building', 'label floors')
      .populate('incidentDetails.id_agent', 'prenom nom nickname role');

    const io = req.app.get('io');
    if (io) {
      io.emit('push:updated', populated);
    }

    // Création d'une notification pour l'auteur du Push
    if (notifLabel && String(signalment.id_user) !== String(req.user._id)) {
      const notif = await Notification.create({
        id_user: signalment.id_user,
        id_signalement: signalment._id,
        label: notifLabel,
        isOpen: false,
      });

      if (io) {
        io.to(`user:${signalment.id_user}`).emit('notif:received', notif);
      }
    }

    res.json({
      success: true,
      message: 'Statut du Push mis à jour.',
      signalment: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut.',
      error: error.message,
    });
  }
};

/**
 * Suppression logique (Soft Delete : isActive = false)
 */
exports.deleteSignalment = async (req, res) => {
  try {
    const signalment = await Signalment.findById(req.params.id);
    if (!signalment) {
      return res.status(404).json({
        success: false,
        message: 'Push introuvable.',
      });
    }

    const isOwner = String(signalment.id_user) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez supprimer que vos propres Pushes.',
      });
    }

    signalment.isActive = false;
    await signalment.save();

    const io = req.app.get('io');
    if (io) {
      io.emit('push:deleted', { _id: signalment._id });
    }

    res.json({
      success: true,
      message: 'Push retiré de la carte.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du Push.',
      error: error.message,
    });
  }
};

