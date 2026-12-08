import React, { useState } from 'react';
import { Building2, Plus, Search, CheckCircle2, Clock, Bus, Trash2, Pencil, Ban, Loader2 } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow, cap } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { operatorsApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';

const EMPTY = { name: '', ownerName: '', phone: '', email: '', city: '', address: '', gstin: '', status: 'active' };
const FIELDS = Object.keys(EMPTY);

export default function Operators() {
  const { notify } = useAdminData();
  const [statusFilter, setStatusFilter] = useState('');
  const list = useServerList(operatorsApi.list, { filters: { status: statusFilter } });
  const [modal, setModal] = useState(null); // null | { id?: string }
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');

  const s = list.summary || { total: 0, active: 0, pending: 0, suspended: 0, fleet: 0 };

  const openAdd = () => { setForm(EMPTY); setFormError(''); setModal({}); };
  const openEdit = (o) => {
    setForm(Object.fromEntries(FIELDS.map((k) => [k, o[k] ?? ''])));
    setFormError('');
    setModal({ id: o._id });
  };

  const save = async () => {
    setSaving(true);
    setFormError('');
    // Send trimmed values; leave out empty optional fields on create.
    const body = {};
    FIELDS.forEach((k) => {
      const v = typeof form[k] === 'string' ? form[k].trim() : form[k];
      if (modal.id || v !== '') body[k] = v;
    });
    try {
      if (modal.id) await operatorsApi.update(modal.id, body);
      else await operatorsApi.create(body);
      notify(modal.id ? `Operator ${body.name} updated` : `Operator ${body.name} added`);
      setModal(null);
      list.reload();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const act = async (o, fn, msg) => {
    setBusyId(o._id);
    setActionError('');
    try {
      await fn();
      notify(msg);
      list.reload();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusyId(null);
    }
  };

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
            <p className="page-subtitle">Partner bus agencies, their fleet, routes and last 30 days revenue.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} />
          <span>Add Operator</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Operators" value={s.total} tone="blue" icon={Building2} />
        <StatCard label="Active Partners" value={s.active} tone="green" icon={CheckCircle2} />
        <StatCard label="Pending Verification" value={s.pending} tone="amber" icon={Clock} />
        <StatCard label="Fleet Managed" value={s.fleet} sub={s.suspended ? `${s.suspended} operator(s) suspended` : undefined} trendPositive={!s.suspended} tone="purple" icon={Bus} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search operator name, owner, city, phone or email..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Agency Name</th>
                <th>Owner &amp; Contact</th>
                <th>Fleet / Routes</th>
                <th>Revenue (30 days)</th>
                <th>GSTIN</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.items.length === 0 && (
                <EmptyRow colSpan={7} loading={list.loading}>
                  {list.search || statusFilter ? 'Koi operator nahi mila.' : 'Abhi koi operator nahi hai. "Add Operator" se pehla operator jodein.'}
                </EmptyRow>
              )}
              {list.items.map((o) => (
                <tr key={o._id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{o.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{o.city || '—'}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.ownerName || '—'}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{[o.phone, o.email].filter(Boolean).join(' • ') || '—'}</div>
                  </td>
                  <td>
                    <strong>{o.stats.buses} Buses</strong> • {o.stats.routes} Routes
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{o.stats.activeBuses} active</div>
                  </td>
                  <td>
                    <strong>{formatINR(Math.round(o.stats.revenue30d))}</strong>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{o.stats.bookings30d} bookings</div>
                  </td>
                  <td style={{ fontSize: 12 }}>{o.gstin || '—'}</td>
                  <td><StatusBadge status={cap(o.status)} /></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === o._id ? (
                        <Loader2 size={15} className="spin" />
                      ) : (
                        <>
                          {o.status !== 'active' && (
                            <button className="tbl-icon-btn success" title={o.status === 'pending' ? 'Approve' : 'Re-activate'}
                              onClick={() => act(o, () => operatorsApi.update(o._id, { status: 'active' }), `${o.name} activated`)}>
                              <CheckCircle2 size={15} />
                            </button>
                          )}
                          {o.status === 'active' && (
                            <button className="tbl-icon-btn danger" title="Suspend"
                              onClick={() => window.confirm(`${o.name} ko suspend karein? Iske buses par nayi booking nahi hogi.`) &&
                                act(o, () => operatorsApi.update(o._id, { status: 'suspended' }), `${o.name} suspended`)}>
                              <Ban size={14} />
                            </button>
                          )}
                          <button className="tbl-icon-btn" title="Edit" onClick={() => openEdit(o)}>
                            <Pencil size={14} />
                          </button>
                          <button className="tbl-icon-btn danger" title="Delete"
                            onClick={() => window.confirm(`${o.name} ko delete karein? Ye wapas nahi hoga.`) &&
                              act(o, () => operatorsApi.remove(o._id), `Operator ${o.name} deleted`)}>
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => !saving && setModal(null)}
        title={modal?.id ? 'Edit Operator' : 'Onboard New Bus Operator'}
        maxWidth={560}
        footer={
          <>
            <button className="btn btn-outline" disabled={saving} onClick={() => setModal(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={saving || !form.name.trim()} onClick={save}>
              {saving && <Loader2 size={15} className="spin" />}
              {modal?.id ? 'Save Changes' : 'Add Operator'}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-field"><label>Agency Name *</label><input className="form-control" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-field"><label>City</label><input className="form-control" maxLength={80} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="form-field"><label>Owner Name</label><input className="form-control" maxLength={100} value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></div>
          <div className="form-field"><label>Phone</label><input className="form-control" maxLength={20} placeholder="+91 98110 45678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="form-field"><label>Email</label><input className="form-control" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="form-field"><label>GSTIN</label><input className="form-control" maxLength={15} value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} /></div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Address</label><input className="form-control" maxLength={300} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div className="form-field">
            <label>Status</label>
            <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="pending">Pending verification</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
        {formError && <div style={{ marginTop: 12 }}><ErrorBox>{formError}</ErrorBox></div>}
      </Modal>
    </div>
  );
}
