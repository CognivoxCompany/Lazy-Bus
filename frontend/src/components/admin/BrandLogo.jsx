import React from 'react';

export function BrandLogo({ compact = false, darkBg = true }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: compact ? 38 : 40,
          height: compact ? 38 : 40,
          borderRadius: 12,
          overflow: 'hidden',
          border: '2px solid rgba(255,255,255,0.28)',
          background: '#0f2d7a',
          flexShrink: 0,
          boxShadow: '0 4px 12px rgba(0,0,0,0.22)',
        }}
      >
        <img
          src="/logo-small.jpg"
          alt="LazyBus"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
      {!compact && (
        <div style={{ textAlign: 'left', lineHeight: 1.05 }}>
          <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.03em' }}>
            <span style={{ color: darkBg ? '#ffffff' : '#0f172a' }}>Lazy</span>
            <span style={{ color: '#fbbf24' }}>Bus</span>
          </div>
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 600,
              color: darkBg ? '#93c5fd' : '#64748b',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Admin Panel
          </div>
        </div>
      )}
    </div>
  );
}
