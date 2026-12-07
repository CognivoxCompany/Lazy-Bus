import React from 'react';

const ICON_BG = {
  blue: { bg: '#dbeafe', fg: '#1d4ed8' },
  green: { bg: '#dcfce7', fg: '#15803d' },
  amber: { bg: '#ffedd5', fg: '#d97706' },
  red: { bg: '#fee2e2', fg: '#dc2626' },
  purple: { bg: '#ede9fe', fg: '#7c3aed' },
  cyan: { bg: '#cffafe', fg: '#0891b2' },
};

export function StatCard({ label, value, sub, tone = 'blue', icon: Icon, trendPositive = true }) {
  const palette = ICON_BG[tone] || ICON_BG.blue;
  return (
    <div className={`kpi-card ${tone}`}>
      <div style={{ minWidth: 0 }}>
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        {sub && (
          <div
            className="kpi-sub"
            style={{ color: trendPositive ? '#16a34a' : '#dc2626' }}
          >
            {sub}
          </div>
        )}
      </div>
      {Icon && (
        <div className="kpi-icon-box" style={{ background: palette.bg, color: palette.fg }}>
          <Icon size={21} />
        </div>
      )}
    </div>
  );
}
