import React, { useEffect, useState } from 'react';
import { BarChart3, Download, Ticket, IndianRupee, Users, TrendingUp, XCircle, RotateCcw, Wallet, Percent, Bus, Loader2 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { AreaTrendChart, DonutChart } from '../../components/admin/Charts';
import { ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { reportsApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';
import { todayIST, methodLabel } from '../../components/admin/BookingParts';

const TABS = ['Overview', 'Booking Reports', 'Revenue Reports', 'Operator Reports', 'Route Reports'];
const PRESETS = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']];
const CHANNEL = { online: ['Online', '#1458e8'], counter: ['Counter', '#16a34a'], agent: ['Agent', '#f59e0b'] };
const METHOD_COLORS = ['#1458e8', '#16a34a', '#f59e0b', '#7c3aed', '#ec4899'];

const minusDays = (d, n) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() - n);
  return x.toISOString().slice(0, 10);
};
const periodLabel = (p, bucket) => (bucket === 'month'
  ? new Date(`${p}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' })
  : new Date(`${p}T00:00:00Z`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' }));
const fmtDay = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "+12.5% vs previous" style line; null = no baseline. `good` says which direction is good. */
function changeSub(v, { good = 'up', unit = '%', points = false } = {}) {
  if (v === null || v === undefined) return { sub: 'New this period', positive: true };
  if (v === 0) return { sub: `No change vs previous`, positive: true };
  const up = v > 0;
  return { sub: `${up ? '+' : ''}${v}${points ? ' pts' : unit} vs previous`, positive: good === 'up' ? up : !up };
}

function downloadCsv(name, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function csvFor(tab, d) {
  const { from, to } = d.range;
  const o = d.overview;
  if (tab === 'Overview') {
    return [
      ['Metric', 'Value', 'Change vs previous'],
      ['Gross booking value', o.grossValue, o.change.grossValue], ['Bookings', o.bookings, o.change.bookings],
      ['Tickets (live)', o.tickets, o.change.tickets], ['Customers', o.customers, o.change.customers],
      ['Net revenue', o.netRevenue, o.change.netRevenue], ['Cancellation rate %', o.cancellationRate, o.change.cancellationRate],
      ['Occupancy %', o.occupancy, o.change.occupancy], [],
      ['Channel', 'Bookings', 'Value', 'Share %'], ...d.channels.map((c) => [c.channel, c.bookings, c.value, c.share]),
    ];
  }
  if (tab === 'Booking Reports') {
    return [['Period', 'Bookings', 'Cancelled', 'Tickets', 'Booking value'], ...d.trend.map((t) => [t.period, t.bookings, t.cancelled, t.tickets, t.value])];
  }
  if (tab === 'Revenue Reports') {
    return [
      ['Period', 'Collected', 'Refunded', 'Net'], ...d.trend.map((t) => [t.period, t.collected, t.refunded, t.net]), [],
      ['Method', 'Payments', 'Collected', 'Refunded', 'Net'], ...d.paymentMethods.map((m) => [m.method, m.payments, m.collected, m.refunded, m.net]),
    ];
  }
  if (tab === 'Operator Reports') {
    return [['Operator', 'Buses used', 'Bookings', 'Cancelled', 'Cancel %', 'Tickets', 'Value', 'Share %', 'Occupancy %'],
      ...d.operators.map((x) => [x.name, x.buses, x.bookings, x.cancelled, x.cancellationRate, x.tickets, x.value, x.share, x.occupancy ?? ''])];
  }
  return [['Route code', 'From', 'To', 'Bookings', 'Cancelled', 'Cancel %', 'Tickets', 'Value', 'Occupancy %'],
    ...d.routes.map((x) => [x.code, x.from, x.to, x.bookings, x.cancelled, x.cancellationRate, x.tickets, x.value, x.occupancy ?? ''])].concat([[], [`Range ${from} to ${to}`]]);
}

function Trend({ data, a, b, labelA, labelB }) {
  const { trend, range } = data;
  const step = Math.max(1, Math.ceil(trend.length / 8));
  const labels = trend.map((t, i) => (i % step === 0 || i === trend.length - 1 ? periodLabel(t.period, range.bucket) : ''));
  return <AreaTrendChart labels={labels} seriesA={trend.map(a)} seriesB={b ? trend.map(b) : undefined} labelA={labelA} labelB={labelB} />;
}

const Card = ({ title, children, right }) => (
  <div className="card">
    <div className="card-header"><div className="card-title">{title}</div>{right}</div>
    <div className="card-body">{children}</div>
  </div>
);
const Empty = ({ children = 'Is range me koi data nahi.' }) => <div style={{ color: '#64748b', fontSize: 13, padding: '24px 0', textAlign: 'center' }}>{children}</div>;

function Overview({ d }) {
  const o = d.overview;
  const c = o.change;
  const s = (v, opt) => changeSub(v, opt);
  const best = d.routes[0];
  const topOp = d.operators[0];
  const topMethod = d.paymentMethods[0];
  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Gross Booking Value" value={formatINR(o.grossValue)} sub={s(c.grossValue).sub} trendPositive={s(c.grossValue).positive} tone="blue" icon={IndianRupee} />
        <StatCard label="Tickets Sold" value={o.tickets} sub={s(c.tickets).sub} trendPositive={s(c.tickets).positive} tone="green" icon={Ticket} />
        <StatCard label="Customers" value={o.customers} sub={s(c.customers).sub} trendPositive={s(c.customers).positive} tone="purple" icon={Users} />
        <StatCard label="Avg Occupancy" value={`${o.occupancy}%`} sub={s(c.occupancy, { points: true }).sub} trendPositive={s(c.occupancy, { points: true }).positive} tone="amber" icon={TrendingUp} />
      </div>
      <div className="dashboard-charts-grid">
        <Card title={`Booking Value vs Net Revenue (${d.range.bucket === 'month' ? 'monthly' : 'daily'})`}>
          <Trend data={d} a={(t) => t.value} b={(t) => t.net} labelA="Booking value (₹)" labelB="Net revenue (₹)" />
        </Card>
        <Card title="Channel Distribution">
          {d.channels.length ? (
            <DonutChart
              segments={d.channels.map((x) => ({ label: CHANNEL[x.channel]?.[0] || x.channel, value: x.bookings, color: CHANNEL[x.channel]?.[1] || '#64748b', display: `${x.share}%` }))}
              centerValue={String(o.bookings)} centerLabel="Bookings" />
          ) : <Empty />}
        </Card>
      </div>
      <Card title="Key Insights">
        <div className="grid-3">
          <div style={{ padding: 14, borderRadius: 12, background: '#f0f6ff', border: '1px solid #dbeafe' }}>
            <div style={{ fontWeight: 700, color: '#1d4ed8' }}>Best Performing Route</div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>{best ? `${best.from} → ${best.to}: ${formatINR(best.value)} from ${best.bookings} booking${best.bookings === 1 ? '' : 's'}.` : 'Abhi koi booking nahi.'}</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: '#ecfdf3', border: '1px solid #bbf7d0' }}>
            <div style={{ fontWeight: 700, color: '#15803d' }}>Top Operator</div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>{topOp ? `${topOp.name}: ${topOp.share}% of booking value, ${topOp.tickets} tickets${topOp.occupancy !== null ? `, ${topOp.occupancy}% occupancy` : ''}.` : 'Abhi koi booking nahi.'}</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: '#f5f3ff', border: '1px solid #ddd6fe' }}>
            <div style={{ fontWeight: 700, color: '#6d28d9' }}>Cancellations &amp; Payments</div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>
              {o.bookings ? `${o.cancellationRate}% bookings cancelled. ` : ''}
              {topMethod ? `Most money via ${methodLabel(topMethod.method)} (${formatINR(topMethod.net)}).` : 'Abhi koi payment nahi.'}
            </div>
          </div>
        </div>
      </Card>
    </>
  );
}

function BookingReports({ d }) {
  const o = d.overview;
  const c = o.change;
  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Bookings Made" value={o.bookings} sub={changeSub(c.bookings).sub} trendPositive={changeSub(c.bookings).positive} tone="blue" icon={Ticket} />
        <StatCard label="Cancelled" value={o.cancelled} sub={`${o.cancellationRate}% of bookings`} trendPositive={false} tone="red" icon={XCircle} />
        <StatCard label="Tickets (live)" value={o.tickets} sub={changeSub(c.tickets).sub} trendPositive={changeSub(c.tickets).positive} tone="green" icon={Users} />
        <StatCard label="Avg Booking Value" value={formatINR(o.avgBookingValue)} tone="purple" icon={IndianRupee} />
      </div>
      <div className="dashboard-charts-grid">
        <Card title="Bookings vs Cancellations"><Trend data={d} a={(t) => t.bookings} b={(t) => t.cancelled} labelA="Bookings" labelB="Cancelled" /></Card>
        <Card title="Seat Occupancy (by travel date)">
          {d.occupancy.trips ? (
            <DonutChart
              segments={[
                { label: 'Seats sold', value: d.occupancy.seatsSold, color: '#1458e8', display: String(d.occupancy.seatsSold) },
                { label: 'Seats empty', value: d.occupancy.seatsOffered - d.occupancy.seatsSold, color: '#cbd5e1', display: String(d.occupancy.seatsOffered - d.occupancy.seatsSold) },
              ]}
              centerValue={`${d.occupancy.rate}%`} centerLabel={`${d.occupancy.trips} trips`} />
          ) : <Empty>Is range me kisi trip ki booking nahi.</Empty>}
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 8 }}>Sirf un trips ka hisaab jin par kam se kam ek booking hai.</div>
        </Card>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>{d.range.bucket === 'month' ? 'Month' : 'Date'}</th><th>Bookings</th><th>Cancelled</th><th>Tickets</th><th>Booking Value</th></tr></thead>
            <tbody>
              {[...d.trend].reverse().filter((t) => t.bookings).map((t) => (
                <tr key={t.period}><td>{periodLabel(t.period, d.range.bucket)}</td><td><strong>{t.bookings}</strong></td><td>{t.cancelled}</td><td>{t.tickets}</td><td>{formatINR(t.value)}</td></tr>
              ))}
              {!d.trend.some((t) => t.bookings) && <EmptyRow colSpan={5}>Is range me koi booking nahi.</EmptyRow>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function RevenueReports({ d }) {
  const r = d.revenue;
  const c = d.overview.change;
  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Collected" value={formatINR(r.collected)} tone="blue" icon={Wallet} />
        <StatCard label="Refunded" value={formatINR(r.refunded)} trendPositive={false} tone="amber" icon={RotateCcw} />
        <StatCard label="Net Revenue" value={formatINR(r.net)} sub={changeSub(c.netRevenue).sub} trendPositive={changeSub(c.netRevenue).positive} tone="green" icon={TrendingUp} />
        <StatCard label="GST Collected" value={formatINR(r.gst)} sub="live bookings" tone="purple" icon={Percent} />
      </div>
      <div className="dashboard-charts-grid">
        <Card title="Collected vs Refunded"><Trend data={d} a={(t) => t.collected} b={(t) => t.refunded} labelA="Collected (₹)" labelB="Refunded (₹)" /></Card>
        <Card title="By Payment Method">
          {d.paymentMethods.length ? (
            <DonutChart
              segments={d.paymentMethods.filter((m) => m.net > 0).map((m, i) => ({ label: methodLabel(m.method), value: m.net, color: METHOD_COLORS[i % METHOD_COLORS.length], display: formatINR(m.net) }))}
              centerValue={formatINR(r.net)} centerLabel="Net" />
          ) : <Empty />}
        </Card>
      </div>
      <div className="split-grid-main">
        <div className="card">
          <div className="card-header"><div className="card-title">Payment Methods</div></div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Method</th><th>Payments</th><th>Collected</th><th>Refunded</th><th>Net</th></tr></thead>
              <tbody>
                {d.paymentMethods.map((m) => (
                  <tr key={m.method}><td>{methodLabel(m.method)}</td><td>{m.payments}</td><td>{formatINR(m.collected)}</td><td>{formatINR(m.refunded)}</td><td><strong>{formatINR(m.net)}</strong></td></tr>
                ))}
                {!d.paymentMethods.length && <EmptyRow colSpan={5}>Is range me koi payment nahi.</EmptyRow>}
              </tbody>
            </table>
          </div>
        </div>
        <Card title="Live Booking Value Breakdown">
          {[
            ['Seat sales', r.seatSales], ['Coupon discounts', -r.discounts], ['Convenience fees', r.convenienceFees], ['GST', r.gst],
          ].map(([l, v]) => (
            <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13.5, borderBottom: '1px solid #f1f5f9' }}>
              <span style={{ color: '#64748b' }}>{l}</span><span style={v < 0 ? { color: '#16a34a' } : undefined}>{v < 0 ? `−${formatINR(-v)}` : formatINR(v)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, fontWeight: 800 }}><span>Total</span><span>{formatINR(r.liveBookingValue)}</span></div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 8 }}>Is range me bani, abhi tak live (cancel nahi hui) bookings.</div>
        </Card>
      </div>
    </>
  );
}

function OperatorReports({ d }) {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Operator</th><th>Buses Used</th><th>Bookings</th><th>Cancelled</th><th>Tickets</th><th>Booking Value</th><th>Share</th><th>Occupancy</th></tr></thead>
          <tbody>
            {!d.operators.length && <EmptyRow colSpan={8}>Is range me koi booking nahi.</EmptyRow>}
            {d.operators.map((x) => (
              <tr key={x.operatorId}>
                <td style={{ fontWeight: 700 }}>{x.name}</td><td>{x.buses}</td><td>{x.bookings}</td>
                <td>{x.cancelled} <span style={{ color: '#64748b', fontSize: 11.5 }}>({x.cancellationRate}%)</span></td>
                <td>{x.tickets}</td><td><strong>{formatINR(x.value)}</strong></td><td>{x.share}%</td>
                <td>{x.occupancy === null ? '—' : `${x.occupancy}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RouteReports({ d }) {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Route</th><th>Code</th><th>Bookings</th><th>Cancelled</th><th>Tickets</th><th>Booking Value</th><th>Occupancy</th></tr></thead>
          <tbody>
            {!d.routes.length && <EmptyRow colSpan={7}>Is range me koi booking nahi.</EmptyRow>}
            {d.routes.map((x) => (
              <tr key={x.routeId}>
                <td style={{ fontWeight: 700 }}>{x.from} → {x.to}</td><td>{x.code}</td><td>{x.bookings}</td>
                <td>{x.cancelled} <span style={{ color: '#64748b', fontSize: 11.5 }}>({x.cancellationRate}%)</span></td>
                <td>{x.tickets}</td><td><strong>{formatINR(x.value)}</strong></td>
                <td>{x.occupancy === null ? '—' : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 70, height: 6, borderRadius: 3, background: '#e2e8f0' }}><div style={{ width: `${Math.min(100, x.occupancy)}%`, height: '100%', borderRadius: 3, background: '#1458e8' }} /></div>
                    <span style={{ fontSize: 12 }}>{x.occupancy}%</span>
                  </div>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Analytics() {
  const [tab, setTab] = useState('Overview');
  const [to, setTo] = useState(todayIST());
  const [from, setFrom] = useState(minusDays(todayIST(), 29));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    reportsApi.get({ from, to })
      .then((r) => alive && setData(r.data))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [from, to]);

  const preset = (n) => { const t = todayIST(); setTo(t); setFrom(minusDays(t, n - 1)); };
  const activePreset = to === todayIST() ? PRESETS.find(([n]) => minusDays(to, n - 1) === from)?.[0] : null;
  const View = { Overview, 'Booking Reports': BookingReports, 'Revenue Reports': RevenueReports, 'Operator Reports': OperatorReports, 'Route Reports': RouteReports }[tab];

  return (
    <div>
      <div className="breadcrumb-row"><span>Reports &amp; Analytics</span><span>&gt;</span><strong>{tab}</strong></div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><BarChart3 size={22} /></div>
          <div>
            <h1 className="page-title">Reports &amp; Analytics</h1>
            <p className="page-subtitle">
              {data ? `${fmtDay(data.range.from)} – ${fmtDay(data.range.to)} • pichhle ${data.range.days} din se tulna` : 'Bookings, kamai, operators aur routes ka hisaab.'}
            </p>
          </div>
        </div>
        <button className="btn btn-primary" disabled={!data} onClick={() => downloadCsv(`lazybus-${tab.toLowerCase().replace(/\s+/g, '-')}-${from}-to-${to}.csv`, csvFor(tab, data))}>
          <Download size={16} /><span>Download CSV</span>
        </button>
      </div>

      <div className="filter-bar" style={{ alignItems: 'center' }}>
        <div className="pill-tabs" style={{ margin: 0 }}>
          {PRESETS.map(([n, l]) => <button key={n} className={`pill-tab ${activePreset === n ? 'active' : ''}`} onClick={() => preset(n)}>{l}</button>)}
        </div>
        <input type="date" className="filter-select" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        <input type="date" className="filter-select" value={to} min={from} max={todayIST()} onChange={(e) => e.target.value && setTo(e.target.value)} />
        {loading && <Loader2 size={16} className="spin" />}
      </div>

      <div className="pill-tabs">
        {TABS.map((t) => <button key={t} className={`pill-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>

      <ErrorBox>{error}</ErrorBox>

      {!data ? (
        <div className="card"><div className="card-body"><Empty>{loading ? 'Report load ho raha hai…' : 'Report nahi mila.'}</Empty></div></div>
      ) : (
        <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }}>
          <View d={data} />
          {tab !== 'Overview' && tab !== 'Booking Reports' && tab !== 'Revenue Reports' && (
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Bus size={13} /> Bookings aur value booking ki date se; occupancy travel date se; cancelled bookings value me shamil nahi.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
