import React from 'react';

export function AreaTrendChart({ labels, seriesA, seriesB, labelA = 'Bookings', labelB = 'Revenue (₹k)' }) {
  const width = 660;
  const height = 220;
  const padX = 38;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const maxA = Math.max(...seriesA, 1);
  const maxB = Math.max(...(seriesB || [1]), 1);
  const sharedMax = Math.max(maxA, maxB) * 1.12;

  const toPoints = (arr, maxVal) =>
    arr.map((val, i) => {
      const x = padX + (i / Math.max(arr.length - 1, 1)) * innerW;
      const y = padY + innerH - (val / maxVal) * innerH;
      return [x, y];
    });

  const ptsA = toPoints(seriesA, sharedMax);
  const lineA = ptsA.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const areaA = `${lineA} L ${ptsA[ptsA.length - 1][0].toFixed(1)} ${height - padY} L ${ptsA[0][0].toFixed(1)} ${height - padY} Z`;

  const ptsB = seriesB ? toPoints(seriesB, sharedMax) : [];
  const lineB = ptsB.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

  return (
    <div style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height + 26}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="blueAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1458e8" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#1458e8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const y = padY + innerH * t;
          const tickVal = Math.round(sharedMax * (1 - t));
          return (
            <g key={idx}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#e5ecf6"
                strokeDasharray="4 4"
              />
              <text x={padX - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="600">
                {tickVal}
              </text>
            </g>
          );
        })}

        <path d={areaA} fill="url(#blueAreaGrad)" />
        <path d={lineA} fill="none" stroke="#1458e8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {seriesB && (
          <path
            d={lineB}
            fill="none"
            stroke="#16a34a"
            strokeWidth="2.4"
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
        )}

        {ptsA.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#ffffff" stroke="#1458e8" strokeWidth="2.5" />
        ))}

        {labels.map((lbl, i) => {
          const x = padX + (i / Math.max(labels.length - 1, 1)) * innerW;
          return (
            <text
              key={lbl}
              x={x}
              y={height + 16}
              textAnchor="middle"
              fontSize="11"
              fill="#64748b"
              fontWeight="600"
            >
              {lbl}
            </text>
          );
        })}
      </svg>

      <div style={{ display: 'flex', gap: 18, justifyContent: 'center', marginTop: 4, fontSize: 12.5, fontWeight: 600 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#1d4ed8' }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: '#1458e8' }} />
          {labelA}
        </span>
        {seriesB && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#15803d' }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: '#16a34a' }} />
            {labelB}
          </span>
        )}
      </div>
    </div>
  );
}

export function DonutChart({ segments, centerValue, centerLabel }) {
  const size = 166;
  const stroke = 24;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  let offset = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
          {segments.map((seg, i) => {
            const dash = (seg.value / total) * circumference;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={-currentOffset}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{centerValue}</div>
          <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>{centerLabel}</div>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 145, display: 'flex', flexDirection: 'column', gap: 9 }}>
        {segments.map((seg) => (
          <div key={seg.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: '#334155', fontWeight: 500 }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', background: seg.color }} />
              {seg.label}
            </span>
            <strong style={{ color: '#0f172a' }}>{seg.display || `${seg.value}%`}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
