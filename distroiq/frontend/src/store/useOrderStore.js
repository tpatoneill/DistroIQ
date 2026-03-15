import { create } from 'zustand';
import api from '../api/client';

const useOrderStore = create((set, get) => ({
  orders: [],
  total: 0,
  page: 1,
  limit: 20,
  loading: false,
  error: null,
  selectedOrder: null,
  detailLoading: false,

  filters: {
    period: '30d',
    region: '',
    status: '',
    rep_id: '',
  },

  setFilter: (key, value) => {
    set((state) => ({
      filters: { ...state.filters, [key]: value },
      page: 1,
    }));
  },

  setPage: (page) => {
    set({ page });
    get().fetchOrders();
  },

  fetchOrders: async (overrides = {}) => {
    const { filters, page, limit } = get();
    set({ loading: true, error: null });
    try {
      const params = {
        period: filters.period,
        page,
        limit,
        ...overrides,
      };
      if (filters.region) params.region = filters.region;
      if (filters.status) params.status = filters.status;
      if (filters.rep_id) params.rep_id = filters.rep_id;

      const { data } = await api.get('/orders', { params });
      set({
        orders: data.orders || [],
        total: data.total || 0,
        page: data.page || page,
        loading: false,
      });
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to fetch orders', loading: false });
    }
  },

  fetchOrderById: async (id) => {
    set({ detailLoading: true, error: null, selectedOrder: null });
    try {
      const { data } = await api.get(`/orders/${id}`);
      set({ selectedOrder: data, detailLoading: false });
    } catch (err) {
      set({ error: err.response?.data?.error || 'Failed to fetch order', detailLoading: false });
    }
  },
}));

export default useOrderStore;
