import React, { useState } from 'react';
import { BarChart3, Download, Ticket, IndianRupee, Users, TrendingUp } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { AreaTrendChart, DonutChart } from '../../components/admin/Charts';
import { useAdminData } from '../../context/AdminDataContext';

export default function Analytics() {
  const { notify } = useAdminData();
  const [tab, setTab] = useState('Overview');

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Reports &amp; Analytics</span><span>&gt;</span><strong>{tab}</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><BarChart3 size={22} /></div>
          <div>
            <h1 className="page-title">Reports &amp; Analytics</h1>
            <p className="page-subtitle">Comprehensive platform performance, operator revenue, and corridor metrics.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => notify('Analytics PDF & CSV report downloaded')}>
          <Download size={16} />
          <span>Download Report</span>
        </button>
      </div>

      <div className="pill-tabs">
        {['Overview', 'Booking Reports', 'Revenue Reports', 'Operator Reports', 'Route Reports'].map((t) => (
          <button key={t} className={`pill-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      <div className="kpi-grid">
        <StatCard label="Gross Booking Value" value="₹1,42,36,890" sub="+18.4% MoM" tone="blue" icon={IndianRupee} />
        <StatCard label="Total Tickets Issued" value="12,448" sub="+14.2% MoM" tone="green" icon={Ticket} />
        <StatCard label="Active Customers" value="18,426" sub="+9.8% MoM" tone="purple" icon={Users} />
        <StatCard label="Avg Occupancy Rate" value="84.6%" sub="+4.1% improvement" tone="amber" icon={TrendingUp} />
      </div>

      <div className="dashboard-charts-grid">
        <div className="card">
          <div className="card-header"><div className="card-title">{tab} Trend (Last 7 Months)</div></div>
          <div className="card-body">
            <AreaTrendChart
              labels={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
              seriesA={[1420, 1680, 1590, 1940, 2320, 2610, 3120]}
              seriesB={[1100, 1290, 1240, 1580, 1910, 2190, 2680]}
              labelA="Bookings Volume"
              labelB="Net Commission (₹k)"
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Channel Distribution</div></div>
          <div className="card-body">
            <DonutChart
              segments={[
                { label: 'Android App', value: 58.2, color: '#1458e8', display: '58.2%' },
                { label: 'Web Portal', value: 26.4, color: '#16a34a', display: '26.4%' },
                { label: 'Agent Desk', value: 15.4, color: '#f59e0b', display: '15.4%' },
              ]}
              centerValue="100%"
              centerLabel="Channels"
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><div className="card-title">Key Executive Insights</div></div>
        <div className="card-body grid-3">
          <div style={{ padding: 14, borderRadius: 12, background: '#f0f6ff', border: '1px solid #dbeafe' }}>
            <div style={{ fontWeight: 700, color: '#1d4ed8' }}>Best Performing Route</div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>Delhi → Jaipur generated ₹28,40,000 across 3,420 bookings.</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: '#ecfdf3', border: '1px solid #bbf7d0' }}>
            <div style={{ fontWeight: 700, color: '#15803d' }}>Top Partner Operator</div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>SRS Travels maintained 4.8★ rating with 96.2% on-time dispatch.</div>
          </div>
          <div style={{ padding: 14, borderRadius: 12, background: '#f5f3ff', border: '1px solid #ddd6fe' }}>
            <div style={{ fontWeight: 700, color: '#6d28d9' }}>UPI Adoption</div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>74.8% of online bookings were settled via UPI (PhonePe / GPay).</div>
          </div>
        </div>
      </div>
    </div>
  );
}
