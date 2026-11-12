const MapModel = require('../models/Map.model');
const Building = require('../models/Building.model');

exports.getCampusData = async (req, res) => {
  try {
    const campusMap = await MapModel.findOne();
    const buildings = await Building.find().sort({ label: 1 });

    res.json({
      success: true,
      map: campusMap,
      buildings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la cartographie du campus.',
      error: error.message,
    });
  }
};

