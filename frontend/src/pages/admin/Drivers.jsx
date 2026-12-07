import React, { useState } from 'react';
import { ShieldCheck, Plus, Search, Bus, CheckCircle2, Clock, Phone, Trash2 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { getInitials } from '../../utils/formatters';

export default function Drivers() {
  const { drivers, setDrivers, notify } = useAdminData();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(drivers[0]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', license: '', operator: 'RS Travels', assignedBus: 'UP-16-AC-1123', experience: '5 Years' });

  const filtered = drivers.filter(
    (d) =>
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      d.license.toLowerCase().includes(query.toLowerCase()) ||
      d.operator.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Operators</span><span>&gt;</span><strong>Drivers Management</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><ShieldCheck size={22} /></div>
          <div>
            <h1 className="page-title">Driver Management</h1>
            <p className="page-subtitle">Manage registered drivers, license verification, duty roster and bus assignments.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          <span>Add New Driver</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Drivers" value={drivers.length + 123} tone="blue" icon={ShieldCheck} />
        <StatCard label="Active On Duty" value={drivers.filter((d) => d.status === 'On Duty').length + 92} tone="green" icon={CheckCircle2} />
        <StatCard label="Available" value={drivers.filter((d) => d.status === 'Available').length + 18} tone="cyan" icon={Bus} />
        <StatCard label="On Leave" value={drivers.filter((d) => d.status === 'On Leave').length + 14} tone="amber" icon={Clock} />
      </div>

      <div className="split-grid-main">
        <div className="card">
          <div className="card-body" style={{ paddingBottom: 10 }}>
            <div className="filter-input-wrap">
              <Search size={16} color="#64748b" />
              <input placeholder="Search by driver name, license no., or operator..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>License No.</th>
                  <th>Operator &amp; Bus</th>
                  <th>Trips</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr
                    key={d.id}
                    className={selected?.id === d.id ? 'selected-row' : ''}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelected(d)}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar-circle">{getInitials(d.name)}</div>
                        <div>
                          <div style={{ fontWeight: 700 }}>{d.name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>{d.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td><strong>{d.license}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{d.operator}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{d.assignedBus}</div>
                    </td>
                    <td><strong>{d.trips}</strong></td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDrivers((prev) => prev.filter((x) => x.id !== d.id));
                          notify(`Driver ${d.name} removed`);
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

        {selected && (
          <div className="card">
            <div className="card-header"><div className="card-title">Driver Details</div></div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="avatar-circle" style={{ width: 48, height: 48, fontSize: 16 }}>{getInitials(selected.name)}</div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{selected.name}</div>
                  <div style={{ fontSize: 12.5, color: '#64748b' }}>{selected.id} • {selected.experience} Exp.</div>
                </div>
              </div>
              <StatusBadge status={selected.status} />
              <div style={{ fontSize: 13.3, display: 'flex', flexDirection: 'column', gap: 7, paddingTop: 6, borderTop: '1px solid #eef2f8' }}>
                <div><strong>License:</strong> {selected.license}</div>
                <div><strong>Operator:</strong> {selected.operator}</div>
                <div><strong>Assigned Bus:</strong> {selected.assignedBus}</div>
                <div><strong>Completed Trips:</strong> {selected.trips} (★ {selected.rating})</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                <button className="btn btn-primary btn-sm" onClick={() => notify(`Reassigned bus for ${selected.name}`)}>
                  Reassign Bus
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => notify(`Calling ${selected.phone}...`)}>
                  <Phone size={14} /> Call Driver
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Driver"
        maxWidth={480}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!form.name) return;
                setDrivers((prev) => [
                  { id: `DRV-${106 + prev.length}`, ...form, trips: 0, rating: 4.5, status: 'Available', joined: '08 Dec 2026' },
                  ...prev,
                ]);
                setModalOpen(false);
                notify(`Driver ${form.name} added`);
              }}
            >
              Save Driver
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Driver Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-field"><label>Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="form-field"><label>License No.</label><input className="form-control" value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value })} /></div>
          <div className="form-field"><label>Operator</label><input className="form-control" value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
