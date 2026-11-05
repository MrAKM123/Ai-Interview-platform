import api from './api';

export const interviewConfigService = {
  async configureInterview(configData) {
    const response = await api.post('/interview/configure', configData);
    return response.data;
  },

  async getMyInterviews() {
    const response = await api.get('/interview/configured');
    return response.data;
  },

  async getInterviewById(id) {
    const response = await api.get(`/interview/configured/${id}`);
    return response.data;
  },
};

export default interviewConfigService;
