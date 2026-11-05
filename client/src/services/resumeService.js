import api from './api';

export const resumeService = {
  async uploadResume(file, onProgress) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/resume/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onProgress(percentCompleted);
        }
      },
    });

    return response.data;
  },

  async getMyResumes() {
    const response = await api.get('/resume');
    return response.data;
  },

  async getResumeById(id) {
    const response = await api.get(`/resume/${id}`);
    return response.data;
  },

  async deleteResume(id) {
    const response = await api.delete(`/resume/${id}`);
    return response.data;
  },
};

export default resumeService;
