import React, { useState } from 'react';
import { Building2, Plus, Search, CheckCircle2, Clock, Bus, Trash2 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

export default function Operators() {
  const { operators, setOperators, notify } = useAdminData();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', city: '', owner: '', phone: '', email: '' });

  const filtered = operators.filter(
    (o) =>
      o.name.toLowerCase().includes(query.toLowerCase()) ||
      o.city.toLowerCase().includes(query.toLowerCase()) ||
      o.owner.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Operators</span><span>&gt;</span><strong>Operator Management</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Building2 size={22} /></div>
          <div>
            <h1 className="page-title">Operator Management</h1>
            <p className="page-subtitle">Manage partner bus agencies, fleet size, KYC verification and payouts.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          <span>Add Operator</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Operators" value={operators.length + 43} tone="blue" icon={Building2} />
        <StatCard label="Active Partners" value={operators.filter((o) => o.status === 'Active').length + 39} tone="green" icon={CheckCircle2} />
        <StatCard label="Pending Verification" value={operators.filter((o) => o.status === 'Pending').length} tone="amber" icon={Clock} />
        <StatCard label="Fleet Managed" value={452} tone="purple" icon={Bus} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search operator name, owner or city..." value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Operator ID</th>
                <th>Agency Name</th>
                <th>Owner &amp; Contact</th>
                <th>Fleet / Routes</th>
                <th>Monthly Revenue</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td><strong style={{ color: '#1458e8' }}>{o.id}</strong></td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{o.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{o.city}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.owner}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{o.phone}</div>
                  </td>
                  <td><strong>{o.buses} Buses</strong> • {o.routes} Routes</td>
                  <td><strong>{formatINR(o.revenue)}</strong></td>
                  <td>★ {o.rating}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td>
                    <div className="action-btn-group">
                      {o.status === 'Pending' && (
                        <button
                          className="tbl-icon-btn success"
                          title="Approve Operator"
                          onClick={() => {
                            setOperators((prev) => prev.map((x) => (x.id === o.id ? { ...x, status: 'Active' } : x)));
                            notify(`${o.name} approved`);
                          }}
                        >
                          <CheckCircle2 size={15} />
                        </button>
                      )}
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setOperators((prev) => prev.filter((x) => x.id !== o.id));
                          notify(`Removed operator ${o.name}`);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Onboard New Bus Operator"
        maxWidth={500}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!form.name) return;
                setOperators((prev) => [
                  { id: `OP-${106 + prev.length}`, ...form, buses: 5, routes: 2, rating: 4.5, revenue: 120000, status: 'Active' },
                  ...prev,
                ]);
                setModalOpen(false);
                notify(`Operator ${form.name} onboarded`);
              }}
            >
              Add Operator
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Agency Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-field"><label>City</label><input className="form-control" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="form-field"><label>Owner Name</label><input className="form-control" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></div>
          <div className="form-field"><label>Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Email</label><input className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
