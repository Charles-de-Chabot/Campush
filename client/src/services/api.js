import axios from 'axios';

/**
 * Adapte automatiquement l'URL du backend si l'application est ouverte depuis un smartphone
 * sur le réseau local (ex: http://192.168.1.25:5173 -> appelle http://192.168.1.25:5000)
 */
export function resolveBackendHostUrl(rawUrl, fallbackPort = 5000) {
  const currentHost =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'localhost';

  if (!rawUrl) {
    return `http://${currentHost}:${fallbackPort}`;
  }

  if (currentHost !== 'localhost' && currentHost !== '127.0.0.1') {
    return rawUrl.replace(/localhost|127\.0\.0\.1/g, currentHost);
  }

  return rawUrl;
}

const API_URL = resolveBackendHostUrl(
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
);

// Base du serveur backend (sans /api ni /uploads final pour éviter tout doublon /uploads/uploads)
const rawUploadsBase = resolveBackendHostUrl(
  import.meta.env.VITE_UPLOADS_URL ||
    API_URL.replace(/\/api\/?$/, '') ||
    'http://localhost:5000'
);

export const UPLOADS_BASE_URL = rawUploadsBase.replace(/\/uploads\/?$/, '').replace(/\/$/, '');

/**
 * Construit l'URL complète et propre d'une photo de Push
 */
export function resolveMediaUrl(mediaPath) {
  if (!mediaPath) return '';
  if (mediaPath.startsWith('http://') || mediaPath.startsWith('https://')) {
    return mediaPath;
  }
  const normalizedPath = mediaPath.startsWith('/') ? mediaPath : `/${mediaPath}`;
  return `${UPLOADS_BASE_URL}${normalizedPath}`;
}

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('campush_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
