import api from './api.js';

export const departmentService = {
  async list() {
    const { data } = await api.get('/departments');
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/departments', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/departments/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/departments/${id}`);
    return data;
  },
};
