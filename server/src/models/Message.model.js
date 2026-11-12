const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    id_conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
    id_sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: [true, 'Le contenu du message est requis'],
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    readAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'messages',
  }
);

MessageSchema.index({ id_conversation: 1, createdAt: -1 });

module.exports = mongoose.model('Message', MessageSchema);

