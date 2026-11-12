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
 * Marque une seule notification comme lue lorsqu'on clique dessus
 */
exports.markSingleNotificationRead = async (req, res) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, id_user: req.user._id },
      { $set: { isOpen: true } },
      { new: true }
    );

    if (!notif) {
      return res.status(404).json({
        success: false,
        message: 'Notification introuvable.',
      });
    }

    res.json({
      success: true,
      notification: notif,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la notification.',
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

/**
 * Recherche des membres du campus (par pseudo, prénom, nom, filière ou rôle)
 */
exports.searchUsers = async (req, res) => {
  try {
    const { q = '', role = 'all' } = req.query;
    const filter = {
      _id: { $ne: req.user._id },
      isActive: true,
    };

    if (role && role !== 'all') {
      if (role === 'staff_admin') {
        filter.role = { $in: ['agent', 'admin'] };
      } else {
        filter.role = role;
      }
    }

    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/^@/, ''), 'i');
      filter.$or = [
        { nickname: regex },
        { prenom: regex },
        { nom: regex },
        { filiere: regex },
      ];
    }

    const users = await User.find(filter)
      .select('prenom nom nickname role avatar filiere telephone isRadarActive id_building updatedAt')
      .populate('id_building', 'label')
      .sort({ isRadarActive: -1, prenom: 1 })
      .limit(40);

    const favSet = new Set((req.user.favorites || []).map((id) => String(id)));

    const enriched = users.map((u) => ({
      ...u.toObject(),
      isFavorite: favSet.has(String(u._id)),
    }));

    // Trie les favoris en premier
    enriched.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));

    res.json({
      success: true,
      users: enriched,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche des utilisateurs.',
      error: error.message,
    });
  }
};

/**
 * Récupère la liste détaillée des favoris de l'utilisateur connecté
 */
exports.getFavorites = async (req, res) => {
  try {
    const me = await User.findById(req.user._id).populate({
      path: 'favorites',
      match: { isActive: true },
      select: 'prenom nom nickname role avatar filiere telephone isRadarActive id_building updatedAt',
      populate: { path: 'id_building', select: 'label' },
    });

    res.json({
      success: true,
      favorites: (me?.favorites || []).map((u) => ({
        ...u.toObject(),
        isFavorite: true,
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des favoris.',
      error: error.message,
    });
  }
};

/**
 * Ajoute ou retire un utilisateur des favoris (toggle)
 */
exports.toggleFavorite = async (req, res) => {
  try {
    const { targetId } = req.params;
    if (String(targetId) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas vous ajouter vous-même en favori.',
      });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser || !targetUser.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    const currentFavs = (req.user.favorites || []).map((id) => String(id));
    const exists = currentFavs.includes(String(targetId));

    if (exists) {
      req.user.favorites = (req.user.favorites || []).filter(
        (id) => String(id) !== String(targetId)
      );
    } else {
      req.user.favorites = [...(req.user.favorites || []), targetUser._id];
    }

    await req.user.save();

    const populatedMe = await User.findById(req.user._id).populate({
      path: 'favorites',
      match: { isActive: true },
      select: 'prenom nom nickname role avatar filiere telephone isRadarActive id_building updatedAt',
      populate: { path: 'id_building', select: 'label' },
    });

    res.json({
      success: true,
      isFavorite: !exists,
      favoritesIds: req.user.favorites,
      favorites: (populatedMe?.favorites || []).map((u) => ({
        ...u.toObject(),
        isFavorite: true,
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des favoris.',
      error: error.message,
    });
  }
};

/**
 * Liste tous les utilisateurs pour le panneau d'administration des rôles (Admin uniquement)
 */
exports.getAllUsersForAdmin = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès réservé aux administrateurs.',
      });
    }

    const users = await User.find({ isActive: true })
      .select('prenom nom nickname email role avatar filiere createdAt')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des utilisateurs.',
      error: error.message,
    });
  }
};

/**
 * Permet à un administrateur de modifier le rôle d'un utilisateur (ex: passer un étudiant en BDE)
 */
exports.updateUserRoleByAdmin = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seul un administrateur peut modifier les rôles.',
      });
    }

    const { role } = req.body;
    if (!['user', 'bde', 'agent', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Rôle invalide.',
      });
    }

    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    target.role = role;
    await target.save();

    const roleNames = {
      user: 'Étudiant',
      bde: 'Membre BDE 🎉',
      agent: 'Service Réparation 🛠️',
      admin: 'Administration 👑',
    };

    const notif = await Notification.create({
      id_user: target._id,
      label: `👑 L'administration a mis à jour votre rôle : ${roleNames[role] || role}`,
      isOpen: false,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${target._id}`).emit('notif:received', notif);
      io.to(`user:${target._id}`).emit('user:roleUpdated', {
        role: target.role,
      });
    }

    res.json({
      success: true,
      message: `Rôle de @${target.nickname} mis à jour en ${role}.`,
      user: target,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de rôle.',
      error: error.message,
    });
  }
};

/**
 * Permet à un administrateur de supprimer un compte utilisateur (et ses notifications)
 */
exports.deleteUserByAdmin = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seul un administrateur peut supprimer un compte.',
      });
    }

    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Vous ne pouvez pas supprimer votre propre compte administrateur actif.',
      });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur introuvable.',
      });
    }

    await Notification.deleteMany({ id_user: deleted._id });

    res.json({
      success: true,
      message: `Utilisateur @${deleted.nickname} supprimé.`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du compte.',
      error: error.message,
    });
  }
};

/**
 * Permet à un administrateur ou un membre du BDE d'envoyer une notification globale d'information (sans créer de Push sur la carte)
 */
exports.sendGlobalBroadcast = async (req, res) => {
  try {
    if (!['admin', 'bde'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Seule la Direction (Admin) ou le BDE peut envoyer une notification globale.',
      });
    }

    const { title = '', message = '', targetRole = 'all' } = req.body;
    if (!message.trim() && !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez saisir un titre ou un message à diffuser.',
      });
    }

    const filter = { isActive: true };
    if (targetRole && targetRole !== 'all') {
      filter.role = targetRole;
    }

    const recipients = await User.find(filter).select('_id');
    if (recipients.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Aucun destinataire trouvé pour cette cible.',
      });
    }

    const cleanTitle = title.trim();
    const cleanMsg = message.trim();
    const senderPrefix =
      req.user.role === 'bde' ? "🎉 BDE L'IDEM" : "📢 Direction L'IDEM";

    const formattedLabel = cleanTitle
      ? `${senderPrefix} — ${cleanTitle}${cleanMsg ? `\n${cleanMsg}` : ''}`
      : `${senderPrefix} : ${cleanMsg}`;

    const notifsToInsert = recipients.map((u) => ({
      id_user: u._id,
      id_signalement: null,
      label: formattedLabel,
      isOpen: false,
    }));

    const createdNotifs = await Notification.insertMany(notifsToInsert);
    const io = req.app.get('io');
    if (io) {
      createdNotifs.forEach((n) => {
        io.to(`user:${n.id_user}`).emit('notif:received', n);
      });
    }

    res.status(201).json({
      success: true,
      count: createdNotifs.length,
      message: `Notification globale envoyée à ${createdNotifs.length} membre(s) du campus !`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi de la notification globale.",
      error: error.message,
    });
  }
};




