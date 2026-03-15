import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
} from 'recharts';
import { colors } from '../../theme';

function formatCurrency(value) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  const actual = payload.find(p => p.dataKey === 'revenue');
  const forecast = payload.find(p => p.dataKey === 'predicted_revenue');

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 6,
        padding: '10px 14px',
        fontSize: 13,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 4, color: colors.text }}>{label}</div>
      {actual && actual.value != null && (
        <div style={{ color: colors.primary }}>
          Actual: {formatCurrency(actual.value)}
        </div>
      )}
      {forecast && forecast.value != null && (
        <div style={{ color: colors.primaryMid }}>
          Forecast: {formatCurrency(forecast.value)}
        </div>
      )}
      {forecast && forecast.payload && forecast.payload.confidence && (
        <div style={{ color: colors.textDim, fontSize: 12, marginTop: 2 }}>
          Confidence: {forecast.payload.confidence}
        </div>
      )}
    </div>
  );
}

const confidenceBand = { high: 0.05, medium: 0.10, low: 0.18 };

export default function ForecastChart({ historical = [], forecast = [], loading }) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: colors.textMuted, fontSize: 14 }}>
        Generating forecast...
      </div>
    );
  }

  // Build combined dataset: historical entries then forecast entries
  const histData = historical.map(w => ({
    week: w.label,
    revenue: w.revenue,
    predicted_revenue: null,
    upperBand: null,
    lowerBand: null,
  }));

  const forecastData = forecast.map(f => {
    const band = confidenceBand[f.confidence] || 0.10;
    return {
      week: f.week,
      revenue: null,
      predicted_revenue: f.predicted_revenue,
      upperBand: Math.round(f.predicted_revenue * (1 + band)),
      lowerBand: Math.round(f.predicted_revenue * (1 - band)),
    };
  });

  // Bridge: connect last historical point to first forecast point
  if (histData.length > 0 && forecastData.length > 0) {
    const lastHist = histData[histData.length - 1];
    forecastData[0] = {
      ...forecastData[0],
      revenue: lastHist.revenue,
    };
  }

  const chartData = [...histData, ...forecastData];

  if (chartData.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: colors.textMuted, fontSize: 14 }}>
        No data available for forecast.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={colors.border} />
        <XAxis
          dataKey="week"
          tick={{ fontSize: 11, fill: colors.textDim }}
          tickLine={false}
          axisLine={{ stroke: colors.border }}
        />
        <YAxis
          tickFormatter={formatCurrency}
          tick={{ fontSize: 11, fill: colors.textDim }}
          tickLine={false}
          axisLine={false}
          width={60}
        />
        <Tooltip content={<CustomTooltip />} />

        {/* Confidence band (rendered as area between upper and lower) */}
        <Area
          type="monotone"
          dataKey="upperBand"
          stroke="none"
          fill={colors.primaryLight}
          fillOpacity={0.5}
          connectNulls={false}
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey="lowerBand"
          stroke="none"
          fill={colors.surface}
          fillOpacity={1}
          connectNulls={false}
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />

        {/* Historical line — solid */}
        <Line
          type="monotone"
          dataKey="revenue"
          stroke={colors.primary}
          strokeWidth={2}
          dot={{ r: 3, fill: colors.primary }}
          activeDot={{ r: 5 }}
          connectNulls={false}
        />

        {/* Forecast line — dashed */}
        <Line
          type="monotone"
          dataKey="predicted_revenue"
          stroke={colors.primaryMid}
          strokeWidth={2}
          strokeDasharray="6 3"
          dot={{ r: 3, fill: colors.primaryMid }}
          activeDot={{ r: 5 }}
          connectNulls={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
