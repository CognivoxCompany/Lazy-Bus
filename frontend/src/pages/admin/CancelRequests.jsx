import React, { useState } from 'react';
import { Inbox, Search, CheckCircle2, XCircle, Loader2, Clock, IndianRupee, Ban } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { bookingsApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';

/*
 * Admin → Bookings → Cancel Requests.
 * A customer asks to cancel from the app; the ticket stays confirmed until an admin decides here.
 * Approve = booking cancelled, seats freed, money refunded (online payments go back through Razorpay).
 * Reject = ticket stays; the customer sees the reason.
 */

const STATUS = {
  pending: ['badge-warning', 'Pending'],
  approved: ['badge-success', 'Approved'],
  rejected: ['badge-danger', 'Rejected'],
  withdrawn: ['badge-neutral', 'Withdrawn'],
};
const TABS = [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['withdrawn', 'Withdrawn'], ['all', 'All']];
const when = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const online = (r) => r.channel === 'online' && r.paymentMethod !== 'cash';

export default function CancelRequests() {
  const { notify } = useAdminData();
  const [status, setStatus] = useState('pending');
  const list = useServerList(bookingsApi.cancelRequests, { filters: { status } });
  const counts = list.counts || {};
  const [acting, setActing] = useState(null); // { row, kind: 'approve' | 'reject' }
  const [refund, setRefund] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = (row, kind) => {
    setActing({ row, kind });
    setRefund(String(row.request?.refundEstimate ?? 0));
    setNote('');
    setError('');
  };

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const { row, kind } = acting;
      if (kind === 'approve') {
        const body = { note: note.trim() };
        if (refund !== '' && Number(refund) !== Number(row.request?.refundEstimate)) body.refundAmount = Number(refund);
        const r = await bookingsApi.approveCancel(row._id, body);
        notify(r.message || `Booking ${row.bookingNo} cancelled`);
      } else {
        const r = await bookingsApi.rejectCancel(row._id, { note: note.trim() });
        notify(r.message || 'Request rejected');
      }
      setActing(null);
      list.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const refundBad = acting?.kind === 'approve' && (refund === '' || Number(refund) < 0 || Number(refund) > Number(acting.row.total));

  return (
    <div>
      <div className="breadcrumb-row"><span>Bookings</span><span>&gt;</span><strong>Cancel Requests</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Inbox size={22} /></div>
          <div>
            <h1 className="page-title">Cancel Requests</h1>
            <p className="page-subtitle">Customer app se cancel ki request yahan aati hai. Approve karne par ticket cancel hoga aur paisa wapas jayega (online payment Razorpay se original method par). Reject karne par ticket chalta rahega.</p>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Waiting for you" value={counts.pending ?? '—'} sub="approve ya reject karo" icon={Clock} tone="amber" />
        <StatCard label="Approved" value={counts.approved ?? '—'} sub="cancel + refund ho gaye" icon={CheckCircle2} tone="green" />
        <StatCard label="Rejected" value={counts.rejected ?? '—'} sub="ticket chalta raha" icon={Ban} tone="red" />
        <StatCard label="Withdrawn" value={counts.withdrawn ?? '—'} sub="customer ne wapas li" icon={XCircle} tone="blue" />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap"><Search size={16} color="#64748b" /><input placeholder="Search booking no, PNR, name or phone..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} /></div>
        <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          {TABS.map(([v, l]) => <option key={v} value={v}>{l}{counts[v] !== undefined ? ` (${counts[v]})` : ''}</option>)}
        </select>
      </div>

      <ErrorBox>{list.error}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Asked</th><th>Booking</th><th>Customer</th><th>Trip</th><th>Paid</th><th>Refund</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {list.items.length === 0 && <EmptyRow colSpan={9} loading={list.loading}>{status === 'pending' && !list.search ? 'Koi request pending nahi hai.' : 'Koi request nahi mili.'}</EmptyRow>}
              {list.items.map((r) => {
                const q = r.request || {};
                return (
                  <tr key={r._id}>
                    <td style={{ fontSize: 12 }}>{when(q.at)}</td>
                    <td><strong style={{ color: '#1458e8' }}>{r.bookingNo}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>PNR {r.pnr} • Seat {r.seats?.join(', ')}</div>{r.request?.seats?.length > 0 && <div style={{ fontSize: 11.5, color: '#b45309', fontWeight: 700 }}>Sirf seat {r.request.seats.join(', ')} cancel</div>}</td>
                    <td><div style={{ fontWeight: 700 }}>{r.contact?.name}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{r.contact?.phone}</div></td>
                    <td style={{ fontSize: 12 }}>
                      <div>{r.fromCity} → {r.toCity}</div>
                      <div style={{ color: '#64748b' }}>{r.travelDate} • {r.departureTime}</div>
                      {r.departed && q.status === 'pending' && <span className="status-badge badge-danger">Departed</span>}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      <div style={{ fontWeight: 700 }}>{formatINR(r.total || 0)}</div>
                      <div style={{ color: '#64748b', textTransform: 'uppercase' }}>{online(r) ? `${r.paymentMethod} • online` : r.paymentMethod}</div>
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {q.status === 'approved'
                        ? <><div style={{ fontWeight: 700, color: '#16a34a' }}>{formatINR(r.refundAmount || 0)}</div>{r.refundReference && <div style={{ color: '#64748b' }}>{r.refundReference}</div>}</>
                        : <><div style={{ fontWeight: 700 }}>{formatINR(q.refundEstimate || 0)}</div><div style={{ color: '#64748b' }}>as per policy</div></>}
                    </td>
                    <td style={{ fontSize: 12, maxWidth: 200 }}>{q.reason}</td>
                    <td>
                      <span className={`status-badge ${STATUS[q.status]?.[0]}`}>{STATUS[q.status]?.[1]}</span>
                      {q.decidedBy?.name && <div style={{ fontSize: 11, color: '#64748b' }}>by {q.decidedBy.name} • {when(q.decidedAt)}</div>}
                      {q.note && <div style={{ fontSize: 11, color: '#64748b', maxWidth: 180 }}>"{q.note}"</div>}
                    </td>
                    <td>
                      {q.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-primary" style={{ padding: '6px 10px', fontSize: 12 }} disabled={r.departed} title={r.departed ? 'Trip already departed' : 'Cancel booking and refund'} onClick={() => open(r, 'approve')}><CheckCircle2 size={14} /> Approve</button>
                          <button className="btn btn-outline" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => open(r, 'reject')}><XCircle size={14} /> Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>

      {acting && (
        <Modal open onClose={() => !busy && setActing(null)}
          title={acting.kind === 'approve' ? `Approve cancellation • ${acting.row.bookingNo}` : `Reject request • ${acting.row.bookingNo}`}
          subtitle={acting.kind === 'approve'
            ? `${acting.row.contact?.name} ka ticket cancel hoga aur seat free ho jayegi. ${online(acting.row) ? 'Refund Razorpay se customer ke original payment method par jayega (5–7 working days).' : 'Ye cash/counter booking hai: refund aapko khud dena hoga, system sirf record rakhega.'}`
            : `${acting.row.contact?.name} ka ticket confirmed rahega. Customer ko app me ye reason dikhega.`}
          maxWidth={500}
          footer={<>
            <button className="btn btn-outline" disabled={busy} onClick={() => setActing(null)}>Back</button>
            <button className={`btn ${acting.kind === 'approve' ? 'btn-primary' : 'btn-danger-outline'}`} disabled={busy || refundBad || (acting.kind === 'reject' && note.trim().length < 3)} onClick={submit}>
              {busy && <Loader2 size={15} className="spin" />} {acting.kind === 'approve' ? `Approve & refund ${formatINR(Number(refund) || 0)}` : 'Reject request'}
            </button>
          </>}>
          {acting.kind === 'approve' && (
            <div className="form-field">
              <label><IndianRupee size={13} /> Refund amount</label>
              <input type="number" min={0} max={acting.row.total} className="form-control" value={refund} onChange={(e) => setRefund(e.target.value)} />
              <span style={{ fontSize: 11.5, color: '#64748b' }}>Policy ke hisaab se {formatINR(acting.row.request?.refundEstimate || 0)} (convenience fee chhod kar). Paid: {formatINR(acting.row.total || 0)}. Chahein to badal sakte ho.</span>
            </div>
          )}
          <div className="form-field" style={{ marginTop: 12 }}>
            <label>{acting.kind === 'approve' ? 'Note for the customer (optional)' : 'Reason for the customer *'}</label>
            <input className="form-control" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder={acting.kind === 'approve' ? 'e.g. Refund started' : 'e.g. Trip is within 4 hours, cannot cancel now'} />
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>Customer ka reason: "{acting.row.request?.reason}"</div>
          {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
        </Modal>
      )}
    </div>
  );
}
