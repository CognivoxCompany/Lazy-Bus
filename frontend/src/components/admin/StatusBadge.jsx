import React from 'react';
import { STATUS_BADGE_MAP } from '../../utils/constants';

export function StatusBadge({ status }) {
  const cls = STATUS_BADGE_MAP[status] || 'badge-neutral';
  return (
    <span className={`status-badge ${cls}`}>
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: 'currentColor',
        }}
      />
      {status}
    </span>
  );
}
