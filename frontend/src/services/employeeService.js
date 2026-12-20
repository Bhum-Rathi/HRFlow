import api from './api.js';

export const employeeService = {
  async list(params = {}) {
    const { data } = await api.get('/employees', { params });
    return { items: data.data, meta: data.meta };
  },
  async getById(id) {
    const { data } = await api.get(`/employees/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/employees', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/employees/${id}`, payload);
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/employees/${id}`);
    return data;
  },
  async getMyProfile() {
    const { data } = await api.get('/employees/me');
    return data.data;
  },
  async updateMyProfile(payload) {
    const { data } = await api.patch('/employees/me', payload);
    return data;
  },
};
