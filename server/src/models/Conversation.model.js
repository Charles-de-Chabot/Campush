const mongoose = require('mongoose');

const ConversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    id_signalement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Signalment',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'conversations',
  }
);

module.exports = mongoose.model('Conversation', ConversationSchema);

