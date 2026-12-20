import api from './api.js';

export const leaveService = {
  async apply(payload) {
    const { data } = await api.post('/leaves', payload);
    return data;
  },
  async getMine(params = {}) {
    const { data } = await api.get('/leaves/me', { params });
    return data.data;
  },
  async listAll(params = {}) {
    const { data } = await api.get('/leaves', { params });
    return data.data;
  },
  async review(id, payload) {
    const { data } = await api.patch(`/leaves/${id}/review`, payload);
    return data;
  },
};
