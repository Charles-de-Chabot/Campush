const MapModel = require('../models/Map.model');
const Building = require('../models/Building.model');

/**
 * Algorithme Ray-Casting Point-in-Polygon sur un anneau GeoJSON [[lng, lat], ...]
 */
function isPointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Vérifie si une coordonnée [lng, lat] est dans le périmètre global du campus L'IDEM
 * et détecte automatiquement dans quel bâtiment/zone elle se situe.
 */
async function validateAndLocatePoint(lng, lat, requestedFloorId = null) {
  const pointGeoJSON = {
    type: 'Point',
    coordinates: [Number(lng), Number(lat)],
  };

  // 1. Vérification du périmètre global (via $geoIntersects MongoDB + fallback géométrique)
  let campusMap = await MapModel.findOne({
    cartography: {
      $geoIntersects: {
        $geometry: pointGeoJSON,
      },
    },
  });

  if (!campusMap) {
    // Fallback au cas où l'index 2dsphere ne serait pas encore construit
    const anyMap = await MapModel.findOne();
    if (anyMap && anyMap.cartography?.coordinates?.[0]) {
      const inside = isPointInRing(Number(lng), Number(lat), anyMap.cartography.coordinates[0]);
      if (inside) campusMap = anyMap;
    }
  }

  if (!campusMap) {
    return {
      isInsideCampus: false,
      campusMap: null,
      building: null,
      floorId: null,
    };
  }

  // 2. Détection du bâtiment ou de la zone interne (Bâtiment Principal, Studios, Cafétéria, Parking)
  let matchedBuilding = await Building.findOne({
    polygon: {
      $geoIntersects: {
        $geometry: pointGeoJSON,
      },
    },
  });

  if (!matchedBuilding) {
    const allBuildings = await Building.find();
    for (const b of allBuildings) {
      if (b.polygon?.coordinates?.[0] && isPointInRing(Number(lng), Number(lat), b.polygon.coordinates[0])) {
        matchedBuilding = b;
        break;
      }
    }
  }

  let resolvedFloorId = null;
  if (matchedBuilding && matchedBuilding.floors && matchedBuilding.floors.length > 0) {
    if (requestedFloorId) {
      const exists = matchedBuilding.floors.find(
        (f) => String(f._id) === String(requestedFloorId)
      );
      if (exists) {
        resolvedFloorId = exists._id;
      }
    }
    if (!resolvedFloorId) {
      const groundFloor =
        matchedBuilding.floors.find((f) => f.level === 0) || matchedBuilding.floors[0];
      resolvedFloorId = groundFloor._id;
    }
  }

  return {
    isInsideCampus: true,
    campusMap,
    building: matchedBuilding,
    floorId: resolvedFloorId,
  };
}

module.exports = {
  isPointInRing,
  validateAndLocatePoint,
};

