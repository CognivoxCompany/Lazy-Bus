import React, { useEffect, useState } from 'react';
import { Plus, Search, CheckCircle2, Clock, Bus, Phone, Trash2, Pencil, Loader2, AlertTriangle, Users } from 'lucide-react';
import { StatCard } from './StatCard';
import { StatusBadge } from './StatusBadge';
import { Modal } from '../common/Modal';
import { Pager, ErrorBox, EmptyRow } from './Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { operatorsApi, busesApi } from '../../api/fleet.api';
import { getInitials } from '../../utils/formatters';
import { fmtDate } from './BookingParts';

const STATUS_LABEL = { active: 'Active', on_leave: 'On Leave', inactive: 'Inactive' };
const LICENSE_BADGE = { valid: ['badge-success', 'Valid'], expiring: ['badge-warning', 'Expiring soon'], expired: ['badge-danger', 'Expired'] };

function StaffForm({ cfg, initial, onClose, onSaved }) {
  const isDriver = cfg.kind === 'driver';
  const [form, setForm] = useState(initial);
  const [operators, setOperators] = useState(null);
  const [buses, setBuses] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    operatorsApi.list({ limit: 100 }).then((r) => {
      setOperators(r.data.items);
      setForm((f) => ({ ...f, operator: f.operator || r.data.items.find((o) => o.status === 'active')?._id || '' }));
    }).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!form.operator) { setBuses([]); return; }
    busesApi.list({ operator: form.operator, limit: 100 }).then((r) => setBuses(r.data.items)).catch((e) => setError(e.message));
  }, [form.operator]);

  const save = async () => {
    setSaving(true);
    setError('');
    const t = (v) => (typeof v === 'string' ? v.trim() : v);
    const body = {
      name: t(form.name), phone: t(form.phone), operator: form.operator, bus: form.bus || null,
      experienceYears: Number(form.experienceYears) || 0, status: form.status,
      email: t(form.email), address: t(form.address), emergencyContact: t(form.emergencyContact), notes: t(form.notes),
      ...(isDriver ? { licenseNo: t(form.licenseNo), licenseExpiry: form.licenseExpiry } : { badgeNo: t(form.badgeNo) }),
    };
    if (!form._id) Object.keys(body).forEach((k) => body[k] === '' && delete body[k]);
    try {
      const r = form._id ? await cfg.api.update(form._id, body) : await cfg.api.create(body);
      onSaved(r.data.item);
    } catch (e) {
      setError(e.message); // already includes field details
    } finally {
      setSaving(false);
    }
  };

  const canSave = !saving && form.name.trim().length >= 2 && form.phone.trim() && form.operator &&
    (!isDriver || (form.licenseNo.trim().length >= 6 && form.licenseExpiry));

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={form._id ? `Edit ${cfg.label}` : `Add New ${cfg.label}`}
      maxWidth={620}
      footer={
        <>
          <button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!canSave} onClick={save}>
            {saving && <Loader2 size={15} className="spin" />} {form._id ? 'Save Changes' : `Add ${cfg.label}`}
          </button>
        </>
      }
    >
      {!operators && !error ? (
        <div style={{ textAlign: 'center', padding: 20 }}><Loader2 size={20} className="spin" /></div>
      ) : (
        <div className="form-grid">
          <div className="form-field"><label>Full Name *</label><input className="form-control" maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
          <div className="form-field"><label>Mobile *</label><input className="form-control" maxLength={20} placeholder="+91 98765 43210" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></div>
          <div className="form-field">
            <label>Operator *</label>
            <select className="form-control" value={form.operator} onChange={(e) => setForm((f) => ({ ...f, operator: e.target.value, bus: '' }))}>
              {operators?.length === 0 && <option value="">Pehle operator add karein</option>}
              {operators?.map((o) => <option key={o._id} value={o._id} disabled={o.status === 'suspended'}>{o.name}{o.status !== 'active' ? ` (${o.status})` : ''}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Assigned Bus</label>
            <select className="form-control" value={form.bus} onChange={(e) => set('bus', e.target.value)} disabled={form.status === 'inactive'}>
              <option value="">— Not assigned —</option>
              {buses.map((b) => <option key={b._id} value={b._id} disabled={b.status === 'inactive'}>{b.regNo} — {b.name}{b.status !== 'active' ? ` (${b.status})` : ''}</option>)}
            </select>
          </div>
          {isDriver ? (
            <>
              <div className="form-field"><label>Driving Licence No. *</label><input className="form-control" maxLength={20} placeholder="UP16 20190012345" value={form.licenseNo} onChange={(e) => set('licenseNo', e.target.value.toUpperCase())} /></div>
              <div className="form-field"><label>Licence Valid Till *</label><input type="date" className="form-control" value={form.licenseExpiry} onChange={(e) => set('licenseExpiry', e.target.value)} /></div>
            </>
          ) : (
            <div className="form-field"><label>Badge No.</label><input className="form-control" maxLength={20} value={form.badgeNo} onChange={(e) => set('badgeNo', e.target.value.toUpperCase())} /></div>
          )}
          <div className="form-field"><label>Experience (years)</label><input type="number" min={0} max={50} className="form-control" value={form.experienceYears} onChange={(e) => set('experienceYears', e.target.value)} /></div>
          <div className="form-field"><label>Email</label><input className="form-control" maxLength={254} value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
          <div className="form-field"><label>Emergency Contact</label><input className="form-control" maxLength={100} placeholder="Naam + mobile" value={form.emergencyContact} onChange={(e) => set('emergencyContact', e.target.value)} /></div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Address</label><input className="form-control" maxLength={300} value={form.address} onChange={(e) => set('address', e.target.value)} /></div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}><label>Notes</label><input className="form-control" maxLength={500} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></div>
          <div className="form-field">
            <label>Status</label>
            <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="active">Active</option>
              <option value="on_leave">On Leave</option>
              <option value="inactive">Inactive (bus se hata dega)</option>
            </select>
          </div>
        </div>
      )}
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

/** Shared page for drivers and conductors. cfg: { kind, label, plural, icon, api } */
export function StaffPage({ cfg }) {
  const isDriver = cfg.kind === 'driver';
  const { notify } = useAdminData();
  const [status, setStatus] = useState('');
  const [assigned, setAssigned] = useState('');
  const [license, setLicense] = useState('');
  const list = useServerList(cfg.api.list, { filters: { status, assigned, ...(isDriver && { license }) } });
  const [selectedId, setSelectedId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const s = list.summary || {};
  const selected = list.items.find((x) => x._id === selectedId) || list.items[0];
  const Icon = cfg.icon;

  const blank = {
    name: '', phone: '', email: '', operator: '', bus: '', licenseNo: '', licenseExpiry: '', badgeNo: '',
    experienceYears: 0, address: '', emergencyContact: '', notes: '', status: 'active',
  };
  const toForm = (p) => ({
    ...blank, ...Object.fromEntries(Object.keys(blank).map((k) => [k, p[k] ?? blank[k]])),
    _id: p._id, operator: p.operator?._id || '', bus: p.bus?._id || '',
  });

  const remove = async (p) => {
    if (!window.confirm(`${p.name} ko delete karein? Ye wapas nahi hoga.`)) return;
    setBusyId(p._id);
    setActionError('');
    try {
      await cfg.api.remove(p._id);
      notify(`${cfg.label} ${p.name} removed`);
      list.reload();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="breadcrumb-row"><span>Operators</span><span>&gt;</span><strong>{cfg.label} Management</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Icon size={22} /></div>
          <div>
            <h1 className="page-title">{cfg.label} Management</h1>
            <p className="page-subtitle">
              {isDriver ? 'Drivers, unka licence aur expiry, operator aur kaunsi bus chalate hain.' : 'Conductors, badge number, operator aur kaunsi bus par duty hai.'}
            </p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing(blank)}><Plus size={16} /><span>Add New {cfg.label}</span></button>
      </div>

      <div className="kpi-grid">
        <StatCard label={`Total ${cfg.plural}`} value={s.total ?? '—'} tone="blue" icon={Users} />
        <StatCard label="Active" value={s.active ?? '—'} sub={s.unassigned ? `${s.unassigned} without a bus` : undefined} trendPositive={!s.unassigned} tone="green" icon={CheckCircle2} />
        <StatCard label="On Leave" value={s.on_leave ?? '—'} tone="amber" icon={Clock} />
        {isDriver ? (
          <StatCard label="Licence Alerts" value={(s.licenseExpired || 0) + (s.licenseExpiring || 0)}
            sub={`${s.licenseExpired || 0} expired • ${s.licenseExpiring || 0} in 30 days`} trendPositive={!(s.licenseExpired || s.licenseExpiring)} tone="red" icon={AlertTriangle} />
        ) : (
          <StatCard label="Not on a bus" value={s.unassigned ?? '—'} tone="purple" icon={Bus} />
        )}
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="split-grid-main">
        <div className="card">
          <div className="card-body" style={{ paddingBottom: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="filter-input-wrap" style={{ flex: 1, minWidth: 220 }}>
              <Search size={16} color="#64748b" />
              <input placeholder={`Search name, mobile${isDriver ? ', licence no.' : ', badge no.'}...`} value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
            </div>
            <select className="filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="on_leave">On Leave</option>
              <option value="inactive">Inactive</option>
            </select>
            <select className="filter-select" value={assigned} onChange={(e) => setAssigned(e.target.value)}>
              <option value="">Any bus</option>
              <option value="yes">Assigned to a bus</option>
              <option value="no">Not assigned</option>
            </select>
            {isDriver && (
              <select className="filter-select" value={license} onChange={(e) => setLicense(e.target.value)}>
                <option value="">Any licence</option>
                <option value="expiring">Expiring in 30 days</option>
                <option value="expired">Expired</option>
              </select>
            )}
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>{cfg.label}</th><th>{isDriver ? 'Licence' : 'Badge No.'}</th><th>Operator &amp; Bus</th><th>Departures / week</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {list.items.length === 0 && (
                  <EmptyRow colSpan={6} loading={list.loading}>
                    {list.search || status || assigned || license ? `Koi ${cfg.label.toLowerCase()} nahi mila.` : `Abhi koi ${cfg.label.toLowerCase()} nahi hai. "Add New ${cfg.label}" se jodiye.`}
                  </EmptyRow>
                )}
                {list.items.map((p) => (
                  <tr key={p._id} className={selected?._id === p._id ? 'selected-row' : ''} style={{ cursor: 'pointer' }} onClick={() => setSelectedId(p._id)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar-circle">{getInitials(p.name)}</div>
                        <div>
                          <div style={{ fontWeight: 700 }}>{p.name}</div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>{p.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {isDriver ? (
                        <>
                          <strong>{p.licenseNo}</strong>
                          <div style={{ fontSize: 11.5 }}>
                            <span className={`status-badge ${LICENSE_BADGE[p.licenseState]?.[0] || 'badge-neutral'}`} style={{ padding: '1px 7px' }}>
                              {LICENSE_BADGE[p.licenseState]?.[1]}
                            </span>{' '}
                            <span style={{ color: '#64748b' }}>{fmtDate(p.licenseExpiry)}</span>
                          </div>
                        </>
                      ) : <strong>{p.badgeNo || '—'}</strong>}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.operator?.name}</div>
                      <div style={{ fontSize: 11.5, color: p.bus ? '#64748b' : '#d97706' }}>{p.bus ? `${p.bus.regNo} • ${p.bus.name}` : 'No bus assigned'}</div>
                    </td>
                    <td><strong>{p.stats.departuresPerWeek}</strong>{p.bus && <div style={{ fontSize: 11.5, color: '#64748b' }}>{p.stats.schedules} schedule(s)</div>}</td>
                    <td><StatusBadge status={STATUS_LABEL[p.status]} /></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="action-btn-group">
                        {busyId === p._id ? <Loader2 size={15} className="spin" /> : (
                          <>
                            <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing(toForm(p))}><Pencil size={14} /></button>
                            <button className="tbl-icon-btn danger" title="Delete" onClick={() => remove(p)}><Trash2 size={14} /></button>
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

        {selected && (
          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="card-header"><div className="card-title">{cfg.label} Details</div></div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="avatar-circle" style={{ width: 48, height: 48, fontSize: 16 }}>{getInitials(selected.name)}</div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{selected.name}</div>
                  <div style={{ fontSize: 12.5, color: '#64748b' }}>{selected.experienceYears} yrs experience • since {fmtDate(selected.createdAt?.slice(0, 10))}</div>
                </div>
              </div>
              <StatusBadge status={STATUS_LABEL[selected.status]} />
              <div style={{ fontSize: 13.3, display: 'flex', flexDirection: 'column', gap: 7, paddingTop: 6, borderTop: '1px solid #eef2f8' }}>
                {isDriver ? (
                  <div>
                    <strong>Licence:</strong> {selected.licenseNo} (till {fmtDate(selected.licenseExpiry)})
                    {selected.licenseState !== 'valid' && <span style={{ color: selected.licenseState === 'expired' ? '#e11d48' : '#d97706', fontWeight: 700 }}> — {LICENSE_BADGE[selected.licenseState]?.[1]}</span>}
                  </div>
                ) : <div><strong>Badge:</strong> {selected.badgeNo || '—'}</div>}
                <div><strong>Operator:</strong> {selected.operator?.name}</div>
                <div><strong>Bus:</strong> {selected.bus ? `${selected.bus.regNo} — ${selected.bus.name} (${selected.bus.type})` : 'Not assigned'}</div>
                <div><strong>Departures / week:</strong> {selected.stats.departuresPerWeek}</div>
                <div><strong>Email:</strong> {selected.email || '—'}</div>
                <div><strong>Emergency:</strong> {selected.emergencyContact || '—'}</div>
                <div><strong>Address:</strong> {selected.address || '—'}</div>
                {selected.notes && <div><strong>Notes:</strong> {selected.notes}</div>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                <button className="btn btn-primary btn-sm" onClick={() => setEditing(toForm(selected))}>Edit / Reassign Bus</button>
                <a className="btn btn-outline btn-sm" href={`tel:${selected.phone.replace(/[^\d+]/g, '')}`}><Phone size={14} /> Call {selected.phone}</a>
              </div>
            </div>
          </div>
        )}
      </div>

      {editing && (
        <StaffForm
          cfg={cfg}
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={(item) => {
            notify(editing._id ? `${cfg.label} ${item.name} updated` : `${cfg.label} ${item.name} added`);
            setEditing(null);
            setSelectedId(item._id);
            list.reload();
          }}
        />
      )}
    </div>
  );
}

