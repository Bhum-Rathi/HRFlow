import api from './api.js';

export const dashboardService = {
  async getHrDashboard() {
    const { data } = await api.get('/dashboard/hr');
    return data.data;
  },
  async getEmployeeDashboard() {
    const { data } = await api.get('/dashboard/employee');
    return data.data;
  },
};
