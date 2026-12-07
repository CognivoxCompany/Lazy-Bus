import React, { useState } from 'react';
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
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { AreaTrendChart, DonutChart } from '../../components/admin/Charts';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

export default function Dashboard() {
  const { bookings, buses, routes, users, notify } = useAdminData();
  const navigate = useNavigate();
  const [range, setRange] = useState('This Month');

  const chartData =
    range === 'This Week'
      ? {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          seriesA: [320, 410, 385, 490, 610, 740, 680],
          seriesB: [240, 315, 290, 390, 480, 590, 540],
        }
      : {
          labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          seriesA: [1240, 1480, 1390, 1720, 2150, 2410, 2890],
          seriesB: [980, 1140, 1080, 1360, 1790, 1980, 2450],
        };

  const bookingStatusSegments = [
    { label: 'Confirmed', value: 82.5, color: '#1458e8', display: '82.5%' },
    { label: 'Pending', value: 6.5, color: '#f59e0b', display: '6.5%' },
    { label: 'Cancelled', value: 8.4, color: '#ef4444', display: '8.4%' },
    { label: 'Refunded', value: 2.6, color: '#8b5cf6', display: '2.6%' },
  ];

  const topRoutes = [
    { route: 'Delhi → Jaipur', count: 3420, pct: 88, color: '#1458e8' },
    { route: 'Lucknow → Delhi', count: 2890, pct: 74, color: '#16a34a' },
    { route: 'Bengaluru → Hyderabad', count: 2450, pct: 64, color: '#7c3aed' },
    { route: 'Patna → Ranchi', count: 1980, pct: 52, color: '#0891b2' },
    { route: 'Mumbai → Pune', count: 1740, pct: 46, color: '#d97706' },
  ];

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
            Welcome back, Prince Raj! Here&apos;s what&apos;s happening across LazyBus today.
          </p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-outline"
            onClick={() => notify('Dashboard summary report exported (CSV)')}
          >
            <Download size={16} />
            <span>Export Report</span>
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/admin/bookings/new')}
          >
            <Plus size={16} />
            <span>Add New Booking</span>
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard
          label="Total Bookings"
          value={bookings.length + 12440}
          sub="+14.2% vs last month"
          tone="blue"
          icon={Ticket}
        />
        <StatCard
          label="Total Users"
          value={users.length + 18420}
          sub="+9.8% active users"
          tone="purple"
          icon={Users}
        />
        <StatCard
          label="Total Buses"
          value={buses.length + 447}
          sub="94.2% fleet active"
          tone="cyan"
          icon={Bus}
        />
        <StatCard
          label="Active Routes"
          value={routes.length + 1260}
          sub="+18 new routes"
          tone="amber"
          icon={MapPin}
        />
        <StatCard
          label="Total Revenue"
          value="₹1,42,36,890"
          sub="+18.4% growth"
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
              {['This Week', 'This Month'].map((r) => (
                <button
                  key={r}
                  className={`pill-tab ${range === r ? 'active' : ''}`}
                  style={{ padding: '5px 12px', fontSize: 12 }}
                  onClick={() => setRange(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="card-body">
            <AreaTrendChart
              labels={chartData.labels}
              seriesA={chartData.seriesA}
              seriesB={chartData.seriesB}
              labelA="Bookings Count"
              labelB="Revenue (₹ Thousands)"
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Booking Status Breakdown</div>
            <span className="status-badge badge-info">Live Share</span>
          </div>
          <div className="card-body">
            <DonutChart
              segments={bookingStatusSegments}
              centerValue="12,448"
              centerLabel="Total Bookings"
            />
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid" style={{ gridTemplateColumns: 'minmax(0, 1.85fr) minmax(300px, 1fr)' }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Bookings</div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/admin/bookings')}
            >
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
                {bookings.slice(0, 6).map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong style={{ color: '#1458e8' }}>{b.id}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>PNR: {b.pnr}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.customer}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {b.from} → {b.to}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.operator}</div>
                    </td>
                    <td>{b.travelDate}</td>
                    <td style={{ fontWeight: 700 }}>{formatINR(b.amount)}</td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                    <td>
                      <button
                        className="tbl-icon-btn"
                        title="View Booking"
                        onClick={() => navigate('/admin/bookings')}
                      >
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
            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/admin/routes')}
            >
              Routes
            </button>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {topRoutes.map((r) => (
              <div key={r.route}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.3, marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}>{r.route}</span>
                  <strong style={{ color: '#0f172a' }}>{r.count.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ height: 8, background: '#edf2f7', borderRadius: 99, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${r.pct}%`,
                      height: '100%',
                      background: r.color,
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
