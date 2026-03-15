import React, { useEffect } from 'react';
import { colors, statusBadge } from '../theme';
import useOrderStore from '../store/useOrderStore';
import OrdersTable from '../components/dashboard/OrdersTable';

const periods = ['7d', '30d', '90d'];
const statuses = ['', 'fulfilled', 'processing', 'delayed', 'pending', 'cancelled'];

const selectStyle = {
  padding: '7px 12px',
  borderRadius: 6,
  border: `1px solid ${colors.border}`,
  background: colors.surface,
  fontSize: 13,
  color: colors.text,
  cursor: 'pointer',
  minWidth: 120,
};

const labelStyle = {
  fontSize: 12,
  color: colors.textDim,
  marginBottom: 4,
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

export default function OrdersPage() {
  const {
    orders,
    total,
    page,
    loading,
    filters,
    setFilter,
    setPage,
    fetchOrders,
  } = useOrderStore();

  useEffect(() => {
    fetchOrders();
  }, [filters.period, filters.region, filters.status, filters.rep_id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ padding: '24px 0' }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: colors.text, marginBottom: 20, marginTop: 0 }}>
        Orders
      </h1>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <div style={labelStyle}>Period</div>
          <select
            style={selectStyle}
            value={filters.period}
            onChange={(e) => { setFilter('period', e.target.value); fetchOrders(); }}
          >
            {periods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <div style={labelStyle}>Status</div>
          <select
            style={selectStyle}
            value={filters.status}
            onChange={(e) => { setFilter('status', e.target.value); fetchOrders(); }}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>{s || 'All Statuses'}</option>
            ))}
          </select>
        </div>
        <div>
          <div style={labelStyle}>Region</div>
          <input
            type="text"
            placeholder="e.g. Northeast"
            style={{ ...selectStyle, minWidth: 140 }}
            value={filters.region}
            onChange={(e) => setFilter('region', e.target.value)}
            onBlur={() => fetchOrders()}
            onKeyDown={(e) => e.key === 'Enter' && fetchOrders()}
          />
        </div>
        <div>
          <div style={labelStyle}>Rep ID</div>
          <input
            type="text"
            placeholder="e.g. rep_001"
            style={{ ...selectStyle, minWidth: 130 }}
            value={filters.rep_id}
            onChange={(e) => setFilter('rep_id', e.target.value)}
            onBlur={() => fetchOrders()}
            onKeyDown={(e) => e.key === 'Enter' && fetchOrders()}
          />
        </div>
      </div>

      {loading ? (
        <div
          style={{
            padding: 40,
            textAlign: 'center',
            color: colors.textDim,
            fontSize: 14,
          }}
        >
          Loading orders...
        </div>
      ) : (
        <OrdersTable
          orders={orders}
          total={total}
          page={page}
          onPageChange={(p) => setPage(p)}
        />
      )}
    </div>
  );
}
