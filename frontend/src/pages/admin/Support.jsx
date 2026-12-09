import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LifeBuoy, Search, Inbox, Clock, CheckCircle2, Archive, MessageSquare, MessagesSquare, Loader2, Send, Star } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { supportApi } from '../../api/fleet.api';
import { fmtDateTime } from '../../components/admin/BookingParts';
import { notificationsChanged, timeAgo } from '../../components/admin/Topbar';

const CATEGORIES = [
  ['booking', 'Booking'], ['payment', 'Payment'], ['refund', 'Refund'], ['cancellation', 'Cancellation'],
  ['bus_service', 'Bus service'], ['account', 'Account / Login'], ['app', 'App problem'], ['other', 'Other'],
];
const STATUSES = [['open', 'Open', 'badge-warning'], ['in_progress', 'In progress', 'badge-info'], ['resolved', 'Resolved', 'badge-success'], ['closed', 'Closed', 'badge-neutral']];
const catLabel = (c) => CATEGORIES.find(([k]) => k === c)?.[1] || c;
const statusOf = (s) => STATUSES.find(([k]) => k === s) || [s, s, 'badge-neutral'];

function StatusPill({ status }) {
  const [, label, cls] = statusOf(status);
  return <span className={`status-badge ${cls}`}>{label}</span>;
}

function Stars({ value }) {
  if (!value) return <span style={{ color: '#94a3b8' }}>—</span>;
  return (
    <span style={{ display: 'inline-flex', gap: 1 }} title={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={13} fill={i <= value ? '#f59e0b' : 'none'} color={i <= value ? '#f59e0b' : '#cbd5e1'} />)}
    </span>
  );
}

/** One request: the customer's message, the conversation, a reply box and the status. */
function RequestModal({ id, onClose, onChanged }) {
  const { notify } = useAdminData();
  const [item, setItem] = useState(null);
  const [reply, setReply] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const busyRef = useRef('');
  busyRef.current = busy;
  const thread = useRef(null);
  useEffect(() => {
    let alive = true;
    const load = (first) => supportApi.get(id)
      .then((r) => { if (alive && (first || !busyRef.current)) setItem(r.data.item); })
      .catch((e) => { if (alive && first) setError(e.message); });
    load(true);
    // New customer messages show up without reopening (Live Chat waits on this).
    const t = setInterval(() => load(false), 5000);
    return () => { alive = false; clearInterval(t); };
  }, [id]);

  const msgCount = item ? item.replies.length : 0;
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [msgCount]);

  const act = async (key, fn, msg) => {
    setBusy(key);
    setError('');
    try {
      const r = await fn();
      setItem(r.data.item);
      notify(msg);
      onChanged();
      notificationsChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };
  const send = (e) => {
    e.preventDefault();
    if (reply.trim().length < 2) return;
    act('reply', () => supportApi.reply(id, { message: reply.trim(), ...(nextStatus && { status: nextStatus }) }), 'Reply sent. Customer ko app me notification milega.')
      .then(() => { setReply(''); setNextStatus(''); });
  };

  const closed = item?.status === 'closed';
  return (
    <Modal open onClose={() => !busy && onClose()} maxWidth={720}
      title={item ? `${item.liveChat ? '💬 ' : ''}${item.ticketNo} · ${item.subject}` : 'Support request'}
      subtitle={item ? `${catLabel(item.category)} · raised ${fmtDateTime(item.createdAt)}` : ''}>
      <ErrorBox>{error}</ErrorBox>
      {!item ? (
        <div style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>{error ? '' : 'Loading…'}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12.8, color: '#475569', background: '#f8fafc', borderRadius: 10, padding: '10px 14px' }}>
            <div><div style={{ color: '#94a3b8', fontSize: 11.5 }}>Customer</div><strong>{item.customer?.name || '—'}</strong></div>
            <div><div style={{ color: '#94a3b8', fontSize: 11.5 }}>Contact</div>{[item.customer?.email, item.customer?.phone].filter(Boolean).join(' · ') || '—'}</div>
            <div><div style={{ color: '#94a3b8', fontSize: 11.5 }}>Booking</div>{item.booking?.bookingNo ? `${item.booking.bookingNo} · PNR ${item.booking.pnr}` : '—'}</div>
            <div><div style={{ color: '#94a3b8', fontSize: 11.5 }}>Status</div><StatusPill status={item.status} /></div>
          </div>

          <div ref={thread} style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 340, overflowY: 'auto', paddingRight: 4 }}>
            <Bubble mine={false} who={item.customer?.name || 'Customer'} at={item.createdAt} text={item.message} />
            {item.replies.map((r, i) => (
              <Bubble key={i} mine={r.fromSupport} who={r.fromSupport ? (r.by?.name || 'Support') : (item.customer?.name || 'Customer')} at={r.at} text={r.message} />
            ))}
          </div>

          {closed ? (
            <div style={{ fontSize: 12.8, color: '#64748b' }}>Ye request band hai. Customer ko nayi request raise karni hogi.</div>
          ) : (
            <form onSubmit={send} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <textarea className="form-control" rows={3} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && item.liveChat) { e.preventDefault(); send(e); } }}
                placeholder={item.liveChat ? 'Live chat: likho aur Enter dabao (nayi line: Shift+Enter)…' : 'Customer ko jawab likho…'} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <select className="form-control" style={{ width: 'auto' }} value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                  <option value="">Status: {item.status === 'open' ? 'In progress (auto)' : 'same rahe'}</option>
                  <option value="in_progress">Mark In progress</option>
                  <option value="resolved">Mark Resolved</option>
                  <option value="closed">Mark Closed</option>
                </select>
                <button type="submit" className="btn btn-primary" disabled={!!busy || reply.trim().length < 2}>
                  {busy === 'reply' ? <Loader2 size={15} className="spin" /> : <Send size={15} />}<span>Send Reply</span>
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
            <span style={{ fontSize: 12.5, color: '#64748b', alignSelf: 'center' }}>Bina reply ke status badlo:</span>
            {STATUSES.filter(([k]) => k !== item.status).map(([k, l]) => (
              <button key={k} className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => act(k, () => supportApi.setStatus(id, k), `Status: ${l}`)}>
                {busy === k ? <Loader2 size={13} className="spin" /> : null}{l}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Bubble({ mine, who, at, text }) {
  return (
    <div style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
      <div style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 3, textAlign: mine ? 'right' : 'left' }}>
        {who} · <span title={fmtDateTime(at)}>{timeAgo(at)}</span>
      </div>
      <div style={{ background: mine ? '#1458e8' : '#f1f5f9', color: mine ? '#fff' : '#0f172a', borderRadius: 12, padding: '9px 13px', fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {text}
      </div>
    </div>
  );
}

function Requests() {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [channel, setChannel] = useState('');
  const list = useServerList(supportApi.list, { filters: { kind: 'request', status, category, channel } });
  // Keep the inbox fresh so new live chats and customer replies show up.
  const reloadRef = useRef(list.reload);
  reloadRef.current = list.reload;
  useEffect(() => {
    const t = setInterval(() => reloadRef.current(), 15000);
    return () => clearInterval(t);
  }, []);
  const openId = params.get('id');
  const s = list.summary || {};
  const open = (id) => setParams((p) => { p.set('id', id); return p; });
  const close = () => setParams((p) => { p.delete('id'); return p; });

  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Open" value={s.open ?? '—'} sub="jawab baaki" tone="amber" icon={Inbox} trendPositive={false} />
        <StatCard label="In Progress" value={s.in_progress ?? '—'} tone="blue" icon={Clock} />
        <StatCard label="Resolved" value={s.resolved ?? '—'} tone="green" icon={CheckCircle2} />
        <StatCard label="Closed" value={s.closed ?? '—'} tone="purple" icon={Archive} />
        <StatCard label="Live Chats" value={s.liveChats ?? '—'} sub="chal rahi hain" tone="blue" icon={MessagesSquare} />
      </div>
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="card-title">Support Requests</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <div className="filter-input-wrap" style={{ minWidth: 220 }}><Search size={15} color="#64748b" /><input placeholder="Ticket no, subject, message…" value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
            <select className="form-control" style={{ width: 'auto' }} value={channel} onChange={(e) => setChannel(e.target.value)}>
              <option value="">Chats + Requests</option>
              <option value="chat">💬 Live chats{s.liveChats ? ` (${s.liveChats} chalu)` : ''}</option>
              <option value="request">Requests only</option>
            </select>
            <select className="form-control" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All status</option>{STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <select className="form-control" style={{ width: 'auto' }} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
        </div>
        <ErrorBox>{list.error}</ErrorBox>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Ticket</th><th>Customer</th><th>Category</th><th>Subject</th><th>Replies</th><th>Status</th><th>Raised</th></tr></thead>
            <tbody>
              {!list.items.length && <EmptyRow colSpan={7} loading={list.loading}>Koi support request nahi. Customer app me "Raise Request" ya "Live Chat" se yahan aayegi.</EmptyRow>}
              {list.items.map((f) => (
                <tr key={f._id} onClick={() => open(f._id)} style={{ cursor: 'pointer' }}>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {f.ticketNo}
                    {f.liveChat && <div><span className="status-badge badge-info" style={{ marginTop: 4 }}>💬 Live chat</span></div>}
                  </td>
                  <td style={{ fontSize: 12.8 }}><div style={{ fontWeight: 600 }}>{f.customer?.name || '—'}</div><div style={{ color: '#64748b' }}>{f.customer?.email || f.customer?.phone || ''}</div></td>
                  <td><span className="status-badge badge-info">{catLabel(f.category)}</span></td>
                  <td style={{ maxWidth: 300 }}><div style={{ fontWeight: 600 }}>{f.subject}</div><div style={{ fontSize: 12, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.message}</div></td>
                  <td style={{ fontSize: 12.5 }}><MessageSquare size={13} style={{ verticalAlign: -2 }} /> {f.replies.length}</td>
                  <td><StatusPill status={f.status} /></td>
                  <td style={{ fontSize: 12, whiteSpace: 'nowrap' }} title={fmtDateTime(f.createdAt)}>{timeAgo(f.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>
      {openId && <RequestModal id={openId} onClose={close} onChanged={list.reload} />}
    </>
  );
}

function FeedbackList() {
  const list = useServerList(supportApi.list, { filters: { kind: 'feedback' } });
  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">App Feedback</div>
        <div className="filter-input-wrap" style={{ minWidth: 220 }}><Search size={15} color="#64748b" /><input placeholder="Search feedback…" value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
      </div>
      <ErrorBox>{list.error}</ErrorBox>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Customer</th><th>App rating</th><th>Feedback</th><th>Received</th></tr></thead>
          <tbody>
            {!list.items.length && <EmptyRow colSpan={4} loading={list.loading}>Abhi koi feedback nahi aaya.</EmptyRow>}
            {list.items.map((f) => (
              <tr key={f._id}>
                <td style={{ fontSize: 12.8 }}><div style={{ fontWeight: 600 }}>{f.customer?.name || '—'}</div><div style={{ color: '#64748b' }}>{f.customer?.email || f.customer?.phone || ''}</div></td>
                <td><Stars value={f.appRating} /></td>
                <td style={{ maxWidth: 480, fontSize: 13, whiteSpace: 'pre-wrap' }}>{f.message}</td>
                <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{fmtDateTime(f.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager pagination={list.pagination} onPage={list.setPage} />
    </div>
  );
}

export default function SupportPage() {
  const [tab, setTab] = useState('requests');
  return (
    <div>
      <div className="breadcrumb-row"><span>Support</span><span>&gt;</span><strong>{tab === 'requests' ? 'Requests' : 'Feedback'}</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><LifeBuoy size={22} /></div>
          <div>
            <h1 className="page-title">Customer Support</h1>
            <p className="page-subtitle">App se aayi support requests aur live chats ka jawab do aur status badlo. Har reply par customer ko notification jaata hai; chat khuli ho to customer ko turant dikhta hai.</p>
          </div>
        </div>
      </div>
      <div className="pill-tabs">
        <button className={`pill-tab ${tab === 'requests' ? 'active' : ''}`} onClick={() => setTab('requests')}><Inbox size={14} style={{ verticalAlign: -2, marginRight: 5 }} />Requests</button>
        <button className={`pill-tab ${tab === 'feedback' ? 'active' : ''}`} onClick={() => setTab('feedback')}><MessageSquare size={14} style={{ verticalAlign: -2, marginRight: 5 }} />Feedback</button>
      </div>
      {tab === 'requests' ? <Requests /> : <FeedbackList />}
    </div>
  );
}
