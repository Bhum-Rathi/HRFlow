import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const TOKEN_KEY = 'hrflow_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // Allows up to 60s for PDF extraction + AI API calls
});

// Attach JWT Bearer token to every outgoing request
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API errors and emit auth-expired event on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : error.message === 'Network Error'
          ? 'Cannot reach the HRFlow API server. Make sure the backend is running.'
          : 'An unexpected error occurred.');

    if (status === 401 && getStoredToken()) {
      const requestUrl = error.config?.url || '';
      // Avoid clearing token when user simply enters wrong login password
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register')) {
        setStoredToken(null);
        window.dispatchEvent(new Event('hrflow:unauthorized'));
      }
    }

    const normalized = new Error(message);
    normalized.status = status;
    normalized.errors = error.response?.data?.errors || null;
    return Promise.reject(normalized);
  }
);

export default api;
