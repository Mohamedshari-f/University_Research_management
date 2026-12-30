import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('urtms_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config.url?.includes('/auth/login')) {
      sessionStorage.removeItem('urtms_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const getDocumentDownloadUrl = (documentId) => {
  const token = sessionStorage.getItem('urtms_token');
  return `${API_BASE_URL}/documents/${documentId}/download?token=${encodeURIComponent(token || '')}`;
};

export default api;
