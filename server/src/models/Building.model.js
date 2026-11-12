const mongoose = require('mongoose');

const FloorSubSchema = new mongoose.Schema(
  {
    level: {
      type: Number,
      required: true,
      default: 0, // 0 = RDC, 1 = 1er étage, 2 = 2e étage
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: true }
);

const BuildingSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Le nom du bâtiment ou de la zone est requis'],
      trim: true,
    },
    id_map: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Map',
      required: true,
    },
    polygon: {
      type: {
        type: String,
        enum: ['Polygon'],
        required: true,
        default: 'Polygon',
      },
      coordinates: {
        type: [[[Number]]], // [[ [Lng, Lat], ... ]]
        required: true,
      },
    },
    floors: {
      type: [FloorSubSchema],
      default: [{ level: 0, label: 'Rez-de-chaussée' }],
    },
  },
  {
    timestamps: true,
    collection: 'buildings',
  }
);

BuildingSchema.index({ polygon: '2dsphere' });

module.exports = mongoose.model('Building', BuildingSchema);

