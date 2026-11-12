import axios from 'axios';

/**
 * Si on ouvre l'application depuis un tunnel HTTPS (ex: localhost.run / cloudflared en 4G/5G)
 * ou depuis une IP distante, on passe par le proxy Vite du même domaine (/api, /uploads, /socket.io)
 * pour qu'un seul tunnel sur le port 5173 suffise !
 */
const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_URL = isLocalhost
  ? import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  : '/api';

const rawUploadsBase = isLocalhost
  ? import.meta.env.VITE_UPLOADS_URL ||
    API_URL.replace(/\/api\/?$/, '') ||
    'http://localhost:5000'
  : '';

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
