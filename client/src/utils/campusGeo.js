import { booleanPointInPolygon, point, polygon } from '@turf/turf';

// Coordonnées par défaut du Campus L'IDEM Le Soler (50 Rue Pierre Semard)
export const DEFAULT_CAMPUS_CENTER = [
  Number(import.meta.env.VITE_MAP_DEFAULT_LAT) || 42.67945,
  Number(import.meta.env.VITE_MAP_DEFAULT_LNG) || 2.7941,
];

// Polygone global de secours (GeoJSON [Lng, Lat]) issu de polygones_geofencing_et_zones_campus.md
export const FALLBACK_GLOBAL_GEOJSON_COORDS = [
  [
    [2.793538, 42.680108],
    [2.795147, 42.680148],
    [2.795254, 42.679201],
    [2.794933, 42.678862],
    [2.792143, 42.67861],
    [2.792089, 42.679044],
    [2.793484, 42.679241],
    [2.793538, 42.680108],
  ],
];

/**
 * Convertit un anneau GeoJSON [[lng, lat], ...] en tableau React-Leaflet [[lat, lng], ...]
 */
export function geoJsonRingToLeaflet(ring = []) {
  return ring.map(([lng, lat]) => [lat, lng]);
}

/**
 * Vérifie avec Turf.js si un point (lat, lng) se situe dans le polygone global du campus L'IDEM
 */
export function isInsideCampus(lat, lng, campusMapDoc = null) {
  try {
    const coords =
      campusMapDoc?.cartography?.coordinates || FALLBACK_GLOBAL_GEOJSON_COORDS;
    const pt = point([Number(lng), Number(lat)]);
    const poly = polygon(coords);
    return booleanPointInPolygon(pt, poly);
  } catch (e) {
    return true;
  }
}

/**
 * Détecte avec Turf.js dans quel bâtiment/zone (Bâtiment Principal, Studios, Cafétéria, Parking)
 * se trouvent les coordonnées (lat, lng) de l'utilisateur.
 */
export function detectBuilding(lat, lng, buildings = []) {
  if (!buildings || buildings.length === 0) return null;
  const pt = point([Number(lng), Number(lat)]);

  for (const b of buildings) {
    if (b.polygon?.coordinates) {
      try {
        const poly = polygon(b.polygon.coordinates);
        if (booleanPointInPolygon(pt, poly)) {
          return b;
        }
      } catch (err) {
        // Ignore malformed polygon
      }
    }
  }
  return null;
}

/**
 * Déclenche un retour haptique léger sur mobile (PWA Spec)
 */
export function triggerHaptic(duration = 50) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(duration);
    } catch (e) {
      // Ignoré sur desktop
    }
  }
}

