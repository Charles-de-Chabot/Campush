const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    prenom: {
      type: String,
      required: [true, 'Le prénom est requis'],
      trim: true,
    },
    nom: {
      type: String,
      required: [true, 'Le nom est requis'],
      trim: true,
    },
    nickname: {
      type: String,
      required: [true, 'Le pseudo (nickname) est requis'],
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: [true, "L'email est requis"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    mdp: {
      type: String,
      required: [true, 'Le mot de passe est requis'],
      select: false,
    },
    avatar: {
      type: String,
      default: null,
    },
    telephone: {
      type: String,
      trim: true,
      default: '',
    },
    filiere: {
      type: String,
      trim: true,
      default: '',
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    preferences: {
      notifications: {
        pushEnabled: { type: Boolean, default: true },
        incidents: { type: Boolean, default: true },
        lostObjects: { type: Boolean, default: true },
        bdeEvents: { type: Boolean, default: true },
        adminAnnouncements: { type: Boolean, default: true },
        chatMessages: { type: Boolean, default: true },
        soundEnabled: { type: Boolean, default: true },
      },
      haptics: {
        enabled: { type: Boolean, default: true },
        intensity: {
          type: String,
          enum: ['off', 'light', 'medium', 'strong', 'tactical'],
          default: 'medium',
        },
      },
      display: {
        defaultMapStyle: {
          type: String,
          enum: ['dark', 'light'],
          default: 'dark',
        },
        showNicknameOnRadar: {
          type: Boolean,
          default: true,
        },
      },
    },
    role: {
      type: String,
      enum: ['user', 'bde', 'agent', 'admin'],
      default: 'user',
    },
    bdeRequest: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isRadarActive: {
      type: Boolean,
      default: false,
    },
    currentPosition: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [Longitude, Latitude]
        default: [2.794664, 42.679556], // Bâtiment Principal L'IDEM par défaut
      },
    },
    id_building: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Building',
      default: null,
    },
    id_floor: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

UserSchema.index({ currentPosition: '2dsphere' });

module.exports = mongoose.model('User', UserSchema);

