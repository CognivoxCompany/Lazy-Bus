import React, { useState } from 'react';
import { CalendarClock, Plus, Search, CheckCircle2, PauseCircle, Trash2 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

export default function Schedules() {
  const { schedules, setSchedules, notify } = useAdminData();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ route: 'Delhi → Jaipur', operator: 'RS Travels', bus: 'Volvo AC (UP-16-AC-1123)', departure: '09:00 PM', arrival: '02:30 AM', fare: 849 });

  const filtered = schedules.filter(
    (s) =>
      s.route.toLowerCase().includes(query.toLowerCase()) ||
      s.operator.toLowerCase().includes(query.toLowerCase()) ||
      s.id.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Routes</span><span>&gt;</span><strong>Schedule Management</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><CalendarClock size={22} /></div>
          <div>
            <h1 className="page-title">Schedule Management</h1>
            <p className="page-subtitle">Manage daily bus departure/arrival timings and operating frequencies.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          <span>Add Schedule</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Schedules" value={schedules.length + 812} tone="blue" icon={CalendarClock} />
        <StatCard label="Active Schedules" value={schedules.filter((s) => s.status === 'Active').length + 770} tone="green" icon={CheckCircle2} />
        <StatCard label="Inactive Schedules" value={schedules.filter((s) => s.status !== 'Active').length + 42} tone="amber" icon={PauseCircle} />
      </div>

      <div className="split-grid-main">
        <div className="card">
          <div className="card-body" style={{ paddingBottom: 10 }}>
            <div className="filter-input-wrap">
              <Search size={16} color="#64748b" />
              <input placeholder="Search by route, schedule ID or operator..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Schedule ID</th>
                  <th>Route &amp; Bus</th>
                  <th>Departure → Arrival</th>
                  <th>Frequency</th>
                  <th>Fare</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td><strong style={{ color: '#1458e8' }}>{s.id}</strong></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.route}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{s.operator} • {s.bus}</div>
                    </td>
                    <td><strong>{s.departure}</strong> → {s.arrival}</td>
                    <td>{s.days.join(', ')}</td>
                    <td><strong>{formatINR(s.fare)}</strong></td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <button
                        className="tbl-icon-btn danger"
                        onClick={() => {
                          setSchedules((prev) => prev.filter((x) => x.id !== s.id));
                          notify(`Schedule ${s.id} deleted`);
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
          <div className="card-header"><div className="card-title">Schedule Insights</div></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11, fontSize: 13.3 }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#f0f6ff' }}>
              <div style={{ fontWeight: 700, color: '#1d4ed8' }}>Peak Departure Window</div>
              <div style={{ color: '#475569', marginTop: 3 }}>07:30 PM – 10:30 PM (64% daily departures)</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf3' }}>
              <div style={{ fontWeight: 700, color: '#15803d' }}>On-Time Performance</div>
              <div style={{ color: '#475569', marginTop: 3 }}>94.6% average adherence across top corridors</div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Bus Schedule"
        maxWidth={500}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                setSchedules((prev) => [
                  { id: `SCH-00${prev.length + 1}`, ...form, days: ['Daily'], status: 'Active' },
                  ...prev,
                ]);
                setModalOpen(false);
                notify('New schedule published');
              }}
            >
              Publish Schedule
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Route</label><input className="form-control" value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value })} /></div>
          <div className="form-field"><label>Operator</label><input className="form-control" value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })} /></div>
          <div className="form-field"><label>Departure Time</label><input className="form-control" value={form.departure} onChange={(e) => setForm({ ...form, departure: e.target.value })} /></div>
          <div className="form-field"><label>Arrival Time</label><input className="form-control" value={form.arrival} onChange={(e) => setForm({ ...form, arrival: e.target.value })} /></div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Base Fare (₹)</label><input type="number" className="form-control" value={form.fare} onChange={(e) => setForm({ ...form, fare: Number(e.target.value) })} /></div>
        </div>
      </Modal>
    </div>
  );
}
