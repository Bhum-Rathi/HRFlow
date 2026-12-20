import api from './api.js';

export const attendanceService = {
  async checkIn() {
    const { data } = await api.post('/attendance/check-in');
    return data;
  },
  async checkOut() {
    const { data } = await api.post('/attendance/check-out');
    return data;
  },
  async getMine(params = {}) {
    const { data } = await api.get('/attendance/me', { params });
    return data.data;
  },
  async listAll(params = {}) {
    const { data } = await api.get('/attendance', { params });
    return data.data;
  },
};
