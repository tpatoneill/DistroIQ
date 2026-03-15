import React from 'react';
import { useNavigate } from 'react-router-dom';
import { colors, statusBadge } from '../../theme';

function formatCurrency(cents) {
  return `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function StatusBadge({ status }) {
  const key = (status || '').toLowerCase();
  const badge = statusBadge[key] || statusBadge.pending;
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 500,
        background: badge.bg,
        color: badge.text,
        textTransform: 'capitalize',
      }}
    >
      {status}
    </span>
  );
}

const headerStyle = {
  padding: '10px 14px',
  fontSize: 12,
  fontWeight: 600,
  color: colors.textDim,
  textAlign: 'left',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  borderBottom: `1px solid ${colors.border}`,
};

const cellStyle = {
  padding: '12px 14px',
  fontSize: 13,
  color: colors.text,
  borderBottom: `1px solid ${colors.border}`,
};

export default function OrdersTable({ orders = [], total, page, onPageChange, pageSize = 20 }) {
  const navigate = useNavigate();
  const totalPages = Math.ceil((total || orders.length) / pageSize);

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 8,
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '16px 20px', fontSize: 14, fontWeight: 600, color: colors.text }}>
        Recent Orders
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={headerStyle}>Order ID</th>
              <th style={headerStyle}>Account</th>
              <th style={headerStyle}>Region</th>
              <th style={headerStyle}>Value</th>
              <th style={headerStyle}>Status</th>
              <th style={headerStyle}>Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ ...cellStyle, textAlign: 'center', color: colors.textDim, padding: 32 }}>
                  No orders found
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr
                  key={order.id || order.order_id}
                  onClick={() => navigate(`/orders/${order.id || order.order_id}`)}
                  style={{ cursor: 'pointer', transition: 'background 0.15s' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = colors.background)}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ ...cellStyle, fontWeight: 500, color: colors.primary }}>
                    {order.id || order.order_id}
                  </td>
                  <td style={cellStyle}>{order.account || order.account_name || '--'}</td>
                  <td style={cellStyle}>{order.region || '--'}</td>
                  <td style={{ ...cellStyle, fontWeight: 500 }}>
                    {order.value !== undefined ? formatCurrency(order.value) : order.total !== undefined ? formatCurrency(order.total) : '--'}
                  </td>
                  <td style={cellStyle}>
                    <StatusBadge status={order.status} />
                  </td>
                  <td style={{ ...cellStyle, color: colors.textMuted }}>
                    {formatDate(order.date || order.created_at)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && onPageChange && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
            borderTop: `1px solid ${colors.border}`,
          }}
        >
          <span style={{ fontSize: 13, color: colors.textMuted }}>
            Page {page} of {totalPages} ({total} total)
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={(e) => { e.stopPropagation(); onPageChange(page - 1); }}
              disabled={page <= 1}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                border: `1px solid ${colors.border}`,
                background: page <= 1 ? colors.background : colors.surface,
                color: page <= 1 ? colors.textDim : colors.text,
                fontSize: 13,
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Previous
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onPageChange(page + 1); }}
              disabled={page >= totalPages}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                border: `1px solid ${colors.border}`,
                background: page >= totalPages ? colors.background : colors.surface,
                color: page >= totalPages ? colors.textDim : colors.text,
                fontSize: 13,
                cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
