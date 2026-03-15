import { create } from 'zustand';
import api from '../api/client';

const useDashboardStore = create((set, get) => ({
  period: '30d',
  summary: null,
  revenueByPeriod: [],
  byRegion: [],
  recentOrders: [],
  insight: null,
  loading: false,
  insightLoading: false,
  error: null,

  setPeriod: (period) => {
    set({ period });
    get().fetchAll();
  },

  fetchAll: async () => {
    const { period } = get();
    set({ loading: true, error: null });
    try {
      const [summaryRes, revenueRes, regionRes, ordersRes] = await Promise.all([
        api.get('/dashboard/summary', { params: { period } }),
        api.get('/dashboard/revenue-by-period', { params: { period } }),
        api.get('/dashboard/by-region', { params: { period } }),
        api.get('/dashboard/recent-orders', { params: { limit: 20 } }),
      ]);
      set({
        summary: summaryRes.data,
        revenueByPeriod: revenueRes.data.weeks || [],
        byRegion: regionRes.data.regions || [],
        recentOrders: Array.isArray(ordersRes.data) ? ordersRes.data : ordersRes.data.orders || [],
        loading: false,
      });
    } catch (err) {
      set({
        error: err.response?.data?.error || 'Failed to fetch dashboard data',
        loading: false,
      });
    }
  },

  fetchInsight: async () => {
    const { period } = get();
    set({ insightLoading: true });
    try {
      const { data } = await api.get('/ai/insight', { params: { period } });
      set({ insight: data.insight, insightLoading: false });
    } catch {
      set({ insight: 'Unable to load AI insight at this time.', insightLoading: false });
    }
  },
}));

export default useDashboardStore;
