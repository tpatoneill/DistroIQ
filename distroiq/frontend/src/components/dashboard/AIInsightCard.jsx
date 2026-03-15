import React from 'react';
import { colors } from '../../theme';

function SkeletonLines() {
  return (
    <div>
      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      {[100, 85, 60].map((w, i) => (
        <div
          key={i}
          style={{
            height: 14,
            width: `${w}%`,
            borderRadius: 4,
            marginBottom: i < 2 ? 8 : 0,
            background: `linear-gradient(90deg, ${colors.primaryMid}22 25%, ${colors.primaryLight} 50%, ${colors.primaryMid}22 75%)`,
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.5s infinite',
          }}
        />
      ))}
    </div>
  );
}

export default function AIInsightCard({ insight, loading, onRefresh }) {
  return (
    <div
      style={{
        background: colors.primaryLight,
        border: `1px solid ${colors.primaryMid}33`,
        borderRadius: 8,
        padding: '16px 20px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '1px',
            color: colors.primary,
          }}
        >
          AI Insight
        </span>
        <button
          onClick={onRefresh}
          disabled={loading}
          style={{
            background: 'none',
            border: `1px solid ${colors.primary}44`,
            borderRadius: 6,
            padding: '4px 12px',
            fontSize: 12,
            color: colors.primary,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.5 : 1,
            fontWeight: 500,
          }}
        >
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>
      {loading && !insight ? (
        <SkeletonLines />
      ) : (
        <div style={{ fontSize: 14, lineHeight: 1.6, color: colors.text }}>
          {insight || 'Click refresh to generate an AI insight for this period.'}
        </div>
      )}
    </div>
  );
}
