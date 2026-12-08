import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ticket,
  Users,
  Bus,
  MapPin,
  IndianRupee,
  Download,
  Plus,
  TrendingUp,
  Eye,
  ArrowUpRight,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { AreaTrendChart, DonutChart } from '../../components/admin/Charts';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi } from '../../api/dashboard.api';
import { formatINR } from '../../utils/formatters';

const RANGES = [
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];
const ROUTE_COLORS = ['#1458e8', '#16a34a', '#7c3aed', '#0891b2', '#d97706'];

const shortDate = (ymd) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const weekday = (ymd) => new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });

function changeText(change, suffix) {
  if (change === null) return `New this period`;
  if (change === 0) return `No change ${suffix}`;
  return `${change > 0 ? '+' : ''}${change}% ${suffix}`;
}

function bookingLabel(b) {
  if (b.status === 'confirmed') return 'Confirmed';
  return b.paymentStatus === 'paid' ? 'Cancelled' : 'Refunded';
}

function downloadCsv(data) {
  const rows = [
    ['LazyBus dashboard report', `${data.range.from} to ${data.range.to}`],
    [],
    ['Metric', 'Value'],
    ['Bookings (period)', data.kpis.bookings.value],
    ['Net revenue (period, INR)', data.kpis.revenue.value],
    ['Bookings (all time)', data.kpis.bookings.allTime],
    ['Net revenue (all time, INR)', data.kpis.revenue.allTime],
    ['Customers', data.kpis.customers.value],
    ['New customers (period)', data.kpis.customers.newInRange],
    ['Buses (total / active)', `${data.kpis.buses.value} / ${data.kpis.buses.active}`],
    ['Active routes', data.kpis.routes.active],
    [],
    ['Date', 'Bookings', 'Net revenue (INR)'],
    ...data.trend.map((t) => [t.date, t.bookings, t.revenue]),
    [],
    ['Top route', 'Bookings', 'Seats', 'Revenue (INR)'],
    ...data.topRoutes.map((r) => [`${r.from} -> ${r.to}`, r.bookings, r.seats, r.revenue]),
  ];
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `lazybus-dashboard-${data.range.from}-to-${data.range.to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Dashboard() {
  const { notify } = useAdminData();
  const { adminUser } = useAuth();
  const navigate = useNavigate();
  const [range, setRange] = useState('month');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (key) => {
    setLoading(true);
    setError('');
    try {
      const r = await dashboardApi.get(key);
      setData(r.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(range); }, [range, load]);

  const firstName = adminUser?.firstName || adminUser?.name || 'Admin';

  if (!data) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: error ? '#b91c1c' : '#64748b' }}>
        {error ? (
          <>
            <div>Dashboard load nahi ho paya: {error}</div>
            <button className="btn btn-outline btn-sm" style={{ marginTop: 12 }} onClick={() => load(range)}>
              <RefreshCw size={14} /> Retry
            </button>
          </>
        ) : (
          <><Loader2 size={22} className="spin" /><div style={{ marginTop: 8 }}>Dashboard load ho raha hai…</div></>
        )}
      </div>
    );
  }

  const { kpis, trend, status, recentBookings, topRoutes } = data;
  const periodLabel = range === 'week' ? 'vs previous 7 days' : 'vs previous 30 days';

  // Chart: bookings vs revenue (₹ thousands). Long ranges only label every 5th day.
  const labels = trend.map((t, i) => {
    if (range === 'week') return weekday(t.date);
    return i % 5 === 0 || i === trend.length - 1 ? shortDate(t.date) : '';
  });

  const statusTotal = status.confirmed + status.cancelled + status.refunded;
  const pct = (n) => (statusTotal ? Math.round((n / statusTotal) * 1000) / 10 : 0);
  const statusSegments = [
    { label: 'Confirmed', value: status.confirmed, color: '#1458e8', display: `${pct(status.confirmed)}%` },
    { label: 'Cancelled', value: status.cancelled, color: '#ef4444', display: `${pct(status.cancelled)}%` },
    { label: 'Refunded', value: status.refunded, color: '#8b5cf6', display: `${pct(status.refunded)}%` },
  ];

  const maxRoute = Math.max(...topRoutes.map((r) => r.bookings), 1);

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Home</span>
        <span>&gt;</span>
        <strong>Dashboard Overview</strong>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard Overview</h1>
          <p className="page-subtitle">
            Welcome back, {firstName}! {shortDate(data.range.from)} – {shortDate(data.range.to)} ka live data.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-outline" disabled={loading} onClick={() => load(range)} title="Refresh">
            {loading ? <Loader2 size={16} className="spin" /> : <RefreshCw size={16} />}
          </button>
          <button
            className="btn btn-outline"
            onClick={() => {
              downloadCsv(data);
              notify('Dashboard report downloaded (CSV)');
            }}
          >
            <Download size={16} />
            <span>Export Report</span>
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/admin/bookings/new')}>
            <Plus size={16} />
            <span>Add New Booking</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 14 }}>
          Refresh nahi ho paya: {error}
        </div>
      )}

      <div className="kpi-grid">
        <StatCard
          label="Bookings"
          value={kpis.bookings.value.toLocaleString('en-IN')}
          sub={changeText(kpis.bookings.change, periodLabel)}
          trendPositive={kpis.bookings.change === null || kpis.bookings.change >= 0}
          tone="blue"
          icon={Ticket}
        />
        <StatCard
          label="Total Customers"
          value={kpis.customers.value.toLocaleString('en-IN')}
          sub={`+${kpis.customers.newInRange.toLocaleString('en-IN')} new this period`}
          tone="purple"
          icon={Users}
        />
        <StatCard
          label="Total Buses"
          value={kpis.buses.value.toLocaleString('en-IN')}
          sub={kpis.buses.value ? `${Math.round((kpis.buses.active / kpis.buses.value) * 1000) / 10}% fleet active` : 'No buses added yet'}
          trendPositive={!kpis.buses.value || kpis.buses.active / kpis.buses.value >= 0.8}
          tone="cyan"
          icon={Bus}
        />
        <StatCard
          label="Active Routes"
          value={kpis.routes.active.toLocaleString('en-IN')}
          sub={`+${kpis.routes.newInRange} new this period`}
          tone="amber"
          icon={MapPin}
        />
        <StatCard
          label="Net Revenue"
          value={formatINR(Math.round(kpis.revenue.value))}
          sub={changeText(kpis.revenue.change, periodLabel)}
          trendPositive={kpis.revenue.change === null || kpis.revenue.change >= 0}
          tone="green"
          icon={IndianRupee}
        />
      </div>

      <div className="dashboard-charts-grid">
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <TrendingUp size={18} color="#1458e8" />
              <span>Bookings &amp; Revenue Overview</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  className={`pill-tab ${range === r.key ? 'active' : ''}`}
                  style={{ padding: '5px 12px', fontSize: 12 }}
                  onClick={() => setRange(r.key)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <div className="card-body">
            <AreaTrendChart
              labels={labels}
              seriesA={trend.map((t) => t.bookings)}
              seriesB={trend.map((t) => Math.round(t.revenue / 100) / 10)}
              labelA="Bookings Count"
              labelB="Net Revenue (₹ Thousands)"
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Booking Status Breakdown</div>
            <span className="status-badge badge-info">This period</span>
          </div>
          <div className="card-body">
            {statusTotal ? (
              <DonutChart segments={statusSegments} centerValue={statusTotal.toLocaleString('en-IN')} centerLabel="Bookings" />
            ) : (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>Is period me koi booking nahi hai.</div>
            )}
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid" style={{ gridTemplateColumns: 'minmax(0, 1.85fr) minmax(300px, 1fr)' }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Bookings</div>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/bookings')}>
              <span>View All</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Passenger</th>
                  <th>Route</th>
                  <th>Travel Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Abhi tak koi booking nahi hui hai.</td>
                  </tr>
                )}
                {recentBookings.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <strong style={{ color: '#1458e8' }}>{b.bookingNo}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>PNR: {b.pnr}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.contact?.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.contact?.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {b.trip?.fromCity} → {b.trip?.toCity}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.trip?.operatorName}</div>
                    </td>
                    <td>{shortDate(b.travelDate)}</td>
                    <td style={{ fontWeight: 700 }}>{formatINR(b.fare?.total)}</td>
                    <td>
                      <StatusBadge status={bookingLabel(b)} />
                    </td>
                    <td>
                      <button className="tbl-icon-btn" title="View Booking" onClick={() => navigate(`/admin/bookings?id=${b._id}`)}>
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Top Routes (By Bookings)</div>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/routes')}>
              Routes
            </button>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {topRoutes.length === 0 && (
              <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 13, padding: '24px 0' }}>Is period me koi confirmed booking nahi hai.</div>
            )}
            {topRoutes.map((r, i) => (
              <div key={r.routeId}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.3, marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}>{r.from} → {r.to}</span>
                  <strong style={{ color: '#0f172a' }}>
                    {r.bookings.toLocaleString('en-IN')} <span style={{ fontWeight: 500, color: '#64748b', fontSize: 12 }}>• {formatINR(Math.round(r.revenue))}</span>
                  </strong>
                </div>
                <div style={{ height: 8, background: '#edf2f7', borderRadius: 99, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(4, (r.bookings / maxRoute) * 100)}%`,
                      height: '100%',
                      background: ROUTE_COLORS[i % ROUTE_COLORS.length],
                      borderRadius: 99,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
