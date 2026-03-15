import React from 'react';
import { colors } from '../../theme';

function formatValue(value, format) {
  if (value === undefined || value === null) return null;
  switch (format) {
    case 'currency': {
      const dollars = value / 100;
      return dollars >= 1_000_000
        ? `$${(dollars / 1_000_000).toFixed(1)}M`
        : dollars >= 1_000
        ? `$${(dollars / 1_000).toFixed(1)}K`
        : `$${dollars.toFixed(2)}`;
    }
    case 'percent':
      return `${(value * 100).toFixed(1)}%`;
    case 'number':
    default:
      return typeof value === 'number'
        ? value.toLocaleString()
        : value;
  }
}

function Skeleton({ width, height }) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 4,
        background: `linear-gradient(90deg, ${colors.border} 25%, ${colors.background} 50%, ${colors.border} 75%)`,
        backgroundSize: '200% 100%',
        animation: 'shimmer 1.5s infinite',
      }}
    />
  );
}

export default function MetricCard({ label, value, delta, deltaLabel, format = 'number' }) {
  const isLoading = value === undefined || value === null;
  const deltaPositive = delta !== undefined && delta !== null && delta >= 0;

  return (
    <div
      style={{
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 8,
        padding: 20,
        flex: 1,
        minWidth: 180,
      }}
    >
      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
      <div style={{ fontSize: 12, color: colors.textDim, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {label}
      </div>
      {isLoading ? (
        <>
          <Skeleton width={100} height={28} />
          <div style={{ marginTop: 8 }}>
            <Skeleton width={80} height={14} />
          </div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 26, fontWeight: 700, color: colors.text, lineHeight: 1.2 }}>
            {formatValue(value, format)}
          </div>
          {delta !== undefined && delta !== null && (
            <div
              style={{
                fontSize: 12,
                color: deltaPositive ? colors.success : colors.danger,
                marginTop: 6,
                fontWeight: 500,
              }}
            >
              {deltaPositive ? '\u2191' : '\u2193'} {Math.abs(delta).toFixed(1)}% {deltaLabel || 'vs prior period'}
            </div>
          )}
        </>
      )}
    </div>
  );
}
