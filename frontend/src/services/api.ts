import axios from 'axios';

// Dynamic API Base URL resolution for both local development and live web hosting
export const getBaseURL = () => {
  const metaEnv = (import.meta as any).env;
  if (metaEnv && metaEnv.VITE_API_URL) {
    return metaEnv.VITE_API_URL.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return '/api';
  }
  // Fallback to local backend API when testing deployed live web app
  return 'http://localhost:8000/api';
};

export const resolveApiUrl = (path: string): string => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const base = getBaseURL();
  // Backend signed_url paths already start with /api/...
  if (path.startsWith('/api/') && base.endsWith('/api')) {
    return `${base.slice(0, -4)}${path}`;
  }
  if (path.startsWith('/')) {
    return `${base}${path}`;
  }
  return `${base}/${path}`;
};

const api = axios.create({
  baseURL: getBaseURL(),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('docmind_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl: string = error.config?.url || '';
    if (error.response?.status === 401 && !reqUrl.includes('/auth/')) {
      localStorage.removeItem('docmind_token');
      localStorage.removeItem('docmind_role');
      localStorage.removeItem('docmind_user_id');
      localStorage.removeItem('docmind_name');
      window.dispatchEvent(new Event('docmind:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
