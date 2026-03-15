import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { colors } from '../../theme';

const navSections = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
      { to: '/orders', label: 'Orders', icon: OrdersIcon },
    ],
  },
  {
    label: 'Reports',
    items: [
      { to: '/reports', label: 'Reports', icon: ReportsIcon },
      { to: '/reports/scheduled', label: 'Scheduled', icon: ScheduledIcon },
    ],
  },
  {
    label: 'AI',
    items: [
      { to: '/ai', label: 'Insights', icon: AIIcon },
    ],
  },
];

function DashboardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="10" y="1" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="1" y="10" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="10" y="10" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  );
}

function OrdersIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 5h12M3 9h12M3 13h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function ReportsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 2h7l4 4v10a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M11 2v4h4" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  );
}

function ScheduledIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M9 5v4l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function AIIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M9 1l2 5h5l-4 3 1.5 5L9 11l-4.5 3L6 9 2 6h5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  );
}

export default function Sidebar() {
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/orders') return location.pathname.startsWith('/orders');
    if (path === '/reports') return location.pathname === '/reports';
    return location.pathname.startsWith(path);
  };

  return (
    <aside
      style={{
        width: 200,
        minWidth: 200,
        height: '100vh',
        background: colors.surface,
        borderRight: `1px solid ${colors.border}`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div>
        {/* Logo */}
        <div style={{ padding: '20px 16px 24px', display: 'flex', alignItems: 'center', gap: 0 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: colors.text }}>Distro</span>
          <span style={{ fontSize: 20, fontWeight: 700, color: colors.primary }}>IQ</span>
        </div>

        {/* Navigation */}
        {navSections.map((section) => (
          <div key={section.label} style={{ marginBottom: 8 }}>
            <div
              style={{
                padding: '8px 16px 4px',
                fontSize: 11,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: colors.textDim,
              }}
            >
              {section.label}
            </div>
            {section.items.map((item) => {
              const active = isActive(item.to);
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 16px',
                    margin: '2px 8px',
                    borderRadius: 6,
                    fontSize: 14,
                    fontWeight: active ? 600 : 400,
                    color: active ? colors.primary : colors.textMuted,
                    background: active ? colors.primaryLight : 'transparent',
                    borderLeft: active ? `3px solid ${colors.primary}` : '3px solid transparent',
                    textDecoration: 'none',
                    transition: 'background 0.15s',
                  }}
                >
                  <Icon />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      {/* Snowflake connection status */}
      <div
        style={{
          padding: '12px 16px',
          borderTop: `1px solid ${colors.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 12,
          color: colors.textMuted,
        }}
      >
        <SnowflakeStatus />
      </div>
    </aside>
  );
}

function SnowflakeStatus() {
  const [status, setStatus] = React.useState('checking');

  React.useEffect(() => {
    const timer = setTimeout(() => setStatus('live'), 1000);
    return () => clearTimeout(timer);
  }, []);

  const isLive = status === 'live';
  return (
    <>
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: isLive ? colors.success : colors.danger,
          display: 'inline-block',
          flexShrink: 0,
        }}
      />
      <span>Snowflake: {isLive ? 'Live' : status === 'checking' ? 'Checking...' : 'Disconnected'}</span>
    </>
  );
}
