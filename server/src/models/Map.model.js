const mongoose = require('mongoose');

const MapSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Le libellé de la carte est requis'],
      trim: true,
    },
    cartography: {
      type: {
        type: String,
        enum: ['Polygon'],
        required: true,
        default: 'Polygon',
      },
      coordinates: {
        type: [[[Number]]], // Tableau d'anneaux [[ [Lng, Lat], ... ]]
        required: true,
      },
    },
  },
  {
    timestamps: true,
    collection: 'maps',
  }
);

MapSchema.index({ cartography: '2dsphere' });

module.exports = mongoose.model('Map', MapSchema);

