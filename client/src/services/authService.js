import api from './api';

export const authService = {
  async register(userData) {
    const response = await api.post('/auth/register', userData);
    if (response.data.token) {
      localStorage.setItem('hireyou_token', response.data.token);
      localStorage.setItem('hireyou_user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    if (response.data.token) {
      localStorage.setItem('hireyou_token', response.data.token);
      localStorage.setItem('hireyou_user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  async getMe() {
    const response = await api.get('/auth/me');
    if (response.data.user) {
      localStorage.setItem('hireyou_user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  async updateProfile(profileData) {
    const response = await api.put('/auth/profile', profileData);
    if (response.data.user) {
      localStorage.setItem('hireyou_user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  async resetPassword(token, password) {
    const response = await api.post(`/auth/reset-password/${token}`, { password });
    if (response.data.token) {
      localStorage.setItem('hireyou_token', response.data.token);
      localStorage.setItem('hireyou_user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  logout() {
    localStorage.removeItem('hireyou_token');
    localStorage.removeItem('hireyou_user');
  },

  getStoredUser() {
    try {
      const raw = localStorage.getItem('hireyou_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  getStoredToken() {
    return localStorage.getItem('hireyou_token');
  },
};

export default authService;
