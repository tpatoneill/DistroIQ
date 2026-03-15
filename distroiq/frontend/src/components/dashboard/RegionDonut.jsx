import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { colors } from '../../theme';

const CHART_COLORS = [
  colors.primary,
  colors.primaryMid,
  colors.success,
  colors.warning,
  colors.danger,
  '#6C5CE7',
  '#00B894',
  '#E17055',
];

function formatDollars(cents) {
  const dollars = cents / 100;
  if (dollars >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(1)}M`;
  if (dollars >= 1_000) return `$${(dollars / 1_000).toFixed(0)}K`;
  return `$${dollars.toFixed(0)}`;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const { region, revenue, pct } = payload[0].payload;
  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 6,
        padding: '8px 12px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 600, color: colors.text }}>{region}</div>
      <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
        {formatDollars(revenue)} ({pct}%)
      </div>
    </div>
  );
}

export default function RegionDonut({ data = [] }) {
  if (!data.length) {
    return (
      <div
        style={{
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: 8,
          padding: 20,
          height: 340,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: colors.textDim,
          fontSize: 14,
        }}
      >
        No region data available
      </div>
    );
  }

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 8,
        padding: 20,
      }}
    >
      <div style={{ fontSize: 14, fontWeight: 600, color: colors.text, marginBottom: 16 }}>
        Revenue by Region
      </div>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ width: 180, height: 180, flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="revenue"
                nameKey="region"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                animationDuration={800}
                animationEasing="ease-out"
              >
                {data.map((_, index) => (
                  <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div style={{ marginLeft: 16, flex: 1 }}>
          {data.map((item, index) => (
            <div
              key={item.region}
              style={{
                display: 'flex',
                alignItems: 'center',
                marginBottom: 8,
                fontSize: 13,
              }}
            >
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: CHART_COLORS[index % CHART_COLORS.length],
                  marginRight: 8,
                  flexShrink: 0,
                }}
              />
              <span style={{ color: colors.text, flex: 1 }}>{item.region}</span>
              <span style={{ color: colors.textMuted, marginLeft: 8, fontWeight: 500 }}>
                {item.pct}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
