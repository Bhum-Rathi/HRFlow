import api from './api.js';

export const screeningService = {
  async screenResume(formData) {
    const { data } = await api.post('/resume-screenings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async list(params = {}) {
    const { data } = await api.get('/resume-screenings', { params });
    return data.data;
  },
  async getById(id) {
    const { data } = await api.get(`/resume-screenings/${id}`);
    return data.data;
  },
  async remove(id) {
    const { data } = await api.delete(`/resume-screenings/${id}`);
    return data;
  },
  async openPdfInNewTab(id) {
    const response = await api.get(`/resume-screenings/${id}/file`, {
      responseType: 'blob',
    });
    const blobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  },
};
