import api from './api.js';

export const authService = {
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    return data.data;
  },
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data.data;
  },
  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  async me() {
    const { data } = await api.get('/auth/me');
    return data.data;
  },
};
