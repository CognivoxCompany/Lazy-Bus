import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, Search, Eye, IndianRupee, RotateCcw, TrendingUp } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useServerList } from '../../hooks/useServerList';
import { paymentsApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';
import { PAYMENT_METHODS, methodLabel, fmtDate, fmtDateTime, personName } from '../../components/admin/BookingParts';

/** Money ledger: every payment collected and every refund given. Wallet comes later with Razorpay + customer app. */
export default function PaymentsPage() {
  const navigate = useNavigate();
  const [kind, setKind] = useState('');
  const [method, setMethod] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const list = useServerList(paymentsApi.list, { filters: { kind, method, from, to } });
  const s = list.summary;
  const pay = s?.payments || {};
  const ref = s?.refunds || {};
  const ranged = from || to;

  return (
    <div>
      <div className="breadcrumb-row"><span>Payments &amp; Wallet</span><span>&gt;</span><strong>Transactions</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Wallet size={22} /></div>
          <div>
            <h1 className="page-title">Payments &amp; Transactions</h1>
            <p className="page-subtitle">Har payment jo liya gaya aur har refund jo diya gaya. Online payment (Razorpay) aur wallet baad me judenge.</p>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label={ranged ? 'Collected (range)' : 'Total Collected'} value={formatINR(pay.amount)} sub={`${pay.count ?? 0} payments`} tone="blue" icon={IndianRupee} />
        <StatCard label={ranged ? 'Refunded (range)' : 'Total Refunded'} value={formatINR(ref.amount)} sub={`${ref.count ?? 0} refunds`} trendPositive={false} tone="amber" icon={RotateCcw} />
        <StatCard label="Net Received" value={formatINR(Math.round(((pay.amount || 0) - (ref.amount || 0)) * 100) / 100)} tone="green" icon={TrendingUp} />
        <StatCard label="Collected (30 days)" value={formatINR(pay.last30d)} sub={ref.last30d ? `${formatINR(ref.last30d)} refunded` : undefined} tone="purple" icon={Wallet} />
      </div>

      {s?.byMethod?.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {s.byMethod.map((m) => (
              <div key={m.method} style={{ padding: '8px 14px', borderRadius: 10, background: '#f1f5f9', fontSize: 13 }}>
                <span style={{ color: '#64748b' }}>{methodLabel(m.method)}</span>{' '}
                <strong>{formatINR(m.net)}</strong>{' '}
                <span style={{ color: '#94a3b8', fontSize: 11.5 }}>({m.count})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pill-tabs">
        {[['', 'All'], ['payment', 'Payments'], ['refund', 'Refunds']].map(([k, l]) => (
          <button key={k} className={`pill-tab ${kind === k ? 'active' : ''}`} onClick={() => setKind(k)}>{l}</button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search booking no, PNR, customer, phone or reference..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
        <input type="date" className="filter-select" title="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className="filter-select" title="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        <select className="filter-select" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="">All Methods</option>
          {PAYMENT_METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>

      <ErrorBox>{list.error}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Date</th><th>Type</th><th>Booking</th><th>Customer</th><th>Trip</th><th>Method</th><th>Reference</th><th>Amount</th><th>By</th><th /></tr>
            </thead>
            <tbody>
              {list.items.length === 0 && (
                <EmptyRow colSpan={10} loading={list.loading}>
                  {list.search || kind || method || ranged ? 'Koi transaction nahi mila.' : 'Abhi koi transaction nahi hai. Booking banne par payment yahan dikhega.'}
                </EmptyRow>
              )}
              {list.items.map((p) => {
                const b = p.booking || {};
                const refund = p.kind === 'refund';
                return (
                  <tr key={p._id}>
                    <td style={{ fontSize: 12.5 }}>{fmtDateTime(p.createdAt)}</td>
                    <td>
                      <span className={`status-badge ${refund ? 'badge-purple' : 'badge-success'}`}>{refund ? 'Refund' : 'Payment'}</span>
                      {p.status === 'failed' && <div style={{ fontSize: 11, color: '#e11d48' }}>failed</div>}
                    </td>
                    <td><div style={{ fontWeight: 700 }}>{b.bookingNo || '—'}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>PNR {b.pnr}</div></td>
                    <td><div style={{ fontWeight: 600 }}>{b.contact?.name}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{b.contact?.phone}</div></td>
                    <td style={{ fontSize: 12.5 }}>{b.trip ? `${b.trip.fromCity} → ${b.trip.toCity}` : '—'}<div style={{ color: '#64748b' }}>{fmtDate(b.travelDate)}</div></td>
                    <td>{methodLabel(p.method)}</td>
                    <td style={{ fontSize: 12 }}>{p.reference || '—'}</td>
                    <td style={{ fontWeight: 700, color: refund ? '#7c3aed' : '#0f172a' }}>{refund ? '−' : ''}{formatINR(p.amount)}</td>
                    <td style={{ fontSize: 12 }}>{personName(p.createdBy)}</td>
                    <td>{b._id && <button className="tbl-icon-btn" title="View booking" onClick={() => navigate(`/admin/bookings?id=${b._id}`)}><Eye size={14} /></button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>
    </div>
  );
}
