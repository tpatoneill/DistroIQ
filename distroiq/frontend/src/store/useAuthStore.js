import { create } from 'zustand';
import api from '../api/client';

const useAuthStore = create((set) => ({
  user: null,
  token: localStorage.getItem('jwt') || null,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('jwt', data.token);
      set({ user: data.user, token: data.token, loading: false });
      return true;
    } catch (err) {
      const message = err.response?.data?.error || 'Login failed';
      set({ error: message, loading: false });
      return false;
    }
  },

  fetchMe: async () => {
    const token = localStorage.getItem('jwt');
    if (!token) return;
    set({ loading: true });
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, loading: false });
    } catch {
      localStorage.removeItem('jwt');
      set({ user: null, token: null, loading: false });
    }
  },

  logout: () => {
    localStorage.removeItem('jwt');
    set({ user: null, token: null });
    window.location.href = '/login';
  },
}));

export default useAuthStore;
