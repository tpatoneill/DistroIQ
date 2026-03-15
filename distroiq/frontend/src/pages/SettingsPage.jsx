import React from 'react';
import { colors } from '../theme';

export default function SettingsPage() {
  return (
    <div>
      <div
        style={{
          padding: '40px 0',
          textAlign: 'center',
          color: colors.textMuted,
          fontSize: 15,
        }}
      >
        Settings — placeholder. User management and Snowflake connection status will be built here.
      </div>
    </div>
  );
}
