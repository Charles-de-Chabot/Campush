const Conversation = require('../models/Conversation.model');
const Message = require('../models/Message.model');
const Notification = require('../models/Notification.model');

/**
 * Liste les conversations actives de l'utilisateur connecté avec compteur de non-lus et dernier message
 */
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
      isActive: true,
    })
      .populate('participants', 'prenom nom nickname role avatar filiere telephone isRadarActive')
      .populate('id_signalement', 'title type')
      .sort({ updatedAt: -1, createdAt: -1 });

    // Calcul du nombre de messages non lus par conversation
    const enriched = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          id_conversation: conv._id,
          id_sender: { $ne: req.user._id },
          readAt: null,
          isActive: true,
        });

        let lastMsg = conv.lastMessage;
        if (!lastMsg || !lastMsg.createdAt) {
          const latest = await Message.findOne({
            id_conversation: conv._id,
            isActive: true,
          })
            .sort({ createdAt: -1 })
            .select('content id_sender createdAt');
          if (latest) {
            lastMsg = {
              content: latest.content,
              id_sender: latest.id_sender,
              createdAt: latest.createdAt,
            };
          }
        }

        return {
          ...conv.toObject(),
          unreadCount,
          lastMessage: lastMsg,
        };
      })
    );

    res.json({
      success: true,
      conversations: enriched,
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
      .populate('participants', 'prenom nom nickname role avatar filiere telephone isRadarActive')
      .populate('id_signalement', 'title type');

    if (!conversation) {
      const created = await Conversation.create({
        participants: [req.user._id, recipientId],
        id_signalement: id_signalement || null,
        isActive: true,
      });

      conversation = await Conversation.findById(created._id)
        .populate('participants', 'prenom nom nickname role avatar filiere telephone isRadarActive')
        .populate('id_signalement', 'title type');
    }

    res.json({
      success: true,
      conversation: {
        ...conversation.toObject(),
        unreadCount: 0,
      },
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
 * Envoie un message (texte et/ou image) dans une conversation et notifie en temps réel via Socket.io
 */
exports.sendMessage = async (req, res) => {
  try {
    const rawContent = req.body.content ? req.body.content.trim() : '';
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (!rawContent && !imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Le message ou la photo est requis.',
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

    const finalContent = rawContent || '📷 Photo envoyée';
    const finalMetadata = {
      ...(req.body.metadata && typeof req.body.metadata === 'object' ? req.body.metadata : {}),
      ...(imageUrl ? { imageUrl } : {}),
    };

    const message = await Message.create({
      id_conversation: conversation._id,
      id_sender: req.user._id,
      content: finalContent,
      metadata: Object.keys(finalMetadata).length > 0 ? finalMetadata : null,
      isActive: true,
    });

    conversation.lastMessage = {
      content: finalContent,
      id_sender: req.user._id,
      createdAt: message.createdAt,
    };
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate(
      'id_sender',
      'prenom nom nickname role avatar'
    );

    const populatedConv = await Conversation.findById(conversation._id)
      .populate('participants', 'prenom nom nickname role avatar filiere telephone isRadarActive')
      .populate('id_signalement', 'title type');

    const io = req.app.get('io');
    if (io) {
      for (const participantId of conversation.participants) {
        io.to(`user:${participantId}`).emit('chat:newMessage', {
          conversationId: conversation._id,
          conversation: populatedConv,
          message: populatedMessage,
        });

        if (String(participantId) !== String(req.user._id)) {
          const notif = await Notification.create({
            id_user: participantId,
            id_signalement: conversation.id_signalement || null,
            label: `💬 ${req.user.prenom} (@${req.user.nickname}) : "${finalContent.slice(0, 45)}"`,
            isOpen: false,
          });
          io.to(`user:${participantId}`).emit('notif:received', notif);
        }
      }
    }

    res.status(201).json({
      success: true,
      message: populatedMessage,
      conversation: populatedConv,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi du message.",
      error: error.message,
    });
  }
};

/**
 * Marque tous les messages reçus d'une conversation comme lus (readAt)
 */
exports.markConversationRead = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Conversation introuvable.',
      });
    }

    const now = new Date();
    await Message.updateMany(
      {
        id_conversation: conversation._id,
        id_sender: { $ne: req.user._id },
        readAt: null,
      },
      { $set: { readAt: now } }
    );

    const io = req.app.get('io');
    if (io) {
      for (const participantId of conversation.participants) {
        io.to(`user:${participantId}`).emit('chat:messagesRead', {
          conversationId: conversation._id,
          readerId: req.user._id,
          readAt: now,
        });
      }
    }

    res.json({
      success: true,
      readAt: now,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage des messages comme lus.',
      error: error.message,
    });
  }
};


