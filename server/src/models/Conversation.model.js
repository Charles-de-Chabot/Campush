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
    lastMessage: {
      content: { type: String, default: '' },
      id_sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      createdAt: { type: Date, default: null },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'conversations',
  }
);

module.exports = mongoose.model('Conversation', ConversationSchema);

