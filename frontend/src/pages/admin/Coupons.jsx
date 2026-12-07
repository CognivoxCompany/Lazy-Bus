import React, { useState } from 'react';
import { Tag, Plus, Search, CheckCircle2, Users, Percent, Trash2, BarChart3 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { AreaTrendChart, DonutChart } from '../../components/admin/Charts';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

export default function Coupons({ mode = 'list' }) {
  const { coupons, setCoupons, notify } = useAdminData();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', type: 'Festival', discountLabel: '15% OFF', minBooking: 500, maxDiscount: 200, expiry: '31 Mar 2027' });

  /* -------------------- COUPON USAGE REPORTS VIEW -------------------- */
  if (mode === 'reports') {
    return (
      <div>
        <div className="breadcrumb-row">
          <span>Coupons &amp; Offers</span><span>&gt;</span><strong>Coupon Usage Reports</strong>
        </div>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-title-icon"><BarChart3 size={22} /></div>
            <div>
              <h1 className="page-title">Coupon Usage Reports</h1>
              <p className="page-subtitle">Analyze coupon performance, discount impact, and conversion trends.</p>
            </div>
          </div>
        </div>

        <div className="kpi-grid">
          <StatCard label="Total Coupon Uses" value="24,560" sub="+18.4% vs previous period" tone="blue" icon={Tag} />
          <StatCard label="Unique Users" value="18,320" sub="+16.7%" tone="purple" icon={Users} />
          <StatCard label="Total Discount Given" value="₹12,48,760" tone="amber" icon={Percent} />
          <StatCard label="Revenue After Discount" value="₹1,42,36,890" sub="+11.6%" tone="green" icon={CheckCircle2} />
        </div>

        <div className="dashboard-charts-grid">
          <div className="card">
            <div className="card-header"><div className="card-title">Coupon Usage Trend</div></div>
            <div className="card-body">
              <AreaTrendChart
                labels={['10 Nov', '16 Nov', '22 Nov', '28 Nov', '04 Dec', '10 Dec']}
                seriesA={[620, 890, 1210, 1540, 1890, 2280]}
                labelA="Daily Coupon Redemptions"
              />
            </div>
          </div>
          <div className="card">
            <div className="card-header"><div className="card-title">Usage by Coupon Type</div></div>
            <div className="card-body">
              <DonutChart
                segments={[
                  { label: 'New User', value: 42.1, color: '#1458e8', display: '42.1%' },
                  { label: 'Seasonal', value: 18.5, color: '#7c3aed', display: '18.5%' },
                  { label: 'General', value: 12.8, color: '#16a34a', display: '12.8%' },
                  { label: 'Payment', value: 10.6, color: '#f59e0b', display: '10.6%' },
                  { label: 'Festival', value: 16.0, color: '#ec4899', display: '16.0%' },
                ]}
                centerValue="24,560"
                centerLabel="Total Uses"
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Coupon Code</th>
                  <th>Coupon Name</th>
                  <th>Type</th>
                  <th>Discount</th>
                  <th>Total Uses</th>
                  <th>Total Discount</th>
                  <th>Conv. Rate</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td><strong style={{ color: '#1458e8' }}>{c.code}</strong></td>
                    <td>{c.name}</td>
                    <td><span className="status-badge badge-info">{c.type}</span></td>
                    <td><strong>{c.discountLabel}</strong></td>
                    <td>{c.usedCount.toLocaleString('en-IN')}</td>
                    <td>{formatINR(c.totalDiscount)}</td>
                    <td><strong style={{ color: '#16a34a' }}>{c.convRate}%</strong></td>
                    <td><StatusBadge status={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- DEFAULT: ALL COUPONS -------------------- */
  const filtered = coupons.filter(
    (c) =>
      c.code.toLowerCase().includes(query.toLowerCase()) ||
      c.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Coupons &amp; Offers</span><span>&gt;</span><strong>All Coupons</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Tag size={22} /></div>
          <div>
            <h1 className="page-title">Coupon Management</h1>
            <p className="page-subtitle">Create promo codes, configure minimum booking rules and track redemptions.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          <span>Create Coupon</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Coupons" value={coupons.length + 142} tone="blue" icon={Tag} />
        <StatCard label="Active Coupons" value={coupons.filter((c) => c.status === 'Active').length + 80} tone="green" icon={CheckCircle2} />
        <StatCard label="Total Redemptions" value="24,560" tone="purple" icon={Users} />
        <StatCard label="Discount Pool" value="₹12,48,760" tone="amber" icon={Percent} />
      </div>

      <div className="split-grid-main">
        <div className="card">
          <div className="card-body" style={{ paddingBottom: 10 }}>
            <div className="filter-input-wrap">
              <Search size={16} color="#64748b" />
              <input placeholder="Search coupon code or offer name..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Offer Name</th>
                  <th>Discount</th>
                  <th>Min / Max</th>
                  <th>Uses</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td><strong style={{ color: '#1458e8', letterSpacing: '0.03em' }}>{c.code}</strong></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{c.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{c.type}</div>
                    </td>
                    <td><span className="status-badge badge-success">{c.discountLabel}</span></td>
                    <td style={{ fontSize: 12.5 }}>Min {formatINR(c.minBooking)} / Max {formatINR(c.maxDiscount)}</td>
                    <td><strong>{c.usedCount.toLocaleString('en-IN')}</strong></td>
                    <td>{c.expiry}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setCoupons((prev) => prev.filter((x) => x.id !== c.id));
                          notify(`Coupon ${c.code} deleted`);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Coupon Insights</div></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11, fontSize: 13.3 }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#f0f6ff' }}>
              <div style={{ fontWeight: 700, color: '#1d4ed8' }}>Top Performing Code</div>
              <div style={{ marginTop: 3 }}>WELCOM50 (7,560 uses • 68.5% conv.)</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf3' }}>
              <div style={{ fontWeight: 700, color: '#15803d' }}>Avg. Discount / Booking</div>
              <div style={{ marginTop: 3 }}>₹50.82 across 62.4% discounted orders</div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Coupon"
        maxWidth={480}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!form.code) return;
                setCoupons((prev) => [
                  {
                    id: `CPN-${prev.length + 10}`,
                    ...form,
                    code: form.code.toUpperCase(),
                    discountValue: 15,
                    usedCount: 0,
                    uniqueUsers: 0,
                    totalDiscount: 0,
                    convRate: 0,
                    status: 'Active',
                  },
                  ...prev,
                ]);
                setModalOpen(false);
                notify(`Coupon ${form.code.toUpperCase()} created`);
              }}
            >
              Publish Coupon
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Coupon Code *</label><input className="form-control" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="LAZY100" /></div>
          <div className="form-field"><label>Offer Name</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Winter Flash Deal" /></div>
          <div className="form-field"><label>Discount Label</label><input className="form-control" value={form.discountLabel} onChange={(e) => setForm({ ...form, discountLabel: e.target.value })} /></div>
          <div className="form-field"><label>Category Type</label><select className="form-control" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option>Festival</option><option>New User</option><option>General</option><option>Payment</option></select></div>
          <div className="form-field"><label>Min Booking (₹)</label><input type="number" className="form-control" value={form.minBooking} onChange={(e) => setForm({ ...form, minBooking: Number(e.target.value) })} /></div>
          <div className="form-field"><label>Max Discount (₹)</label><input type="number" className="form-control" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: Number(e.target.value) })} /></div>
        </div>
      </Modal>
    </div>
  );
}
