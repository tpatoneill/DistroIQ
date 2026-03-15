import React, { useEffect } from 'react';
import { colors, statusBadge } from '../../theme';
import useReportStore from '../../store/useReportStore';

const TYPE_LABELS = {
  sales_summary: 'Sales Summary',
  order_detail: 'Order Detail',
  regional_breakdown: 'Region Breakdown',
  rep_performance: 'Rep Performance',
};

const PERIOD_LABELS = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
};

const STATUS_STYLES = {
  completed: { bg: statusBadge.fulfilled.bg, text: statusBadge.fulfilled.text },
  pending: { bg: statusBadge.pending.bg, text: statusBadge.pending.text },
  processing: { bg: statusBadge.processing.bg, text: statusBadge.processing.text },
  failed: { bg: statusBadge.delayed.bg, text: statusBadge.delayed.text },
};

const styles = {
  container: {
    background: colors.surface,
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    padding: 24,
  },
  title: {
    fontSize: 16,
    fontWeight: 600,
    color: colors.text,
    margin: '0 0 16px',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 13,
  },
  th: {
    textAlign: 'left',
    padding: '10px 12px',
    background: colors.background,
    fontWeight: 500,
    color: colors.textMuted,
    borderBottom: `2px solid ${colors.border}`,
    fontSize: 12,
  },
  td: {
    padding: '10px 12px',
    borderBottom: `1px solid ${colors.border}`,
    color: colors.text,
  },
  badge: (status) => {
    const s = STATUS_STYLES[status] || STATUS_STYLES.pending;
    return {
      display: 'inline-block',
      padding: '2px 10px',
      borderRadius: 99,
      fontSize: 11,
      fontWeight: 500,
      background: s.bg,
      color: s.text,
    };
  },
  downloadBtn: {
    padding: '5px 12px',
    borderRadius: 5,
    border: 'none',
    background: colors.primary,
    color: '#fff',
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
  },
  disabledBtn: {
    padding: '5px 12px',
    borderRadius: 5,
    border: 'none',
    background: colors.textDim,
    color: '#fff',
    fontSize: 12,
    fontWeight: 500,
    cursor: 'not-allowed',
  },
  emptyState: {
    textAlign: 'center',
    padding: '32px 0',
    color: colors.textMuted,
    fontSize: 14,
  },
  formatBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 4,
    fontSize: 10,
    fontWeight: 600,
    textTransform: 'uppercase',
    background: colors.primaryLight,
    color: colors.primary,
    letterSpacing: 0.5,
  },
};

export default function ReportHistory() {
  const { reports, fetchHistory, loading } = useReportStore();

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDownload = (job) => {
    if (job.download_url) {
      const token = localStorage.getItem('jwt');
      window.open(`http://localhost:4000${job.download_url}?token=${token}`, '_blank');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>Report History</h3>
      {loading && reports.length === 0 ? (
        <div style={styles.emptyState}>Loading...</div>
      ) : reports.length === 0 ? (
        <div style={styles.emptyState}>No reports generated yet.</div>
      ) : (
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Period</th>
              <th style={styles.th}>Format</th>
              <th style={styles.th}>Status</th>
              <th style={styles.th}>Generated</th>
              <th style={styles.th}>Download</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id}>
                <td style={styles.td}>{TYPE_LABELS[r.type] || r.type}</td>
                <td style={styles.td}>{PERIOD_LABELS[r.period] || r.period || 'N/A'}</td>
                <td style={styles.td}>
                  <span style={styles.formatBadge}>{r.format || 'pdf'}</span>
                </td>
                <td style={styles.td}>
                  <span style={styles.badge(r.status)}>{r.status}</span>
                </td>
                <td style={styles.td}>{formatDate(r.created_at)}</td>
                <td style={styles.td}>
                  {r.status === 'completed' ? (
                    <button style={styles.downloadBtn} onClick={() => handleDownload(r)}>
                      Download
                    </button>
                  ) : (
                    <button style={styles.disabledBtn} disabled>
                      {r.status === 'failed' ? 'Failed' : 'Pending'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
