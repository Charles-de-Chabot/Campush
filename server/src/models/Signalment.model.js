const mongoose = require('mongoose');

const IncidentDetailsSchema = new mongoose.Schema(
  {
    titre: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    statut: {
      type: String,
      enum: ['en_attente', 'en_cours', 'resolu'],
      default: 'en_attente',
    },
    id_agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    medias: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const FoundObjectDetailsSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    statut: {
      type: String,
      enum: ['avec_moi', 'a_l_accueil', 'recupere'],
      default: 'avec_moi',
    },
    medias: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const EventDetailsSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    medias: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const AdminAnnouncementDetailsSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    priorite: {
      type: String,
      enum: ['info', 'important', 'urgent'],
      default: 'important',
    },
    medias: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const SignalmentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['incident', 'lost_object', 'event', 'admin_announcement'],
      required: [true, 'Le type de Push est requis'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    id_user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    position: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [Longitude, Latitude]
        required: true,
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
    boosters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    incidentDetails: {
      type: IncidentDetailsSchema,
      default: undefined,
    },
    foundObjectDetails: {
      type: FoundObjectDetailsSchema,
      default: undefined,
    },
    eventDetails: {
      type: EventDetailsSchema,
      default: undefined,
    },
    adminAnnouncementDetails: {
      type: AdminAnnouncementDetailsSchema,
      default: undefined,
    },
  },
  {
    timestamps: true,
    collection: 'signalements',
  }
);

// Validation polymorphique : vérifie que le sous-document correspondant au type est bien présent
SignalmentSchema.pre('validate', function (next) {
  if (this.type === 'incident' && !this.incidentDetails) {
    return next(new Error('Les détails de la panne (incidentDetails) sont requis pour le type incident.'));
  }
  if (this.type === 'lost_object' && !this.foundObjectDetails) {
    return next(new Error("Les détails de l'objet (foundObjectDetails) sont requis pour le type lost_object."));
  }
  if (this.type === 'event' && !this.eventDetails) {
    return next(new Error("Les détails de l'événement (eventDetails) sont requis pour le type event."));
  }
  if (this.type === 'admin_announcement' && !this.adminAnnouncementDetails) {
    return next(
      new Error(
        "Les détails de l'annonce direction (adminAnnouncementDetails) sont requis pour le type admin_announcement."
      )
    );
  }
  next();
});

SignalmentSchema.index({ position: '2dsphere' });
SignalmentSchema.index({ id_building: 1, id_floor: 1, isActive: 1 });

module.exports = mongoose.model('Signalment', SignalmentSchema);

