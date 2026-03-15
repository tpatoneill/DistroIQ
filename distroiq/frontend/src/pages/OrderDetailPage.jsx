import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { colors, statusBadge } from '../theme';
import useOrderStore from '../store/useOrderStore';

function formatCurrency(cents) {
  if (cents === undefined || cents === null) return '--';
  return `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(isoString) {
  if (!isoString) return '--';
  const d = new Date(isoString);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function StatusBadge({ status }) {
  const key = (status || '').toLowerCase();
  const badge = statusBadge[key] || statusBadge.pending;
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '4px 12px',
        borderRadius: 12,
        fontSize: 13,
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

const headerCell = {
  padding: '10px 14px',
  fontSize: 12,
  fontWeight: 600,
  color: colors.textDim,
  textAlign: 'left',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  borderBottom: `1px solid ${colors.border}`,
};

const bodyCell = {
  padding: '12px 14px',
  fontSize: 13,
  color: colors.text,
  borderBottom: `1px solid ${colors.border}`,
};

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedOrder, detailLoading, error, fetchOrderById } = useOrderStore();

  useEffect(() => {
    fetchOrderById(id);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (detailLoading) {
    return (
      <div style={{ padding: '40px 0', textAlign: 'center', color: colors.textDim, fontSize: 14 }}>
        Loading order details...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '40px 0', textAlign: 'center', color: colors.danger, fontSize: 14 }}>
        {error}
      </div>
    );
  }

  if (!selectedOrder) {
    return (
      <div style={{ padding: '40px 0', textAlign: 'center', color: colors.textDim, fontSize: 14 }}>
        Order not found.
      </div>
    );
  }

  const order = selectedOrder;
  const lineItems = order.line_items || order.items || [];

  return (
    <div style={{ padding: '24px 0' }}>
      {/* Back button */}
      <button
        onClick={() => navigate('/orders')}
        style={{
          background: 'none',
          border: 'none',
          color: colors.primary,
          fontSize: 13,
          cursor: 'pointer',
          padding: 0,
          marginBottom: 20,
          fontWeight: 500,
        }}
      >
        &larr; Back to Orders
      </button>

      {/* Order header */}
      <div
        style={{
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: 8,
          padding: 24,
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: colors.text, margin: 0 }}>
              Order {order.id || order.order_id}
            </h1>
            <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 6 }}>
              {order.account || order.account_name}
            </div>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 20,
            marginTop: 20,
            paddingTop: 20,
            borderTop: `1px solid ${colors.border}`,
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: colors.textDim, marginBottom: 4, textTransform: 'uppercase' }}>Region</div>
            <div style={{ fontSize: 14, color: colors.text, fontWeight: 500 }}>{order.region || '--'}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: colors.textDim, marginBottom: 4, textTransform: 'uppercase' }}>Date</div>
            <div style={{ fontSize: 14, color: colors.text, fontWeight: 500 }}>{formatDate(order.date || order.created_at)}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: colors.textDim, marginBottom: 4, textTransform: 'uppercase' }}>Total</div>
            <div style={{ fontSize: 14, color: colors.text, fontWeight: 700 }}>
              {formatCurrency(order.value || order.total)}
            </div>
          </div>
          {order.rep && (
            <div>
              <div style={{ fontSize: 12, color: colors.textDim, marginBottom: 4, textTransform: 'uppercase' }}>Sales Rep</div>
              <div style={{ fontSize: 14, color: colors.text, fontWeight: 500 }}>{order.rep}</div>
            </div>
          )}
        </div>
      </div>

      {/* Line items */}
      {lineItems.length > 0 && (
        <div
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 20px', fontSize: 14, fontWeight: 600, color: colors.text }}>
            Line Items
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={headerCell}>Product</th>
                <th style={headerCell}>SKU</th>
                <th style={headerCell}>Qty</th>
                <th style={headerCell}>Unit Price</th>
                <th style={headerCell}>Total</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((item, idx) => (
                <tr key={idx}>
                  <td style={bodyCell}>{item.product || item.name || '--'}</td>
                  <td style={{ ...bodyCell, color: colors.textMuted }}>{item.sku || '--'}</td>
                  <td style={bodyCell}>{item.qty || item.quantity || 0}</td>
                  <td style={bodyCell}>{formatCurrency(item.unit_price || item.price)}</td>
                  <td style={{ ...bodyCell, fontWeight: 500 }}>
                    {formatCurrency(item.total || (item.unit_price || item.price) * (item.qty || item.quantity || 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
