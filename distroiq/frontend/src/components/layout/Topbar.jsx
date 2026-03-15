import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { colors } from '../../theme';
import useAuthStore from '../../store/useAuthStore';
import useDashboardStore from '../../store/useDashboardStore';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/orders': 'Orders',
  '/reports': 'Reports',
  '/reports/scheduled': 'Scheduled Reports',
  '/ai': 'AI Insights',
  '/settings': 'Settings',
};

const periods = ['7d', '30d', '90d'];

export default function Topbar() {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { period, setPeriod } = useDashboardStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const isDashboard = location.pathname === '/dashboard';

  // Derive page title
  let title = pageTitles[location.pathname] || '';
  if (location.pathname.startsWith('/orders/') && location.pathname !== '/orders') {
    title = 'Order Detail';
  }

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const initials = user
    ? (user.name || user.email || '')
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  return (
    <header
      style={{
        height: 56,
        minHeight: 56,
        background: colors.surface,
        borderBottom: `1px solid ${colors.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
      }}
    >
      {/* Left: page title */}
      <h1 style={{ fontSize: 18, fontWeight: 600, color: colors.text, margin: 0 }}>{title}</h1>

      {/* Right controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Period pills — dashboard only */}
        {isDashboard && (
          <div style={{ display: 'flex', gap: 4 }}>
            {periods.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                style={{
                  padding: '4px 12px',
                  borderRadius: 16,
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                  background: period === p ? colors.primary : colors.background,
                  color: period === p ? '#fff' : colors.textMuted,
                  transition: 'all 0.15s',
                }}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Export PDF — dashboard only */}
        {isDashboard && (
          <button
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              border: `1px solid ${colors.border}`,
              background: colors.surface,
              fontSize: 13,
              fontWeight: 500,
              color: colors.textMuted,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 1v8m0 0l-3-3m3 3l3-3M2 10v2h10v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Export PDF
          </button>
        )}

        {/* User avatar */}
        <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: 'none',
              background: colors.primaryLight,
              color: colors.primary,
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {initials}
          </button>

          {dropdownOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 42,
                background: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: 8,
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                minWidth: 160,
                zIndex: 100,
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '10px 14px', borderBottom: `1px solid ${colors.border}` }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: colors.text }}>
                  {user?.name || user?.email || 'User'}
                </div>
                <div style={{ fontSize: 12, color: colors.textDim }}>{user?.role || 'viewer'}</div>
              </div>
              <button
                onClick={logout}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  border: 'none',
                  background: 'transparent',
                  textAlign: 'left',
                  fontSize: 13,
                  color: colors.danger,
                  cursor: 'pointer',
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
