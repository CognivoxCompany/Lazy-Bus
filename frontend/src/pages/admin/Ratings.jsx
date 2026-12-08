import React, { useState } from 'react';
import { Star, Search, Eye, EyeOff, Loader2, MessageSquareText, ThumbsUp } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { ratingsApi } from '../../api/fleet.api';
import { fmtDate, fmtDateTime, personName } from '../../components/admin/BookingParts';

const TAG_LABEL = {
  on_time: 'On time', clean_bus: 'Clean bus', comfortable_seats: 'Comfortable seats', polite_staff: 'Polite staff',
  safe_driving: 'Safe driving', good_ac: 'Good AC', late: 'Late', dirty: 'Dirty', rude_staff: 'Rude staff', rash_driving: 'Rash driving',
};
const BAD_TAGS = ['late', 'dirty', 'rude_staff', 'rash_driving'];

function Stars({ value }) {
  return (
    <span style={{ display: 'inline-flex', gap: 1, alignItems: 'center' }} title={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={14} fill={i <= value ? '#f59e0b' : 'none'} color={i <= value ? '#f59e0b' : '#cbd5e1'} />)}
    </span>
  );
}

export default function RatingsPage() {
  const { notify } = useAdminData();
  const [status, setStatus] = useState('');
  const [stars, setStars] = useState('');
  const list = useServerList(ratingsApi.list, { filters: { status, stars } });
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const s = list.summary || {};

  const toggle = async (r) => {
    const next = r.status === 'published' ? 'hidden' : 'published';
    if (next === 'hidden' && !window.confirm('Ye review customers ko dikhna band ho jayega aur bus ki rating me nahi gina jayega. Hide karein?')) return;
    setBusyId(r._id);
    setError('');
    try {
      await ratingsApi.setStatus(r._id, next);
      notify(next === 'hidden' ? 'Review hidden' : 'Review visible again');
      list.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="breadcrumb-row"><span>Support</span><span>&gt;</span><strong>Ratings &amp; Reviews</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Star size={22} /></div>
          <div>
            <h1 className="page-title">Ratings &amp; Reviews</h1>
            <p className="page-subtitle">Trip pura hone ke baad customers jo rating dete hain. Galat ya abusive review hide karo; hidden review bus ki rating me nahi gina jaata.</p>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Average Rating" value={s.average ? `${s.average} ★` : '—'} tone="amber" icon={Star} />
        <StatCard label="Published Ratings" value={s.published ?? '—'} tone="green" icon={ThumbsUp} />
        <StatCard label="In this list" value={list.pagination?.total ?? '—'} tone="blue" icon={MessageSquareText} />
      </div>

      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="card-title">All Ratings</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div className="filter-input-wrap" style={{ minWidth: 220 }}><Search size={15} color="#64748b" /><input placeholder="Review text or name…" value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
            <select className="form-control" style={{ width: 'auto' }} value={stars} onChange={(e) => setStars(e.target.value)}>
              <option value="">All stars</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
            <select className="form-control" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Published + hidden</option><option value="published">Published</option><option value="hidden">Hidden</option>
            </select>
          </div>
        </div>
        <ErrorBox>{list.error || error}</ErrorBox>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Rating</th><th>Review</th><th>Bus / Route</th><th>Customer</th><th>Trip</th><th>Status</th><th /></tr></thead>
            <tbody>
              {!list.items.length && <EmptyRow colSpan={7} loading={list.loading}>Abhi koi rating nahi. Customer trip ke baad app se rate karenge.</EmptyRow>}
              {list.items.map((r) => (
                <tr key={r._id} style={r.status === 'hidden' ? { opacity: 0.6 } : undefined}>
                  <td><Stars value={r.rating} /></td>
                  <td style={{ maxWidth: 320 }}>
                    {r.comment ? <div style={{ fontSize: 13 }}>{r.comment}</div> : <div style={{ fontSize: 12, color: '#94a3b8' }}>No written review</div>}
                    {!!r.tags?.length && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                        {r.tags.map((t) => <span key={t} className={`status-badge ${BAD_TAGS.includes(t) ? 'badge-danger' : 'badge-success'}`} style={{ fontSize: 10.5 }}>{TAG_LABEL[t] || t}</span>)}
                      </div>
                    )}
                  </td>
                  <td style={{ fontSize: 12.8 }}>
                    <div style={{ fontWeight: 600 }}>{r.bus ? `${r.bus.name} (${r.bus.regNo})` : 'Bus removed'}</div>
                    <div style={{ color: '#64748b' }}>{r.route ? `${r.route.fromCity} → ${r.route.toCity}` : ''}{r.operator?.name ? ` · ${r.operator.name}` : ''}</div>
                  </td>
                  <td style={{ fontSize: 12.8 }}><div style={{ fontWeight: 600 }}>{r.user ? personName(r.user) : r.reviewerName}</div><div style={{ color: '#64748b' }}>{r.user?.email || ''}</div></td>
                  <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {r.booking?.bookingNo || '—'}<div style={{ color: '#64748b' }}>Travelled {fmtDate(r.travelDate)}</div>
                    <div style={{ color: '#94a3b8' }} title={fmtDateTime(r.createdAt)}>Rated {fmtDate(String(r.createdAt).slice(0, 10))}</div>
                  </td>
                  <td><span className={`status-badge ${r.status === 'published' ? 'badge-success' : 'badge-neutral'}`}>{r.status === 'published' ? 'Published' : 'Hidden'}</span></td>
                  <td>
                    <button className="tbl-icon-btn" title={r.status === 'published' ? 'Hide review' : 'Show review'} disabled={busyId === r._id} onClick={() => toggle(r)}>
                      {busyId === r._id ? <Loader2 size={14} className="spin" /> : r.status === 'published' ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>
    </div>
  );
}
