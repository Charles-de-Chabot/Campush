import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Base du serveur backend (sans /api ni /uploads final pour éviter tout doublon /uploads/uploads)
const rawUploadsBase =
  import.meta.env.VITE_UPLOADS_URL ||
  API_URL.replace(/\/api\/?$/, '') ||
  'http://localhost:5000';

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
