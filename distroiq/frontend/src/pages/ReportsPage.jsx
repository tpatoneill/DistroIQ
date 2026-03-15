import React, { useState } from 'react';
import { colors } from '../theme';
import ReportBuilder from '../components/reports/ReportBuilder';
import ReportHistory from '../components/reports/ReportHistory';
import ScheduleForm from '../components/reports/ScheduleForm';

const TABS = [
  { key: 'generate', label: 'Generate Report' },
  { key: 'scheduled', label: 'Scheduled Reports' },
];

const styles = {
  page: {
    padding: '0 0 40px',
  },
  header: {
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: 600,
    color: colors.text,
    margin: '0 0 4px',
  },
  pageSubtitle: {
    fontSize: 14,
    color: colors.textMuted,
    margin: 0,
  },
  tabBar: {
    display: 'flex',
    gap: 0,
    borderBottom: `2px solid ${colors.border}`,
    marginBottom: 24,
  },
  tab: (active) => ({
    padding: '10px 20px',
    fontSize: 14,
    fontWeight: active ? 600 : 400,
    color: active ? colors.primary : colors.textMuted,
    background: 'none',
    border: 'none',
    borderBottom: active ? `2px solid ${colors.primary}` : '2px solid transparent',
    marginBottom: -2,
    cursor: 'pointer',
    transition: 'color 0.15s, border-color 0.15s',
  }),
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
};

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('generate');

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.pageTitle}>Reports</h1>
        <p style={styles.pageSubtitle}>Generate, download, and schedule reports</p>
      </div>

      <div style={styles.tabBar}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            style={styles.tab(activeTab === tab.key)}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={styles.content}>
        {activeTab === 'generate' && (
          <>
            <ReportBuilder />
            <ReportHistory />
          </>
        )}
        {activeTab === 'scheduled' && (
          <ScheduleForm />
        )}
      </div>
    </div>
  );
}
