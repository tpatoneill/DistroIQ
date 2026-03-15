import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { colors } from '../theme';
import ForecastChart from '../components/ai/ForecastChart';
import AskAI from '../components/ai/AskAI';

const weekOptions = [4, 8, 12];

export default function AIPage() {
  // ── Insight state ──────────────────────────────────────────────────
  const [insight, setInsight] = useState('');
  const [insightLoading, setInsightLoading] = useState(true);
  const [insightError, setInsightError] = useState(null);

  // ── Forecast state ─────────────────────────────────────────────────
  const [weeks, setWeeks] = useState(4);
  const [historical, setHistorical] = useState([]);
  const [forecast, setForecast] = useState([]);
  const [forecastLoading, setForecastLoading] = useState(true);
  const [forecastError, setForecastError] = useState(null);

  // ── Fetch insight ──────────────────────────────────────────────────
  useEffect(() => {
    setInsightLoading(true);
    setInsightError(null);
    api
      .get('/ai/insight')
      .then(res => setInsight(res.data.insight))
      .catch(() => setInsightError('Failed to load insight.'))
      .finally(() => setInsightLoading(false));
  }, []);

  // ── Fetch forecast ─────────────────────────────────────────────────
  const loadForecast = useCallback(() => {
    setForecastLoading(true);
    setForecastError(null);
    api
      .get('/ai/forecast', { params: { weeks } })
      .then(res => {
        setHistorical(res.data.historical || []);
        setForecast(res.data.forecast || []);
      })
      .catch(() => setForecastError('Failed to load forecast.'))
      .finally(() => setForecastLoading(false));
  }, [weeks]);

  useEffect(() => {
    loadForecast();
  }, [loadForecast]);

  // ── Styles ─────────────────────────────────────────────────────────
  const cardStyle = {
    background: colors.surface,
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    padding: '20px 24px',
    marginBottom: 24,
  };

  const headingStyle = {
    fontSize: 16,
    fontWeight: 600,
    color: colors.text,
    margin: 0,
    marginBottom: 12,
  };

  const selectorBtnStyle = (active) => ({
    padding: '6px 14px',
    borderRadius: 4,
    border: `1px solid ${active ? colors.primary : colors.border}`,
    background: active ? colors.primaryLight : colors.surface,
    color: active ? colors.primary : colors.textMuted,
    fontSize: 13,
    fontWeight: active ? 600 : 400,
    cursor: 'pointer',
  });

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 16px' }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: colors.text, marginBottom: 24 }}>
        AI Insights
      </h1>

      {/* ── Today's Insight ─────────────────────────────────────────── */}
      <div style={cardStyle}>
        <h2 style={headingStyle}>Today's Insight</h2>
        {insightLoading && (
          <div style={{ color: colors.textMuted, fontSize: 14 }}>Generating insight...</div>
        )}
        {insightError && (
          <div style={{ color: colors.danger, fontSize: 14 }}>{insightError}</div>
        )}
        {!insightLoading && !insightError && (
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: colors.text }}>
            {insight}
          </p>
        )}
      </div>

      {/* ── Revenue Forecast ────────────────────────────────────────── */}
      <div style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <h2 style={{ ...headingStyle, marginBottom: 0 }}>Revenue Forecast</h2>
          <div style={{ display: 'flex', gap: 6 }}>
            {weekOptions.map(w => (
              <button
                key={w}
                onClick={() => setWeeks(w)}
                style={selectorBtnStyle(weeks === w)}
              >
                {w}w
              </button>
            ))}
          </div>
        </div>

        {forecastError && (
          <div style={{ color: colors.danger, fontSize: 14, marginBottom: 12 }}>
            {forecastError}
          </div>
        )}

        <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 24, height: 2, background: colors.primary }} />
            <span style={{ color: colors.textMuted }}>Historical</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div
              style={{
                width: 24,
                height: 0,
                borderTop: `2px dashed ${colors.primaryMid}`,
              }}
            />
            <span style={{ color: colors.textMuted }}>Forecast</span>
          </div>
        </div>

        <ForecastChart
          historical={historical}
          forecast={forecast}
          loading={forecastLoading}
        />
      </div>

      {/* ── Ask AI ──────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ ...headingStyle, marginBottom: 12 }}>Ask AI</h2>
        <AskAI />
      </div>
    </div>
  );
}
