import React, { useState, useEffect, useRef } from 'react';
import { colors } from '../../theme';
import useReportStore from '../../store/useReportStore';

const REPORT_TYPES = [
  { value: 'sales_summary', label: 'Sales Summary' },
  { value: 'order_detail', label: 'Order Detail' },
  { value: 'regional_breakdown', label: 'Region Breakdown' },
  { value: 'rep_performance', label: 'Rep Performance' },
];

const PERIODS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

const FORMATS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'csv', label: 'CSV' },
];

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
    margin: '0 0 20px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: 500,
    color: colors.textMuted,
  },
  select: {
    padding: '8px 12px',
    borderRadius: 6,
    border: `1px solid ${colors.border}`,
    fontSize: 14,
    color: colors.text,
    background: colors.surface,
    outline: 'none',
  },
  input: {
    padding: '8px 12px',
    borderRadius: 6,
    border: `1px solid ${colors.border}`,
    fontSize: 14,
    color: colors.text,
    outline: 'none',
  },
  formatToggle: {
    display: 'flex',
    gap: 0,
    borderRadius: 6,
    overflow: 'hidden',
    border: `1px solid ${colors.border}`,
  },
  formatBtn: (active) => ({
    flex: 1,
    padding: '8px 16px',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    border: 'none',
    background: active ? colors.primary : colors.surface,
    color: active ? '#fff' : colors.textMuted,
    transition: 'background 0.15s, color 0.15s',
  }),
  actions: {
    marginTop: 20,
    display: 'flex',
    alignItems: 'center',
    gap: 16,
  },
  generateBtn: (disabled) => ({
    padding: '10px 24px',
    borderRadius: 6,
    border: 'none',
    background: disabled ? colors.textDim : colors.primary,
    color: '#fff',
    fontSize: 14,
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
  }),
  progressContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  statusText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  downloadBtn: {
    padding: '8px 16px',
    borderRadius: 6,
    border: 'none',
    background: colors.success,
    color: '#fff',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    textDecoration: 'none',
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
  spinner: {
    width: 16,
    height: 16,
    border: `2px solid ${colors.border}`,
    borderTop: `2px solid ${colors.primary}`,
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
};

export default function ReportBuilder() {
  const [type, setType] = useState('sales_summary');
  const [period, setPeriod] = useState('30d');
  const [format, setFormat] = useState('pdf');
  const [region, setRegion] = useState('');
  const [status, setStatus] = useState('');
  const [repId, setRepId] = useState('');

  const { generateReport, checkStatus, activeJob, clearActiveJob, error } = useReportStore();
  const pollRef = useRef(null);

  // Poll for job status
  useEffect(() => {
    if (activeJob && (activeJob.status === 'pending' || activeJob.status === 'processing')) {
      pollRef.current = setInterval(async () => {
        const result = await checkStatus(activeJob.job_id);
        if (result && (result.status === 'completed' || result.status === 'failed')) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      }, 1500);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [activeJob?.job_id, activeJob?.status, checkStatus]);

  const handleGenerate = async () => {
    const filters = {};
    if (region) filters.region = region;
    if (status) filters.status = status;
    if (repId) filters.rep_id = repId;

    await generateReport({
      type,
      period,
      filters: Object.keys(filters).length > 0 ? filters : undefined,
      format,
    });
  };

  const isGenerating = activeJob && (activeJob.status === 'pending' || activeJob.status === 'processing');

  const handleDownload = () => {
    if (activeJob?.download_url) {
      const token = localStorage.getItem('jwt');
      window.open(`http://localhost:4000${activeJob.download_url}?token=${token}`, '_blank');
    }
  };

  return (
    <div style={styles.container}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <h3 style={styles.title}>Generate Report</h3>
      <div style={styles.grid}>
        <div style={styles.field}>
          <label style={styles.label}>Report Type</label>
          <select style={styles.select} value={type} onChange={(e) => setType(e.target.value)}>
            {REPORT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Period</label>
          <select style={styles.select} value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Region (optional)</label>
          <input
            style={styles.input}
            type="text"
            placeholder="e.g. Northeast"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Status (optional)</label>
          <select style={styles.select} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="fulfilled">Fulfilled</option>
            <option value="processing">Processing</option>
            <option value="delayed">Delayed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Rep ID (optional)</label>
          <input
            style={styles.input}
            type="text"
            placeholder="e.g. REP-001"
            value={repId}
            onChange={(e) => setRepId(e.target.value)}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Format</label>
          <div style={styles.formatToggle}>
            {FORMATS.map((f) => (
              <button
                key={f.value}
                style={styles.formatBtn(format === f.value)}
                onClick={() => setFormat(f.value)}
                type="button"
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.actions}>
        <button
          style={styles.generateBtn(isGenerating)}
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? 'Generating...' : 'Generate Report'}
        </button>

        {isGenerating && (
          <div style={styles.progressContainer}>
            <div style={styles.spinner} />
            <span style={styles.statusText}>
              {activeJob.status === 'pending' ? 'Queued...' : 'Processing...'}
            </span>
          </div>
        )}

        {activeJob?.status === 'completed' && (
          <div style={styles.progressContainer}>
            <span style={{ ...styles.statusText, color: colors.success }}>Report ready!</span>
            <button style={styles.downloadBtn} onClick={handleDownload}>
              Download {format.toUpperCase()}
            </button>
            <button
              style={{ ...styles.downloadBtn, background: colors.textDim }}
              onClick={clearActiveJob}
            >
              Dismiss
            </button>
          </div>
        )}

        {activeJob?.status === 'failed' && (
          <div style={styles.progressContainer}>
            <span style={styles.errorText}>Generation failed. Please try again.</span>
            <button
              style={{ ...styles.downloadBtn, background: colors.textDim }}
              onClick={clearActiveJob}
            >
              Dismiss
            </button>
          </div>
        )}

        {error && !activeJob && (
          <span style={styles.errorText}>{error}</span>
        )}
      </div>
    </div>
  );
}
