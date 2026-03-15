import React, { useState, useEffect } from 'react';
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

const SCHEDULE_PRESETS = [
  { value: '0 8 * * *', label: 'Daily (8:00 AM)' },
  { value: '0 8 * * 1', label: 'Weekly (Monday 8:00 AM)' },
  { value: '0 8 1 * *', label: 'Monthly (1st, 8:00 AM)' },
  { value: 'custom', label: 'Custom cron...' },
];

const TYPE_LABELS = {
  sales_summary: 'Sales Summary',
  order_detail: 'Order Detail',
  regional_breakdown: 'Region Breakdown',
  rep_performance: 'Rep Performance',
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
  fieldFull: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    gridColumn: '1 / -1',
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
  actions: {
    marginTop: 20,
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  saveBtn: (disabled) => ({
    padding: '10px 24px',
    borderRadius: 6,
    border: 'none',
    background: disabled ? colors.textDim : colors.primary,
    color: '#fff',
    fontSize: 14,
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
  }),
  successText: {
    fontSize: 13,
    color: colors.success,
  },
  errorText: {
    fontSize: 13,
    color: colors.danger,
  },
  divider: {
    gridColumn: '1 / -1',
    borderBottom: `1px solid ${colors.border}`,
    margin: '4px 0',
  },
  // Scheduled list
  listContainer: {
    background: colors.surface,
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    padding: 24,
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
  cronBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 500,
    fontFamily: 'monospace',
    background: colors.background,
    color: colors.textMuted,
  },
  deleteBtn: {
    padding: '5px 12px',
    borderRadius: 5,
    border: 'none',
    background: colors.dangerLight,
    color: colors.danger,
    fontSize: 12,
    fontWeight: 500,
    cursor: 'pointer',
  },
  emptyState: {
    textAlign: 'center',
    padding: '32px 0',
    color: colors.textMuted,
    fontSize: 14,
  },
  emailChip: {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 4,
    fontSize: 11,
    background: colors.primaryLight,
    color: colors.primary,
    marginRight: 4,
    marginBottom: 2,
  },
};

export default function ScheduleForm() {
  const [name, setName] = useState('');
  const [type, setType] = useState('sales_summary');
  const [period, setPeriod] = useState('30d');
  const [schedulePreset, setSchedulePreset] = useState('0 8 * * 1');
  const [customCron, setCustomCron] = useState('');
  const [emails, setEmails] = useState('');
  const [region, setRegion] = useState('');
  const [status, setStatus] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const { createSchedule, fetchScheduled, deleteSchedule, scheduled, error } = useReportStore();

  useEffect(() => {
    fetchScheduled();
  }, [fetchScheduled]);

  const handleSave = async () => {
    setSuccessMsg('');
    const cronExpr = schedulePreset === 'custom' ? customCron : schedulePreset;

    if (!name.trim() || !cronExpr.trim() || !emails.trim()) return;

    const filters = {};
    if (region) filters.region = region;
    if (status) filters.status = status;

    setSaving(true);
    const result = await createSchedule({
      name: name.trim(),
      type,
      period,
      filters: Object.keys(filters).length > 0 ? filters : undefined,
      cron: cronExpr,
      emails: emails.split(',').map((e) => e.trim()).filter(Boolean),
    });
    setSaving(false);

    if (result) {
      setSuccessMsg(`Schedule "${name}" created successfully.`);
      setName('');
      setEmails('');
      setRegion('');
      setStatus('');
    }
  };

  const handleDelete = async (id) => {
    await deleteSchedule(id);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  };

  const cronLabel = (cron) => {
    const presets = {
      '0 8 * * *': 'Daily 8 AM',
      '0 8 * * 1': 'Weekly Mon 8 AM',
      '0 8 1 * *': 'Monthly 1st 8 AM',
    };
    return presets[cron] || cron;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Create Schedule Form */}
      <div style={styles.container}>
        <h3 style={styles.title}>Create Scheduled Report</h3>
        <div style={styles.grid}>
          <div style={styles.fieldFull}>
            <label style={styles.label}>Report Name</label>
            <input
              style={styles.input}
              type="text"
              placeholder="e.g. Weekly Sales Summary"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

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
            <label style={styles.label}>Status Filter (optional)</label>
            <select style={styles.select} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="fulfilled">Fulfilled</option>
              <option value="processing">Processing</option>
              <option value="delayed">Delayed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div style={styles.divider} />

          <div style={styles.field}>
            <label style={styles.label}>Schedule</label>
            <select
              style={styles.select}
              value={schedulePreset}
              onChange={(e) => setSchedulePreset(e.target.value)}
            >
              {SCHEDULE_PRESETS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          {schedulePreset === 'custom' && (
            <div style={styles.field}>
              <label style={styles.label}>Custom Cron Expression</label>
              <input
                style={{ ...styles.input, fontFamily: 'monospace' }}
                type="text"
                placeholder="e.g. 0 9 * * 1-5"
                value={customCron}
                onChange={(e) => setCustomCron(e.target.value)}
              />
            </div>
          )}

          <div style={schedulePreset === 'custom' ? styles.fieldFull : styles.field}>
            <label style={styles.label}>Email Recipients (comma-separated)</label>
            <input
              style={styles.input}
              type="text"
              placeholder="e.g. team@company.com, manager@company.com"
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
            />
          </div>
        </div>

        <div style={styles.actions}>
          <button
            style={styles.saveBtn(saving || !name.trim() || !emails.trim())}
            onClick={handleSave}
            disabled={saving || !name.trim() || !emails.trim()}
          >
            {saving ? 'Saving...' : 'Save Schedule'}
          </button>
          {successMsg && <span style={styles.successText}>{successMsg}</span>}
          {error && <span style={styles.errorText}>{error}</span>}
        </div>
      </div>

      {/* Scheduled Reports List */}
      <div style={styles.listContainer}>
        <h3 style={styles.title}>Active Schedules</h3>
        {scheduled.length === 0 ? (
          <div style={styles.emptyState}>No scheduled reports yet.</div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Type</th>
                <th style={styles.th}>Period</th>
                <th style={styles.th}>Schedule</th>
                <th style={styles.th}>Recipients</th>
                <th style={styles.th}>Created</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {scheduled.map((s) => (
                <tr key={s.id}>
                  <td style={{ ...styles.td, fontWeight: 500 }}>{s.name}</td>
                  <td style={styles.td}>{TYPE_LABELS[s.type] || s.type}</td>
                  <td style={styles.td}>{s.period || '30d'}</td>
                  <td style={styles.td}>
                    <span style={styles.cronBadge}>{cronLabel(s.cron)}</span>
                  </td>
                  <td style={styles.td}>
                    {(Array.isArray(s.emails) ? s.emails : []).map((e, i) => (
                      <span key={i} style={styles.emailChip}>{e}</span>
                    ))}
                  </td>
                  <td style={styles.td}>{formatDate(s.created_at)}</td>
                  <td style={styles.td}>
                    <button style={styles.deleteBtn} onClick={() => handleDelete(s.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
