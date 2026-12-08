import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Send, Search, CheckCheck, Trash2, Loader2, Megaphone, Users, Ticket, XCircle, RefreshCw, Tag, Info, LifeBuoy } from 'lucide-react';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { notificationsApi, routesApi } from '../../api/fleet.api';
import { notificationsChanged, timeAgo } from '../../components/admin/Topbar';
import { fmtDateTime, personName } from '../../components/admin/BookingParts';

const ALERT_ICON = {
  booking_new: [Ticket, '#1458e8', '#dbeafe'],
  booking_cancelled: [XCircle, '#dc2626', '#fee2e2'],
  booking_rescheduled: [RefreshCw, '#7c3aed', '#ede9fe'],
  coupon_limit: [Tag, '#d97706', '#ffedd5'],
  support_request: [LifeBuoy, '#0891b2', '#cffafe'],
  system: [Info, '#475569', '#f1f5f9'],
};
const BROADCAST_TYPES = [['announcement', 'Announcement'], ['offer', 'Offer'], ['service_update', 'Service update']];
const typeLabel = (t) => BROADCAST_TYPES.find(([k]) => k === t)?.[1] || t;

function Alerts() {
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const list = useServerList(notificationsApi.list, { filters: { kind: 'alert', unread: unreadOnly ? 'true' : '' } });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const unread = list.summary?.unread ?? 0;

  useEffect(() => {
    const onChange = () => list.reload();
    window.addEventListener('lazybus:notifications-changed', onChange);
    return () => window.removeEventListener('lazybus:notifications-changed', onChange);
  }, [list.reload]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (key, fn) => {
    setBusy(key);
    setError('');
    try { await fn(); notificationsChanged(); } catch (e) { setError(e.message); } finally { setBusy(''); }
  };
  const open = (n) => run(n._id, async () => {
    if (!n.read) await notificationsApi.markRead({ ids: [n._id] });
    if (n.link) navigate(n.link);
  });

  return (
    <div className="card">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div className="card-title">System Alerts {unread ? <span className="status-badge badge-danger" style={{ marginLeft: 6 }}>{unread} new</span> : null}</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="filter-input-wrap" style={{ minWidth: 200 }}><Search size={15} color="#64748b" /><input placeholder="Search alerts..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> Unread only
          </label>
          <button className="btn btn-outline btn-sm" disabled={!unread || busy === 'all'} onClick={() => run('all', () => notificationsApi.markRead({ all: true }))}>
            {busy === 'all' ? <Loader2 size={14} className="spin" /> : <CheckCheck size={14} />} Mark all read
          </button>
        </div>
      </div>
      <ErrorBox>{list.error || error}</ErrorBox>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {!list.items.length && (
          <div style={{ padding: 28, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
            {list.loading ? 'Loading…' : unreadOnly ? 'Sab padh liye gaye hain.' : 'Abhi koi alert nahi. Nayi booking, cancel ya reschedule hone par yahan dikhega.'}
          </div>
        )}
        {list.items.map((n) => {
          const [Icon, fg, bg] = ALERT_ICON[n.type] || ALERT_ICON.system;
          return (
            <div key={n._id} style={{ display: 'flex', gap: 12, padding: '12px 18px', borderTop: '1px solid #f1f5f9', background: n.read ? '#fff' : '#f8fbff', alignItems: 'flex-start' }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: bg, color: fg, display: 'grid', placeItems: 'center', flexShrink: 0 }}><Icon size={17} /></div>
              <div style={{ flex: 1, minWidth: 0, cursor: n.link ? 'pointer' : 'default' }} onClick={() => open(n)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ fontWeight: n.read ? 600 : 800, fontSize: 13.5 }}>{!n.read && <span style={{ display: 'inline-block', width: 7, height: 7, borderRadius: 4, background: '#1458e8', marginRight: 6, verticalAlign: 'middle' }} />}{n.title}</span>
                  <span style={{ fontSize: 11.5, color: '#94a3b8', whiteSpace: 'nowrap' }} title={fmtDateTime(n.createdAt)}>{timeAgo(n.createdAt)}</span>
                </div>
                <div style={{ fontSize: 12.8, color: '#475569', marginTop: 2 }}>{n.message}</div>
              </div>
              <button className="tbl-icon-btn danger" title="Delete" disabled={busy === n._id} onClick={() => run(n._id, () => notificationsApi.remove(n._id).then(() => list.reload()))}>
                {busy === n._id ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />}
              </button>
            </div>
          );
        })}
      </div>
      <Pager pagination={list.pagination} onPage={list.setPage} />
    </div>
  );
}

function BroadcastForm({ onSent }) {
  const { notify } = useAdminData();
  const [form, setForm] = useState({ title: '', message: '', type: 'announcement', audience: 'all', route: '' });
  const [routes, setRoutes] = useState([]);
  const [count, setCount] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => { routesApi.list({ limit: 100 }).then((r) => setRoutes(r.data.items)).catch(() => {}); }, []);
  useEffect(() => {
    setCount(null);
    if (form.audience === 'route' && !form.route) return;
    notificationsApi.audience({ audience: form.audience, ...(form.audience === 'route' && { route: form.route }) })
      .then((r) => setCount(r.data.recipients)).catch(() => {});
  }, [form.audience, form.route]);

  const canSend = !sending && form.title.trim().length >= 3 && form.message.trim().length >= 5 && (form.audience === 'all' || form.route);
  const send = async (e) => {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    setError('');
    try {
      const r = await notificationsApi.broadcast({
        title: form.title.trim(), message: form.message.trim(), type: form.type, audience: form.audience,
        ...(form.audience === 'route' && { route: form.route }),
      });
      notify(r.message || 'Broadcast saved');
      setForm((f) => ({ ...f, title: '', message: '' }));
      onSent();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="card" style={{ alignSelf: 'start' }}>
      <div className="card-header"><div className="card-title">New Broadcast</div></div>
      <form className="card-body" onSubmit={send} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="form-field"><label>Type</label>
          <select className="form-control" value={form.type} onChange={(e) => set('type', e.target.value)}>{BROADCAST_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <div className="form-field"><label>Send to</label>
          <select className="form-control" value={form.audience} onChange={(e) => set('audience', e.target.value)}>
            <option value="all">All customers</option><option value="route">Travellers on one route (upcoming trips)</option>
          </select>
        </div>
        {form.audience === 'route' && (
          <div className="form-field"><label>Route</label>
            <select className="form-control" value={form.route} onChange={(e) => set('route', e.target.value)}>
              <option value="">Select route</option>{routes.map((r) => <option key={r._id} value={r._id}>{r.fromCity} → {r.toCity} ({r.code})</option>)}
            </select>
          </div>
        )}
        <div className="form-field"><label>Title</label><input className="form-control" maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Winter Holiday Sale Live!" /></div>
        <div className="form-field"><label>Message</label>
          <textarea className="form-control" rows={4} maxLength={1000} value={form.message} onChange={(e) => set('message', e.target.value)} placeholder="Use code BUSFEST for 25% OFF..." />
          <span style={{ fontSize: 11, color: '#94a3b8', textAlign: 'right' }}>{form.message.length}/1000</span>
        </div>
        <div style={{ fontSize: 12.5, color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Users size={14} /> {count === null ? '…' : `${count} customer${count === 1 ? '' : 's'}`} tak pahunchega
        </div>
        {error && <ErrorBox>{error}</ErrorBox>}
        <button type="submit" className="btn btn-primary" disabled={!canSend}>
          {sending ? <Loader2 size={15} className="spin" /> : <Send size={15} />}<span>Send Broadcast</span>
        </button>
        <div style={{ fontSize: 11.5, color: '#64748b' }}>
          Abhi broadcast save hota hai aur customer app me dikhega. Push / SMS bhejna customer app aur messaging provider judne par shuru hoga.
        </div>
      </form>
    </div>
  );
}

function Broadcasts() {
  const list = useServerList(notificationsApi.list, { filters: { kind: 'broadcast' } });
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const remove = async (n) => {
    if (!window.confirm(`"${n.title}" delete karein? Customers ko ye dikhna band ho jayega.`)) return;
    setBusyId(n._id);
    setError('');
    try { await notificationsApi.remove(n._id); list.reload(); } catch (e) { setError(e.message); } finally { setBusyId(null); }
  };
  return (
    <div className="split-grid-main">
      <div className="card">
        <div className="card-header">
          <div className="card-title">Sent Broadcasts</div>
          <div className="filter-input-wrap" style={{ minWidth: 200 }}><Search size={15} color="#64748b" /><input placeholder="Search..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        </div>
        <ErrorBox>{list.error || error}</ErrorBox>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Broadcast</th><th>Type</th><th>Audience</th><th>Reach</th><th>Sent</th><th /></tr></thead>
            <tbody>
              {!list.items.length && <EmptyRow colSpan={6} loading={list.loading}>Abhi tak koi broadcast nahi bheja.</EmptyRow>}
              {list.items.map((n) => (
                <tr key={n._id}>
                  <td style={{ maxWidth: 320 }}><div style={{ fontWeight: 700 }}>{n.title}</div><div style={{ fontSize: 12, color: '#64748b' }}>{n.message}</div></td>
                  <td><span className="status-badge badge-info">{typeLabel(n.type)}</span></td>
                  <td style={{ fontSize: 12.5 }}>{n.audience?.type === 'route' ? (n.audience.route ? `${n.audience.route.fromCity} → ${n.audience.route.toCity}` : 'Route (deleted)') : 'All customers'}</td>
                  <td>{n.recipients}</td>
                  <td style={{ fontSize: 12 }}>{fmtDateTime(n.createdAt)}<div style={{ color: '#64748b' }}>{personName(n.createdBy)}</div></td>
                  <td><button className="tbl-icon-btn danger" title="Delete" disabled={busyId === n._id} onClick={() => remove(n)}>{busyId === n._id ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>
      <BroadcastForm onSent={list.reload} />
    </div>
  );
}

export default function NotificationsPage() {
  const [tab, setTab] = useState('alerts');
  return (
    <div>
      <div className="breadcrumb-row"><span>Notifications</span><span>&gt;</span><strong>{tab === 'alerts' ? 'System Alerts' : 'Broadcasts'}</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Bell size={22} /></div>
          <div>
            <h1 className="page-title">Notifications Center</h1>
            <p className="page-subtitle">Booking, cancel aur reschedule ke alerts (har admin ke apne read/unread), aur customers ke liye announcements.</p>
          </div>
        </div>
      </div>
      <div className="pill-tabs">
        <button className={`pill-tab ${tab === 'alerts' ? 'active' : ''}`} onClick={() => setTab('alerts')}><Bell size={14} style={{ verticalAlign: -2, marginRight: 5 }} />System Alerts</button>
        <button className={`pill-tab ${tab === 'broadcasts' ? 'active' : ''}`} onClick={() => setTab('broadcasts')}><Megaphone size={14} style={{ verticalAlign: -2, marginRight: 5 }} />Broadcasts</button>
      </div>
      {tab === 'alerts' ? <Alerts /> : <Broadcasts />}
    </div>
  );
}
