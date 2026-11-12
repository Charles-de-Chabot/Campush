const Conversation = require('../models/Conversation.model');
const Message = require('../models/Message.model');
const Notification = require('../models/Notification.model');

/**
 * Liste les conversations actives de l'utilisateur connecté
 */
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
      isActive: true,
    })
      .populate('participants', 'prenom nom nickname role avatar')
      .populate('id_signalement')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      conversations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des conversations.',
      error: error.message,
    });
  }
};

/**
 * Crée ou récupère une conversation existante avec un autre utilisateur (optionnellement liée à un Push)
 */
exports.getOrCreateConversation = async (req, res) => {
  try {
    const { recipientId, id_signalement } = req.body;
    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: "L'identifiant du destinataire (recipientId) est requis.",
      });
    }

    const query = {
      participants: { $all: [req.user._id, recipientId] },
      isActive: true,
    };
    if (id_signalement) {
      query.id_signalement = id_signalement;
    }

    let conversation = await Conversation.findOne(query)
      .populate('participants', 'prenom nom nickname role avatar')
      .populate('id_signalement');

    if (!conversation) {
      const created = await Conversation.create({
        participants: [req.user._id, recipientId],
        id_signalement: id_signalement || null,
        isActive: true,
      });

      conversation = await Conversation.findById(created._id)
        .populate('participants', 'prenom nom nickname role avatar')
        .populate('id_signalement');
    }

    res.json({
      success: true,
      conversation,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ouverture de la conversation.',
      error: error.message,
    });
  }
};

/**
 * Récupère les messages d'une conversation
 */
exports.getMessages = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Conversation introuvable.',
      });
    }

    const isParticipant = conversation.participants.some(
      (p) => String(p) === String(req.user._id)
    );
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé à cette conversation.',
      });
    }

    const messages = await Message.find({
      id_conversation: conversation._id,
      isActive: true,
    })
      .populate('id_sender', 'prenom nom nickname role avatar')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des messages.',
      error: error.message,
    });
  }
};

/**
 * Envoie un message dans une conversation et notifie en temps réel via Socket.io
 */
exports.sendMessage = async (req, res) => {
  try {
    const { content, metadata } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Le message ne peut pas être vide.',
      });
    }

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Conversation introuvable.',
      });
    }

    const isParticipant = conversation.participants.some(
      (p) => String(p) === String(req.user._id)
    );
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé à cette conversation.',
      });
    }

    const message = await Message.create({
      id_conversation: conversation._id,
      id_sender: req.user._id,
      content: content.trim(),
      metadata: metadata || null,
      isActive: true,
    });

    const populatedMessage = await Message.findById(message._id).populate(
      'id_sender',
      'prenom nom nickname role avatar'
    );

    const io = req.app.get('io');
    if (io) {
      for (const participantId of conversation.participants) {
        io.to(`user:${participantId}`).emit('chat:newMessage', {
          conversationId: conversation._id,
          message: populatedMessage,
        });

        if (String(participantId) !== String(req.user._id)) {
          const notif = await Notification.create({
            id_user: participantId,
            id_signalement: conversation.id_signalement || null,
            label: `💬 Nouveau message de ${req.user.prenom} (@${req.user.nickname}) : "${content
              .trim()
              .slice(0, 45)}..."`,
            isOpen: false,
          });
          io.to(`user:${participantId}`).emit('notif:received', notif);
        }
      }
    }

    res.status(201).json({
      success: true,
      message: populatedMessage,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi du message.",
      error: error.message,
    });
  }
};

