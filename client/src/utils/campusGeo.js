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
 * Calcule la distance en mètres entre deux coordonnées [lat, lng] selon la formule de Haversine
 */
export function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Rayon de la Terre en mètres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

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
 * Récupère les préférences locales de l'appareil (synchronisées avec le profil utilisateur)
 */
export function getLocalUserPreferences() {
  try {
    const raw = localStorage.getItem('campush_user_prefs');
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // Ignore
  }
  return {
    notifications: {
      pushEnabled: true,
      incidents: true,
      lostObjects: true,
      bdeEvents: true,
      adminAnnouncements: true,
      chatMessages: true,
      soundEnabled: true,
    },
    haptics: {
      enabled: true,
      intensity: 'medium',
    },
    display: {
      defaultMapStyle: 'dark',
      showNicknameOnRadar: true,
    },
  };
}

export function saveLocalUserPreferences(prefs) {
  try {
    if (prefs) {
      localStorage.setItem('campush_user_prefs', JSON.stringify(prefs));
    }
  } catch (e) {
    // Ignore
  }
}

/**
 * Déclenche un retour haptique sur mobile modulé par la puissance choisie dans les Paramètres
 * ('off' | 'light' | 'medium' | 'strong' | 'tactical')
 */
export function triggerHaptic(baseDuration = 50, overrideIntensity = null) {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return false;

  const prefs = getLocalUserPreferences();
  const enabled = overrideIntensity ? overrideIntensity !== 'off' : prefs?.haptics?.enabled !== false;
  const intensity = overrideIntensity || prefs?.haptics?.intensity || 'medium';

  if (!enabled || intensity === 'off') return false;

  let pattern = baseDuration;
  if (intensity === 'light') {
    pattern = Math.max(15, Math.round(baseDuration * 0.45));
  } else if (intensity === 'medium') {
    pattern = baseDuration;
  } else if (intensity === 'strong') {
    pattern = [Math.round(baseDuration * 1.8), 35, Math.round(baseDuration * 1.8)];
  } else if (intensity === 'tactical') {
    pattern = [110, 35, 55, 35, 140];
  }

  try {
    return navigator.vibrate(pattern);
  } catch (e) {
    return false;
  }
}

/**
 * Joue un bip sonore synthétique discret (Web Audio API) + vibration lors d'une alerte ou d'un test
 */
export function playNotificationFeedback(overrideIntensity = null, forceSound = null) {
  triggerHaptic(60, overrideIntensity);

  const prefs = getLocalUserPreferences();
  const soundActive =
    forceSound !== null ? forceSound : prefs?.notifications?.soundEnabled !== false;

  if (!soundActive || typeof window === 'undefined') return;

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14); // A5

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch (e) {
    // Ignore audio context restriction
  }
}


