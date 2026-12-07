import React, { useState } from 'react';
import { Users, Plus, Search, CheckCircle2, Bus, Clock, Phone, Trash2 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { getInitials } from '../../utils/formatters';

export default function Conductors() {
  const { conductors, setConductors, notify } = useAdminData();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(conductors[0]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', badgeNo: '', operator: 'RS Travels', assignedBus: 'UP-16-AC-1123', experience: '4 Years' });

  const filtered = conductors.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.badgeNo.toLowerCase().includes(query.toLowerCase()) ||
      c.operator.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Operators</span><span>&gt;</span><strong>Conductor Management</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Users size={22} /></div>
          <div>
            <h1 className="page-title">Conductor Management</h1>
            <p className="page-subtitle">Manage onboard conductors, badge IDs, bus assignments and schedules.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          <span>Add New Conductor</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Conductors" value={conductors.length + 114} tone="blue" icon={Users} />
        <StatCard label="Active On Duty" value={conductors.filter((c) => c.status === 'On Duty').length + 90} tone="green" icon={CheckCircle2} />
        <StatCard label="Available" value={conductors.filter((c) => c.status === 'Available').length + 14} tone="cyan" icon={Bus} />
        <StatCard label="On Leave" value={conductors.filter((c) => c.status === 'On Leave').length + 11} tone="amber" icon={Clock} />
      </div>

      <div className="split-grid-main">
        <div className="card">
          <div className="card-body" style={{ paddingBottom: 10 }}>
            <div className="filter-input-wrap">
              <Search size={16} color="#64748b" />
              <input placeholder="Search by conductor name, badge ID, or operator..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Conductor</th>
                  <th>Badge ID</th>
                  <th>Operator &amp; Bus</th>
                  <th>Trips</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className={selected?.id === c.id ? 'selected-row' : ''}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelected(c)}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar-circle">{getInitials(c.name)}</div>
                        <div>
                          <div style={{ fontWeight: 700 }}>{c.name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>{c.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td><strong>{c.badgeNo}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.operator}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{c.assignedBus}</div>
                    </td>
                    <td><strong>{c.trips}</strong></td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConductors((prev) => prev.filter((x) => x.id !== c.id));
                          notify(`Removed conductor ${c.name}`);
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
            <div className="card-header"><div className="card-title">Conductor Details</div></div>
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
                <div><strong>Badge ID:</strong> {selected.badgeNo}</div>
                <div><strong>Operator:</strong> {selected.operator}</div>
                <div><strong>Assigned Bus:</strong> {selected.assignedBus}</div>
                <div><strong>Total Trips:</strong> {selected.trips} (★ {selected.rating})</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                <button className="btn btn-primary btn-sm" onClick={() => notify(`Assigned bus updated for ${selected.name}`)}>
                  Assign / Change Bus
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => notify(`Calling ${selected.phone}...`)}>
                  <Phone size={14} /> Call Conductor
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Conductor"
        maxWidth={480}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (!form.name) return;
                setConductors((prev) => [
                  { id: `CND-${205 + prev.length}`, ...form, trips: 0, rating: 4.5, status: 'Available' },
                  ...prev,
                ]);
                setModalOpen(false);
                notify(`Conductor ${form.name} added`);
              }}
            >
              Save Conductor
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-field"><label>Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="form-field"><label>Badge No.</label><input className="form-control" value={form.badgeNo} onChange={(e) => setForm({ ...form, badgeNo: e.target.value })} /></div>
          <div className="form-field"><label>Operator</label><input className="form-control" value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
