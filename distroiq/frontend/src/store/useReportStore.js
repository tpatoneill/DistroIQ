import { create } from 'zustand';
import api from '../api/client';

const useReportStore = create((set, get) => ({
  reports: [],
  scheduled: [],
  loading: false,
  error: null,
  activeJob: null, // { job_id, status, download_url }

  generateReport: async (params) => {
    set({ loading: true, error: null, activeJob: null });
    try {
      const { data } = await api.post('/reports/generate', params);
      set({ activeJob: { job_id: data.job_id, status: 'pending' }, loading: false });
      return data.job_id;
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to generate report', loading: false });
      return null;
    }
  },

  checkStatus: async (jobId) => {
    try {
      const { data } = await api.get(`/reports/status/${jobId}`);
      set({ activeJob: { job_id: jobId, status: data.status, download_url: data.download_url } });
      return data;
    } catch {
      return null;
    }
  },

  clearActiveJob: () => {
    set({ activeJob: null });
  },

  fetchHistory: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/reports/history');
      set({ reports: data, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to fetch history', loading: false });
    }
  },

  fetchScheduled: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/reports/scheduled');
      set({ scheduled: data, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to fetch scheduled reports', loading: false });
    }
  },

  createSchedule: async (params) => {
    set({ error: null });
    try {
      const { data } = await api.post('/reports/schedule', params);
      set((state) => ({ scheduled: [data, ...state.scheduled] }));
      return data;
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to create schedule' });
      return null;
    }
  },

  deleteSchedule: async (id) => {
    try {
      await api.delete(`/reports/scheduled/${id}`);
      set((state) => ({ scheduled: state.scheduled.filter((s) => s.id !== id) }));
      return true;
    } catch {
      return false;
    }
  },
}));

export default useReportStore;
