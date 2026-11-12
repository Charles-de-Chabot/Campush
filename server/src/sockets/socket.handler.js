const jwt = require('jsonwebtoken');
const User = require('../models/User.model');
const { validateAndLocatePoint } = require('../utils/geofencing');

// Cache en mémoire des étudiants/staff en Mode Radar actif (évite de saturer MongoDB)
const activeRadarUsers = new Map();

const setupSockets = (io) => {
  // Middleware d'authentification Socket.io via JWT
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Non authentifié'));
      }
      const secret =
        process.env.JWT_SECRET || 'campush_lidem_2026_super_secret_jwt_key_a_changer_en_prod';
      const decoded = jwt.verify(token, secret);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) {
        return next(new Error('Utilisateur invalide'));
      }
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Token Socket invalide'));
    }
  });

  const broadcastRadarList = () => {
    io.emit('radar:users', Array.from(activeRadarUsers.values()));
  };

  io.on('connection', (socket) => {
    const user = socket.user;
    const userId = String(user._id);

    // Rejoint sa room personnelle pour les notifications et messages privés
    socket.join(`user:${userId}`);

    // Si l'utilisateur avait déjà son Mode Radar actif, on l'ajoute à la liste en direct
    if (user.isRadarActive && user.currentPosition?.coordinates) {
      activeRadarUsers.set(userId, {
        _id: user._id,
        prenom: user.prenom,
        nom: user.nom,
        nickname: user.nickname,
        role: user.role,
        avatar: user.avatar,
        coordinates: user.currentPosition.coordinates, // [lng, lat]
        id_building: user.id_building,
        id_floor: user.id_floor,
      });
    }

    // Envoie immédiatement l'état courant du Radar au nouveau connecté
    socket.emit('radar:users', Array.from(activeRadarUsers.values()));

    // 1. Activation / Désactivation du Mode Radar (Opt-in RGPD)
    socket.on('radar:toggle', async ({ isRadarActive, lng, lat, id_floor }) => {
      try {
        if (!isRadarActive) {
          activeRadarUsers.delete(userId);
          await User.findByIdAndUpdate(user._id, { isRadarActive: false });
          broadcastRadarList();
          return;
        }

        const coords =
          lng !== undefined && lat !== undefined
            ? [Number(lng), Number(lat)]
            : user.currentPosition?.coordinates || [2.794664, 42.679556];

        const geoCheck = await validateAndLocatePoint(coords[0], coords[1], id_floor);
        const resolvedBuildingId = geoCheck.building ? geoCheck.building._id : null;
        const resolvedFloorId = id_floor || geoCheck.floorId || null;

        activeRadarUsers.set(userId, {
          _id: user._id,
          prenom: user.prenom,
          nom: user.nom,
          nickname: user.nickname,
          role: user.role,
          avatar: user.avatar,
          coordinates: coords,
          id_building: resolvedBuildingId,
          id_floor: resolvedFloorId,
        });

        await User.findByIdAndUpdate(user._id, {
          isRadarActive: true,
          currentPosition: { type: 'Point', coordinates: coords },
          id_building: resolvedBuildingId,
          id_floor: resolvedFloorId,
        });

        broadcastRadarList();
      } catch (error) {
        console.error('Erreur socket radar:toggle :', error.message);
      }
    });

    // 2. Déplacement en direct ou changement d'étage en Mode Radar (100% mémoire vive)
    socket.on('radar:move', async ({ lng, lat, id_building, id_floor }) => {
      if (!activeRadarUsers.has(userId)) return;

      const currentEntry = activeRadarUsers.get(userId);
      const newCoords =
        lng !== undefined && lat !== undefined
          ? [Number(lng), Number(lat)]
          : currentEntry.coordinates;

      activeRadarUsers.set(userId, {
        ...currentEntry,
        coordinates: newCoords,
        id_building: id_building !== undefined ? id_building : currentEntry.id_building,
        id_floor: id_floor !== undefined ? id_floor : currentEntry.id_floor,
      });

      broadcastRadarList();
    });

    // 3. Mise à jour du profil en direct (nouveau nickname ou nouvelle photo d'avatar)
    socket.on('radar:profile_updated', (updatedFields = {}) => {
      if (updatedFields.prenom) user.prenom = updatedFields.prenom;
      if (updatedFields.nom) user.nom = updatedFields.nom;
      if (updatedFields.nickname) user.nickname = updatedFields.nickname;
      if (updatedFields.avatar !== undefined) user.avatar = updatedFields.avatar;

      if (activeRadarUsers.has(userId)) {
        const currentEntry = activeRadarUsers.get(userId);
        activeRadarUsers.set(userId, {
          ...currentEntry,
          prenom: user.prenom,
          nom: user.nom,
          nickname: user.nickname,
          avatar: user.avatar,
        });
        broadcastRadarList();
      }
    });

    // 4. Indicateur "est en train d'écrire..." en temps réel dans le Chat
    socket.on('chat:typing', ({ conversationId, recipientId, isTyping }) => {
      if (!recipientId || !conversationId) return;
      io.to(`user:${recipientId}`).emit('chat:typing', {
        conversationId,
        userId,
        prenom: user.prenom,
        nickname: user.nickname,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('disconnect', () => {
      // On retire l'utilisateur de la carte temps réel lorsqu'il ferme l'application
      if (activeRadarUsers.has(userId)) {
        activeRadarUsers.delete(userId);
        broadcastRadarList();
      }
    });
  });
};

module.exports = setupSockets;

