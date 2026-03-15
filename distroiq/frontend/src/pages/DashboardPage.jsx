import React, { useEffect } from 'react';
import { colors } from '../theme';
import useDashboardStore from '../store/useDashboardStore';
import MetricCard from '../components/dashboard/MetricCard';
import RevenueChart from '../components/dashboard/RevenueChart';
import RegionDonut from '../components/dashboard/RegionDonut';
import OrdersTable from '../components/dashboard/OrdersTable';
import AIInsightCard from '../components/dashboard/AIInsightCard';

const periods = ['7d', '30d', '90d'];

const pillBase = {
  padding: '6px 16px',
  borderRadius: 20,
  border: 'none',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'all 0.15s',
};

export default function DashboardPage() {
  const {
    period,
    setPeriod,
    summary,
    revenueByPeriod,
    byRegion,
    recentOrders,
    insight,
    loading,
    insightLoading,
    fetchAll,
    fetchInsight,
  } = useDashboardStore();

  useEffect(() => {
    fetchAll();
    fetchInsight();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePeriodChange = (p) => {
    if (p === period) return;
    setPeriod(p);
    fetchInsight();
  };

  const vs = summary?.vs_prior || {};

  return (
    <div style={{ padding: '24px 0' }}>
      {/* Period pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
        <span style={{ fontSize: 13, color: colors.textMuted, marginRight: 4 }}>Period:</span>
        {periods.map((p) => (
          <button
            key={p}
            onClick={() => handlePeriodChange(p)}
            style={{
              ...pillBase,
              background: period === p ? colors.primary : colors.surface,
              color: period === p ? '#fff' : colors.text,
              border: period === p ? 'none' : `1px solid ${colors.border}`,
            }}
          >
            {p}
          </button>
        ))}
      </div>

      {/* AI Insight card */}
      <div style={{ marginBottom: 20 }}>
        <AIInsightCard
          insight={insight}
          loading={insightLoading}
          onRefresh={fetchInsight}
        />
      </div>

      {/* 4 metric cards */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        <MetricCard
          label="Revenue"
          value={summary?.revenue}
          delta={vs.revenue_pct}
          format="currency"
        />
        <MetricCard
          label="Orders"
          value={summary?.orders}
          delta={vs.orders_pct}
          format="number"
        />
        <MetricCard
          label="Avg Order Value"
          value={summary?.avg_order_value}
          delta={vs.aov_pct}
          format="currency"
        />
        <MetricCard
          label="Fill Rate"
          value={summary?.fill_rate}
          delta={vs.fill_rate_pct}
          format="percent"
        />
      </div>

      {/* Charts row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <RevenueChart data={revenueByPeriod} />
        <RegionDonut data={byRegion} />
      </div>

      {/* Orders table */}
      <OrdersTable orders={recentOrders} />
    </div>
  );
}
