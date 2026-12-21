import React, { useEffect, useState } from 'react';
import { CalendarClock, Plus, Search, CheckCircle2, PauseCircle, Trash2, Pencil, Loader2, PlayCircle, AlertTriangle } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { Pager, ErrorBox, EmptyRow, cap } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { schedulesApi, routesApi, busesApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';
import { clockMin, minClock, to12 } from './Routes';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const daysLabel = (d) => (d.length === 7 ? 'Daily' : d.length === 5 && [1, 2, 3, 4, 5].every((x) => d.includes(x)) ? 'Weekdays' : d.map((x) => DAYS[x]).join(', '));
const to12h = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const EMPTY = { route: '', bus: '', departureTime: '21:00', days: [0, 1, 2, 3, 4, 5, 6], baseFare: '', sleeperFare: '', validFrom: '', validTo: '', offDates: [], status: 'active' };
const isMixedType = (t) => /Seater \+ Sleeper/.test(t || '');

/** Same bus on the road twice at once: other schedules (with the clashing days) and/or its own next trip. */
function BusClashNote({ warning, compact = false }) {
  if (!warning || (!warning.self && !warning.clashes?.length)) return null;
  const lines = [];
  if (warning.self) lines.push('Pichhli trip khatam hone se pehle hi agli trip ka samay aa jata hai (safar lamba hai). Is route ko roz chalane ke liye ek se zyada bus chahiye.');
  (warning.clashes || []).forEach((c) => {
    const where = c.route ? `${c.route.fromCity} → ${c.route.toCity} (${c.route.code})` : 'Doosra schedule';
    lines.push(`${where} ${to12h(c.departureTime)} wale schedule par bhi yahi bus hai — ${c.days.length === 7 ? 'roz' : c.days.map((d) => DAYS[d]).join(', ')} dono trips ek saath chalengi.`);
  });
  if (compact) {
    return (
      <div style={{ fontSize: 11, color: '#b45309', display: 'flex', gap: 4, alignItems: 'center', marginTop: 2 }} title={lines.join('\n')}>
        <AlertTriangle size={12} /> Bus double lagi hai{warning.clashes?.length ? ` (${warning.clashes.map((c) => c.route?.code).join(', ')})` : ' (lamba safar)'}
      </div>
    );
  }
  return (
    <div style={{ padding: '10px 12px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: 12.5 }}>
      <div style={{ fontWeight: 700, display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
        <AlertTriangle size={15} /> Dhyan dein: ek bus, ek hi samay par do jagah
      </div>
      <ul style={{ margin: 0, paddingLeft: 18 }}>{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <div style={{ marginTop: 4 }}>Seats har schedule par alag bikti hain, isliye ek hi seat do logon ko bik sakti hai. Har schedule ke liye alag bus chunein. (Save phir bhi ho jayega.)</div>
    </div>
  );
}

function ScheduleForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [routes, setRoutes] = useState(null);
  const [buses, setBuses] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const [offDraft, setOffDraft] = useState('');

  useEffect(() => {
    Promise.all([routesApi.list({ limit: 100 }), busesApi.list({ limit: 100 })])
      .then(([r, b]) => {
        setRoutes(r.data.items);
        setBuses(b.data.items);
        setForm((f) => ({
          ...f,
          route: f.route || r.data.items.find((x) => x.status === 'active')?._id || '',
          bus: f.bus || b.data.items.find((x) => x.status === 'active')?._id || '',
        }));
      })
      .catch((e) => setError(e.message));
  }, []);

  // Same bus already on the road at this time on another schedule? (warning only)
  const [clash, setClash] = useState(null);
  useEffect(() => {
    if (!form.bus || !form.route || !form.departureTime || !form.days.length || form.status !== 'active') { setClash(null); return undefined; }
    let live = true;
    const t = setTimeout(() => {
      schedulesApi.busCheck({
        bus: form.bus, route: form.route, departureTime: form.departureTime, days: form.days.join(','),
        validFrom: form.validFrom, validTo: form.validTo, exclude: form._id,
      }).then((r) => live && setClash(r.data)).catch(() => live && setClash(null));
    }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [form.bus, form.route, form.departureTime, form.days, form.validFrom, form.validTo, form.status, form._id]);

  const toggleDay = (d) => set('days', form.days.includes(d) ? form.days.filter((x) => x !== d) : [...form.days, d].sort());

  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      route: form.route, bus: form.bus, departureTime: form.departureTime, days: form.days, baseFare: Number(form.baseFare), status: form.status,
      offDates: form.offDates || [],
      sleeperFare: mixed ? Number(form.sleeperFare) : null,
    };
    if (form.validFrom) body.validFrom = form.validFrom;
    if (form.validTo) body.validTo = form.validTo;
    try {
      const r = form._id ? await schedulesApi.update(form._id, body) : await schedulesApi.create(body);
      onSaved(r.data.item);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const loading = !routes || !buses;
  const route = routes?.find((r) => r._id === form.route);
  const bus = buses?.find((b) => b._id === form.bus);
  const mixed = isMixedType(bus?.type);
  const lastStopFare = route?.stops?.length ? route.stops[route.stops.length - 1].fare || 0 : 0;
  // A new schedule takes the route's usual start time and full fare; the admin can still change both.
  const pickRoute = (id) => {
    const r = routes?.find((x) => x._id === id);
    const fare = r?.stops?.length ? r.stops[r.stops.length - 1].fare || 0 : 0;
    setForm((f) => ({
      ...f, route: id,
      ...(!f._id && r?.departureTime ? { departureTime: r.departureTime } : {}),
      ...(!f._id && fare && !f.baseFare ? { baseFare: String(fare) } : {}),
    }));
  };
  const depMin = clockMin(form.departureTime);
  const canSave = !saving && !loading && form.route && form.bus && form.departureTime && form.days.length && Number(form.baseFare) > 0
    && (!mixed || Number(form.sleeperFare) > 0);

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={form._id ? 'Edit Schedule' : 'Add New Bus Schedule'}
      subtitle="Ek bus, ek route, roz ek tay samay par — chune hue dino me."
      maxWidth={620}
      footer={
        <>
          <button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!canSave} onClick={save}>
            {saving && <Loader2 size={15} className="spin" />} {form._id ? 'Save Changes' : 'Publish Schedule'}
          </button>
        </>
      }
    >
      {loading && !error ? (
        <div style={{ textAlign: 'center', padding: 20 }}><Loader2 size={20} className="spin" /></div>
      ) : (
        <div className="form-grid">
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label>Route *</label>
            <select className="form-control" value={form.route} onChange={(e) => pickRoute(e.target.value)}>
              {routes?.length === 0 && <option value="">Pehle route add karein</option>}
              {routes?.map((r) => (
                <option key={r._id} value={r._id} disabled={r.status !== 'active' && r._id !== initial.route}>
                  {r.fromCity} → {r.toCity} ({r.code}){r.status !== 'active' ? ' — inactive' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label>Bus *</label>
            <select className="form-control" value={form.bus} onChange={(e) => set('bus', e.target.value)}>
              {buses?.length === 0 && <option value="">Pehle bus add karein</option>}
              {buses?.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.regNo} — {b.name} ({b.type}, {b.totalSeats} seats) • {b.operator?.name}{b.status !== 'active' ? ` — ${b.status}` : ''}
                </option>
              ))}
            </select>
          </div>
          {clash && (clash.self || clash.clashes?.length > 0) && (
            <div className="form-field" style={{ gridColumn: '1 / -1' }}><BusClashNote warning={clash} /></div>
          )}
          <div className="form-field">
            <label>Departure Time (IST) *</label>
            <input type="time" className="form-control" value={form.departureTime} onChange={(e) => set('departureTime', e.target.value)} />
            {route && form.departureTime && (
              <span style={{ fontSize: 11.5, color: '#64748b' }}>
                Arrival ~{(() => {
                  const [h, m] = form.departureTime.split(':').map(Number);
                  const t = h * 60 + m + route.durationMinutes;
                  const hh = String(Math.floor(t / 60) % 24).padStart(2, '0');
                  return `${to12h(`${hh}:${String(t % 60).padStart(2, '0')}`)}${t >= 1440 ? ` (+${Math.floor(t / 1440)} day)` : ''}`;
                })()}
              </span>
            )}
          </div>
          {route?.stops?.length > 0 && depMin !== null && (
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label>Is schedule ka stop time-table</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {route.stops.map((st) => {
                  const at = depMin + (st.offsetMinutes || 0);
                  return (
                    <span key={st.name} className="status-badge badge-neutral" style={{ fontSize: 11.5 }}>
                      {st.name} <strong>{to12(minClock(at))}{st.haltMinutes ? ` → ${to12(minClock(at + st.haltMinutes))}` : ''}</strong>{at >= 1440 ? ` (Din ${Math.floor(at / 1440) + 1})` : ''}
                    </span>
                  );
                })}
              </div>
              {route.departureTime && route.departureTime !== form.departureTime && (
                <div style={{ fontSize: 11.5, color: '#b45309', marginTop: 4 }}>
                  Route me bus {to12(route.departureTime)} par chalti hai; is schedule me {to12(form.departureTime)} hai, isliye saare stop times utna hi khisak gaye hain.
                </div>
              )}
            </div>
          )}
          <div className="form-field">
            <label>{mixed ? 'Seat Fare (₹) *' : 'Base Fare per Seat (₹) *'}</label>
            <input type="number" min={1} className="form-control" value={form.baseFare} onChange={(e) => set('baseFare', e.target.value)} />
            <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
              Poore route ka kiraya.{lastStopFare > 0 && ` Route ke aakhri stop ka fare ₹${lastStopFare} hai; beech ke stops ka kiraya isi anupaat me lagega.`}
            </div>
          </div>
          {mixed && (
            <div className="form-field">
              <label>Sleeper Fare per Berth (₹) *</label>
              <input type="number" min={1} className="form-control" value={form.sleeperFare} onChange={(e) => set('sleeperFare', e.target.value)} />
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>Ye Seater + Sleeper bus hai: upar ki sleeper berth ka poore route ka kiraya.</div>
            </div>
          )}
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label>Runs on *</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {DAYS.map((d, i) => (
                <button key={d} type="button" className={`pill-tab ${form.days.includes(i) ? 'active' : ''}`} style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => toggleDay(i)}>{d}</button>
              ))}
              <button type="button" className="btn btn-outline btn-sm" onClick={() => set('days', [0, 1, 2, 3, 4, 5, 6])}>Daily</button>
            </div>
          </div>
          <div className="form-field"><label>Valid From (optional)</label><input type="date" className="form-control" value={form.validFrom} onChange={(e) => set('validFrom', e.target.value)} /></div>
          <div className="form-field"><label>Valid To (optional)</label><input type="date" className="form-control" value={form.validTo} onChange={(e) => set('validTo', e.target.value)} /></div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label>Off dates — in dino bus nahi chalegi (holiday, chhutti)</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input type="date" className="form-control" style={{ width: 180 }} value={offDraft} onChange={(e) => setOffDraft(e.target.value)} />
              <button type="button" className="btn btn-outline btn-sm" disabled={!offDraft || (form.offDates || []).includes(offDraft)}
                onClick={() => { set('offDates', [...(form.offDates || []), offDraft].sort()); setOffDraft(''); }}>Add</button>
              {(form.offDates || []).map((d) => (
                <span key={d} className="status-badge badge-warning" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                  {d}
                  <button type="button" className="tbl-icon-btn" style={{ width: 18, height: 18 }} onClick={() => set('offDates', form.offDates.filter((x) => x !== d))}>×</button>
                </span>
              ))}
            </div>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>Pehle se bani bookings apne aap cancel nahi hoti — unke liye "Trips & Chart" me trip cancel karein.</span>
          </div>
          <div className="form-field">
            <label>Status</label>
            <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      )}
      {error && <div style={{ marginTop: 12 }}><ErrorBox>{error}</ErrorBox></div>}
    </Modal>
  );
}

export default function Schedules() {
  const { notify } = useAdminData();
  const [statusFilter, setStatusFilter] = useState('');
  const list = useServerList(schedulesApi.list, { filters: { status: statusFilter } });
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const s = list.summary || { total: 0, active: 0, inactive: 0 };

  const act = async (sc, fn, msg) => {
    setBusyId(sc._id);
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

  const toForm = (sc) => ({
    _id: sc._id, route: sc.route?._id || '', bus: sc.bus?._id || '', departureTime: sc.departureTime, days: sc.days,
    baseFare: sc.baseFare, sleeperFare: sc.sleeperFare || '', validFrom: sc.validFrom || '', validTo: sc.validTo || '', offDates: sc.offDates || [], status: sc.status,
  });

  return (
    <div>
      <div className="breadcrumb-row"><span>Routes</span><span>&gt;</span><strong>Schedule Management</strong></div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><CalendarClock size={22} /></div>
          <div>
            <h1 className="page-title">Schedule Management</h1>
            <p className="page-subtitle">Kaunsi bus, kis route par, kab aur kin dino chalti hai — aur uska kiraya.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing(EMPTY)}>
          <Plus size={16} />
          <span>Add Schedule</span>
        </button>
      </div>

      <div className="kpi-grid">
        <StatCard label="Total Schedules" value={s.total} tone="blue" icon={CalendarClock} />
        <StatCard label="Active Schedules" value={s.active} tone="green" icon={CheckCircle2} />
        <StatCard label="Inactive Schedules" value={s.inactive} tone="amber" icon={PauseCircle} />
      </div>

      <ErrorBox>{list.error || actionError}</ErrorBox>

      <div className="split-grid-main">
        <div className="card">
          <div className="card-body" style={{ paddingBottom: 10, display: 'flex', gap: 10 }}>
            <div className="filter-input-wrap" style={{ flex: 1 }}>
              <Search size={16} color="#64748b" />
              <input placeholder="Search city, route code, bus reg no. or operator..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
            </div>
            <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Route &amp; Bus</th>
                  <th>Departure → Arrival</th>
                  <th>Runs on</th>
                  <th>Fare</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.items.length === 0 && (
                  <EmptyRow colSpan={6} loading={list.loading}>
                    {list.search || statusFilter ? 'Koi schedule nahi mila.' : 'Abhi koi schedule nahi hai. Pehle route aur bus banaiye, phir "Add Schedule".'}
                  </EmptyRow>
                )}
                {list.items.map((sc) => (
                  <tr key={sc._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{sc.route ? `${sc.route.fromCity} → ${sc.route.toCity}` : '—'} <span className="status-badge badge-info" style={{ marginLeft: 4 }}>{sc.route?.code}</span></div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{sc.operator?.name} • {sc.bus?.regNo} ({sc.bus?.type})</div>
                      {(sc.bus?.status !== 'active' || sc.route?.status !== 'active') && (
                        <div style={{ fontSize: 11, color: '#d97706' }}>
                          {sc.bus?.status !== 'active' ? `bus ${sc.bus?.status} ` : ''}{sc.route?.status !== 'active' ? 'route inactive' : ''} — booking nahi hogi
                        </div>
                      )}
                      <BusClashNote warning={sc.busWarning} compact />
                    </td>
                    <td>
                      <strong>{to12h(sc.departureTime)}</strong> → {to12h(sc.arrivalTime)}
                      {sc.arrivalDayOffset > 0 && <span style={{ fontSize: 11, color: '#64748b' }}> (+{sc.arrivalDayOffset}d)</span>}
                    </td>
                    <td>
                      {daysLabel(sc.days)}
                      {(sc.validFrom || sc.validTo) && <div style={{ fontSize: 11, color: '#64748b' }}>{sc.validFrom || '…'} to {sc.validTo || '…'}</div>}
                    </td>
                    <td><strong>{formatINR(sc.baseFare)}</strong>{sc.sleeperFare ? <div style={{ fontSize: 11, color: '#64748b' }}>Sleeper {formatINR(sc.sleeperFare)}</div> : null}</td>
                    <td><StatusBadge status={cap(sc.status)} /></td>
                    <td>
                      <div className="action-btn-group">
                        {busyId === sc._id ? <Loader2 size={15} className="spin" /> : (
                          <>
                            {sc.status === 'active' ? (
                              <button className="tbl-icon-btn" title="Pause (inactive)" onClick={() => act(sc, () => schedulesApi.update(sc._id, { status: 'inactive' }), 'Schedule paused')}><PauseCircle size={14} /></button>
                            ) : (
                              <button className="tbl-icon-btn success" title="Activate" onClick={() => act(sc, () => schedulesApi.update(sc._id, { status: 'active' }), 'Schedule activated')}><PlayCircle size={14} /></button>
                            )}
                            <button className="tbl-icon-btn" title="Edit" onClick={() => setEditing(toForm(sc))}><Pencil size={14} /></button>
                            <button className="tbl-icon-btn danger" title="Delete"
                              onClick={() => window.confirm('Is schedule ko delete karein? Ye wapas nahi hoga.') && act(sc, () => schedulesApi.remove(sc._id), 'Schedule deleted')}>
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

        <div className="card">
          <div className="card-header"><div className="card-title">Schedule Insights</div></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 11, fontSize: 13.3 }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#f0f6ff' }}>
              <div style={{ fontWeight: 700, color: '#1d4ed8' }}>Peak Departure Hour</div>
              <div style={{ color: '#475569', marginTop: 3 }}>
                {s.peakHour
                  ? `${to12h(`${String(s.peakHour.hour).padStart(2, '0')}:00`)} – ${to12h(`${String((s.peakHour.hour + 1) % 24).padStart(2, '0')}:00`)} (${s.peakHour.schedules} schedules, ${s.peakHour.share}% of active)`
                  : 'Abhi koi active schedule nahi hai.'}
              </div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf3' }}>
              <div style={{ fontWeight: 700, color: '#15803d' }}>Fares (active schedules)</div>
              <div style={{ color: '#475569', marginTop: 3 }}>
                {s.fare ? `Average ${formatINR(s.fare.avg)} • range ${formatINR(s.fare.min)} – ${formatINR(s.fare.max)}` : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <ScheduleForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            notify(editing._id ? 'Schedule updated' : 'Schedule published');
            setEditing(null);
            list.reload();
          }}
        />
      )}
    </div>
  );
}
