import api from './api';

export const jdService = {
  async analyzeJobDescription(data) {
    const response = await api.post('/jd/analyze', data);
    return response.data;
  },

  async getMyJobDescriptions() {
    const response = await api.get('/jd');
    return response.data;
  },

  async getJdById(id) {
    const response = await api.get(`/jd/${id}`);
    return response.data;
  },

  async deleteJd(id) {
    const response = await api.delete(`/jd/${id}`);
    return response.data;
  },
};

export default jdService;
