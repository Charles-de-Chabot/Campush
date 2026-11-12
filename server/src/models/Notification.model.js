const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema(
  {
    id_user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    id_signalement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Signalment',
      default: null,
    },
    label: {
      type: String,
      required: [true, 'Le texte de la notification est requis'],
      trim: true,
    },
    isOpen: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'notifs',
  }
);

module.exports = mongoose.model('Notification', NotificationSchema);

