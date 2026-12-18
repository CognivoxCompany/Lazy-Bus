import React, { useEffect, useState } from 'react';
import { MapPin, Plus, Search, Trash2, Eye, Pencil, CheckCircle2, PauseCircle, Bus, Clock, Navigation, Loader2, ArrowUp, ArrowDown, X } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow, cap } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { routesApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';

export const fmtDuration = (min) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
};
const KIND_LABEL = { boarding: 'Boarding', dropping: 'Dropping', both: 'Boarding & Dropping' };
const KIND_HINT = { boarding: 'Customer yahan se bus pakad sakta hai', dropping: 'Customer yahan utar sakta hai', both: 'Yahan chadh bhi sakte hain aur utar bhi sakte hain' };
const STOP_COLS = '22px minmax(0,1.5fr) minmax(0,1fr) 104px 128px 92px 104px';
// Form row ⇄ API stop: time is kept as hours + minutes after departure, fare in ₹ from the first stop.
const stopToForm = (st) => ({
  name: st.name, city: st.city || '', type: st.type,
  h: String(Math.floor((st.offsetMinutes || 0) / 60)), m: String((st.offsetMinutes || 0) % 60), fare: st.fare === undefined || st.fare === null ? '' : String(st.fare),
});
const stopMinutes = (s) => Number(s.h || 0) * 60 + Number(s.m || 0);
const filled = (v) => String(v ?? '').trim() !== '';
const EMPTY_ROUTE = { code: '', fromCity: '', toCity: '', distanceKm: '', hours: '', minutes: '0', status: 'active', stops: [] };

/* ============================ STOPS (stations / points) ============================ */
function StopsView({ mode }) {
  const isPoints = mode === 'points';
  const [kind, setKind] = useState('all');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      routesApi.stops({ search, kind }).then((r) => { setData(r.data); setError(''); }).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [search, kind]);

  const s = data?.summary || {};
  return (
    <div>
      <div className="breadcrumb-row">
        <span>Routes</span><span>&gt;</span><strong>{isPoints ? 'Boarding & Dropping Points' : 'Route Stations'}</strong>
      </div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon">{isPoints ? <Navigation size={22} /> : <MapPin size={22} />}</div>
          <div>
            <h1 className="page-title">{isPoints ? 'Boarding & Dropping Points' : 'Route Stations'}</h1>
            <p className="page-subtitle">Saare routes ke stops yahan ek jagah dikhte hain. Stop jodne ya badalne ke liye route edit karein.</p>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label={isPoints ? 'Total Points' : 'Total Stations'} value={s.total ?? '—'} tone="blue" icon={MapPin} />
        <StatCard label="Boarding Points" value={s.boarding ?? '—'} tone="green" icon={Navigation} />
        <StatCard label="Dropping Points" value={s.dropping ?? '—'} tone="amber" icon={MapPin} />
        <StatCard label={isPoints ? 'Cities' : 'Routes with Stops'} value={(isPoints ? s.cities : s.routesWithStops) ?? '—'} tone="purple" icon={Bus} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search stop or city..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="all">All Types</option>
          <option value="boarding">Boarding</option>
          <option value="dropping">Dropping</option>
        </select>
      </div>

      <ErrorBox>{error}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>#</th><th>Stop Name</th><th>City</th><th>Type</th><th>Used in Routes</th><th>Routes</th></tr>
            </thead>
            <tbody>
              {(!data || data.items.length === 0) && (
                <EmptyRow colSpan={6} loading={!data && !error}>Koi stop nahi mila. Route banate waqt stops jodein.</EmptyRow>
              )}
              {data?.items.map((st, i) => (
                <tr key={`${st.name}|${st.city}`}>
                  <td>{i + 1}</td>
                  <td><strong>{st.name}</strong></td>
                  <td>{st.city || '—'}</td>
                  <td><span className={`status-badge ${st.kind === 'dropping' ? 'badge-warning' : st.kind === 'boarding' ? 'badge-success' : 'badge-info'}`}>{KIND_LABEL[st.kind]}</span></td>
                  <td><strong>{st.routes.length}</strong> <span style={{ fontSize: 11.5, color: '#64748b' }}>({st.activeRoutes} active)</span></td>
                  <td style={{ fontSize: 12 }}>{st.routes.slice(0, 4).map((r) => r.code).join(', ')}{st.routes.length > 4 ? ` +${st.routes.length - 4}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================ ROUTE FORM ============================ */
function RouteForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const duration = Number(form.hours || 0) * 60 + Number(form.minutes || 0);

  const setStop = (i, k, v) => set('stops', form.stops.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const addStop = () => {
    const first = form.stops.length === 0;
    set('stops', [...form.stops, { name: '', city: '', type: 'both', h: first ? '0' : '', m: first ? '0' : '', fare: first ? '0' : '' }]);
  };
  const moveStop = (i, d) => {
    const next = [...form.stops];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set('stops', next);
  };

  const autoCode = () => {
    if (form.code || !form.fromCity || !form.toCity) return;
    const c = (s) => s.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
    set('code', `${c(form.fromCity)}-${c(form.toCity)}`);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      code: form.code.trim(),
      fromCity: form.fromCity.trim(),
      toCity: form.toCity.trim(),
      distanceKm: Number(form.distanceKm),
      durationMinutes: duration,
      status: form.status,
      stops: form.stops.map((s, i) => ({
        name: s.name.trim(), city: s.city.trim(), type: s.type,
        offsetMinutes: i === 0 ? 0 : stopMinutes(s), fare: i === 0 ? 0 : Number(s.fare) || 0,
      })),
    };
    try {
      const r = form._id ? await routesApi.update(form._id, body) : await routesApi.create(body);
      onSaved(r.data.item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Every stop needs a name, a time and a fare (the first stop is always 0 h 0 min, ₹0).
  const stopsDone = form.stops.every((s, i) => s.name.trim() && (i === 0 || ((filled(s.h) || filled(s.m)) && filled(s.fare))));
  const canSave = !saving && form.code.trim() && form.fromCity.trim() && form.toCity.trim() && Number(form.distanceKm) > 0 && duration >= 10 && stopsDone;

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={form._id ? `Edit Route ${initial.code}` : 'Add New Route'}
      maxWidth={860}
      footer={
        <>
          <button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!canSave} onClick={save}>
            {saving && <Loader2 size={15} className="spin" />} Save Route
          </button>
        </>
      }
    >
      <div className="form-grid">
        <div className="form-field"><label>Source City *</label><input className="form-control" maxLength={80} value={form.fromCity} onChange={(e) => set('fromCity', e.target.value)} onBlur={autoCode} /></div>
        <div className="form-field"><label>Destination City *</label><input className="form-control" maxLength={80} value={form.toCity} onChange={(e) => set('toCity', e.target.value)} onBlur={autoCode} /></div>
        <div className="form-field"><label>Route Code *</label><input className="form-control" maxLength={20} placeholder="DEL-JAI" value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} /></div>
        <div className="form-field"><label>Distance (km) *</label><input type="number" min={1} className="form-control" value={form.distanceKm} onChange={(e) => set('distanceKm', e.target.value)} /></div>
        <div className="form-field">
          <label>Journey Duration *</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="number" min={0} className="form-control" style={{ width: '50%' }} placeholder="hours" value={form.hours} onChange={(e) => set('hours', e.target.value)} />
            <input type="number" min={0} max={59} className="form-control" style={{ width: '50%' }} placeholder="min" value={form.minutes} onChange={(e) => set('minutes', e.target.value)} />
          </div>
        </div>
        <div className="form-field">
          <label>Status</label>
          <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div style={{ marginTop: 20, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Stops (boarding / dropping points)</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
            Wo jagah jahan bus rukti hai. Customer booking ke waqt inhi me se apna boarding aur dropping point chunta hai.
          </div>
        </div>
        <button className="btn btn-outline btn-sm" style={{ flexShrink: 0 }} disabled={form.stops.length >= 40} onClick={addStop}><Plus size={14} /> Add Stop</button>
      </div>

      <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12, color: '#475569', lineHeight: 1.6 }}>
        <div><strong>Kram:</strong> stops ko safar ke kram me rakhein — pehla stop source city ka, aakhri destination ka. Kram badalne ke liye ↑ ↓ use karein.</div>
        <div>
          <strong>Type:</strong>{' '}
          <span className="status-badge badge-success" style={{ fontSize: 10.5 }}>Boarding</span> sirf yahan se bus me chadh sakte hain ·{' '}
          <span className="status-badge badge-warning" style={{ fontSize: 10.5 }}>Dropping</span> sirf yahan utar sakte hain ·{' '}
          <span className="status-badge badge-info" style={{ fontSize: 10.5 }}>Both</span> beech ke stop, chadhna aur utarna dono
        </div>
        <div><strong>Time:</strong> departure ke kitne ghante aur minute baad bus us stop par pahunchti hai. Pehla stop 0 h 0 min, aakhri stop journey duration ({fmtDuration(duration)}) se zyada nahi. Example: departure 22:00 aur 2 h 30 min → bus 00:30 par pahunchegi.</div>
        <div><strong>Fare:</strong> pehle stop se is stop tak ka kiraya (₹). Pehla stop ₹0. Customer ka kiraya = utarne wale stop ka fare − chadhne wale stop ka fare. Example: Laukaha ₹0, Khutauna ₹50, Delhi ₹1200 → Khutauna se Delhi ₹1150. Aakhri stop ka fare schedule ke kiraye ke barabar rakhein; schedule ka kiraya alag ho to isi anupaat me ghatega-badhega (sleeper ka bhi).</div>
      </div>

      {form.stops.length === 0 && (
        <div style={{ marginTop: 10, padding: 14, textAlign: 'center', fontSize: 12.5, color: '#94a3b8', border: '1px dashed #cbd5e1', borderRadius: 10 }}>
          Abhi koi stop nahi. Kam se kam ek boarding aur ek dropping point jodein, warna customer ko sirf city naam dikhega.
        </div>
      )}
      {form.stops.length > 0 && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: STOP_COLS, gap: 8, fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.3 }}>
            <span style={{ textAlign: 'center' }}>#</span><span>Stop / Landmark *</span><span>City</span><span>Type</span><span>Time (h : min) *</span><span>Fare ₹ *</span><span />
          </div>
          {form.stops.map((s, i) => {
            const off = i === 0 ? 0 : stopMinutes(s);
            const prev = i > 0 ? (i === 1 ? 0 : stopMinutes(form.stops[i - 1])) : null;
            const fare = Number(s.fare) || 0;
            const prevFare = i > 1 ? Number(form.stops[i - 1].fare) || 0 : 0;
            const warn = off > duration ? 'Journey duration se zyada'
              : prev !== null && off < prev ? 'Pichhle stop se pehle ka time'
              : i > 0 && filled(s.fare) && fare < prevFare ? 'Fare pichhle stop se kam hai (fare pehle stop se ginte hain)'
              : i > 0 && !(filled(s.h) || filled(s.m)) ? 'Time bharein'
              : i > 0 && !filled(s.fare) ? 'Fare bharein'
              : i === 0 && s.type === 'dropping' ? 'Pehla stop dropping nahi hona chahiye'
              : i === form.stops.length - 1 && form.stops.length > 1 && s.type === 'boarding' ? 'Aakhri stop boarding nahi hona chahiye'
              : '';
            return (
              <div key={i}>
                <div style={{ display: 'grid', gridTemplateColumns: STOP_COLS, gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#64748b', textAlign: 'center' }}>{i + 1}</span>
                  <input className="form-control" maxLength={120} placeholder="e.g. Kashmere Gate ISBT" value={s.name} onChange={(e) => setStop(i, 'name', e.target.value)} />
                  <input className="form-control" maxLength={80} placeholder="e.g. Delhi" value={s.city} onChange={(e) => setStop(i, 'city', e.target.value)} />
                  <select className="form-control" value={s.type} onChange={(e) => setStop(i, 'type', e.target.value)}>
                    <option value="boarding">Boarding</option>
                    <option value="dropping">Dropping</option>
                    <option value="both">Both</option>
                  </select>
                  <div style={{ display: 'flex', gap: 4 }} title="Departure ke kitne ghante : minute baad">
                    <input type="number" min={0} className="form-control" placeholder="h" disabled={i === 0} value={i === 0 ? '0' : s.h} onChange={(e) => setStop(i, 'h', e.target.value)} />
                    <input type="number" min={0} max={59} className="form-control" placeholder="min" disabled={i === 0} value={i === 0 ? '0' : s.m} onChange={(e) => setStop(i, 'm', e.target.value)} />
                  </div>
                  <input type="number" min={0} className="form-control" placeholder="₹" title="Pehle stop se yahan tak ka kiraya" disabled={i === 0} value={i === 0 ? '0' : s.fare} onChange={(e) => setStop(i, 'fare', e.target.value)} />
                  <div className="action-btn-group" style={{ flexWrap: 'nowrap' }}>
                    <button className="tbl-icon-btn" disabled={i === 0} onClick={() => moveStop(i, -1)} title="Move up"><ArrowUp size={13} /></button>
                    <button className="tbl-icon-btn" disabled={i === form.stops.length - 1} onClick={() => moveStop(i, 1)} title="Move down"><ArrowDown size={13} /></button>
                    <button className="tbl-icon-btn danger" onClick={() => set('stops', form.stops.filter((_, j) => j !== i))} title="Remove"><X size={13} /></button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: STOP_COLS, gap: 8, fontSize: 11, marginTop: 2 }}>
                  <span /><span style={{ gridColumn: '2 / 5', color: warn ? '#dc2626' : '#94a3b8' }}>{warn || (i === 0 ? 'Bus yahin se chalti hai: time 0, fare ₹0' : KIND_HINT[s.type])}</span>
                  <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}><Clock size={10} style={{ verticalAlign: -1 }} /> +{fmtDuration(off)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

/* ============================ ROUTE LIST ============================ */
function RouteList() {
  const { notify } = useAdminData();
  const [statusFilter, setStatusFilter] = useState('');
  const list = useServerList(routesApi.list, { filters: { status: statusFilter } });
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const s = list.summary || { total: 0, active: 0, inactive: 0, busesOnRoutes: 0 };

  const toForm = (r) => ({
    _id: r._id, code: r.code, fromCity: r.fromCity, toCity: r.toCity, distanceKm: r.distanceKm,
    hours: String(Math.floor(r.durationMinutes / 60)), minutes: String(r.durationMinutes % 60), status: r.status,
    stops: (r.stops || []).map(stopToForm),
  });

  const remove = async (r) => {
    if (!window.confirm(`Route ${r.code} ko delete karein? Ye wapas nahi hoga.`)) return;
    setBusyId(r._id);
    setActionError('');
    try {
      await routesApi.remove(r._id);
      notify(`Route ${r.code} deleted`);
      list.reload();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="breadcrumb-row"><span>Routes</span><span>&gt;</span><strong>All Routes</strong></div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><MapPin size={22} /></div>
          <div>
            <h1 className="page-title">Routes Management</h1>
            <p className="page-subtitle">Routes, stops, distance aur duration. Kiraya schedule me tay hota hai.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing(EMPTY_ROUTE)}>
          <Plus size={16} />
          <span>Add New Route</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Routes" value={s.total} tone="blue" icon={MapPin} />
        <StatCard label="Active Routes" value={s.active} tone="green" icon={CheckCircle2} />
        <StatCard label="Inactive Routes" value={s.inactive} tone="amber" icon={PauseCircle} />
        <StatCard label="Buses on Routes" value={s.busesOnRoutes} sub="active schedules" tone="purple" icon={Bus} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search city, route code or stop..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Route (From → To)</th>
                <th>Route Code</th>
                <th>Distance</th>
                <th>Est. Duration</th>
                <th>Buses / Schedules</th>
                <th>Min. Fare</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.items.length === 0 && (
                <EmptyRow colSpan={8} loading={list.loading}>
                  {list.search || statusFilter ? 'Koi route nahi mila.' : 'Abhi koi route nahi hai. "Add New Route" se pehla route jodein.'}
                </EmptyRow>
              )}
              {list.items.map((r) => (
                <tr key={r._id}>
                  <td>
                    <strong>{r.fromCity} → {r.toCity}</strong>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{r.stops.length} stops</div>
                  </td>
                  <td><span className="status-badge badge-info">{r.code}</span></td>
                  <td>{r.distanceKm} km</td>
                  <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={13} />{fmtDuration(r.durationMinutes)}</span></td>
                  <td><strong>{r.stats.buses}</strong> / {r.stats.schedules}</td>
                  <td><strong>{r.stats.minFare != null ? formatINR(r.stats.minFare) : '—'}</strong></td>
                  <td><StatusBadge status={cap(r.status)} /></td>
                  <td>
                    <div className="action-btn-group">
                      {busyId === r._id ? <Loader2 size={15} className="spin" /> : (
                        <>
                          <button className="tbl-icon-btn" title="View Stops" onClick={() => setPreview(r)}><Eye size={14} /></button>
                          <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing(toForm(r))}><Pencil size={14} /></button>
                          <button className="tbl-icon-btn danger" title="Delete" onClick={() => remove(r)}><Trash2 size={14} /></button>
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

      {editing && (
        <RouteForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={(r) => {
            notify(`Route ${r.code} saved`);
            setEditing(null);
            list.reload();
          }}
        />
      )}

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview ? `${preview.fromCity} → ${preview.toCity} (${preview.code})` : ''} subtitle={preview ? `${preview.distanceKm} km • ${fmtDuration(preview.durationMinutes)}` : ''} maxWidth={520}>
        {preview && (preview.stops.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: 13 }}>Is route par koi stop nahi hai. Booking me boarding = {preview.fromCity}, dropping = {preview.toCity} hoga.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {preview.stops.map((st, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 10, border: '1px solid #e5ecf6' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{i + 1}. {st.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{st.city || '—'} • {KIND_LABEL[st.type]}</div>
                </div>
                <span style={{ display: 'flex', gap: 6 }}>
                  <span className="status-badge badge-neutral">+{fmtDuration(st.offsetMinutes)}</span>
                  <span className="status-badge badge-info">₹{st.fare || 0}</span>
                </span>
              </div>
            ))}
          </div>
        ))}
      </Modal>
    </div>
  );
}

export default function RoutesPage({ mode = 'list' }) {
  if (mode === 'stations' || mode === 'points') return <StopsView mode={mode} />;
  return <RouteList />;
}
