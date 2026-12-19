import React, { useEffect, useState } from 'react';
import { MapPin, Plus, Search, Trash2, Eye, Pencil, CheckCircle2, PauseCircle, Bus, Clock, Navigation, Loader2, ArrowUp, ArrowDown, X, Repeat } from 'lucide-react';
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
const STOP_COLS = '22px minmax(0,1.4fr) minmax(0,1fr) 100px 108px 108px 80px 96px 104px';

/* ---- clock helpers: a stop's time is a clock time + day (Din 1, 2, 3); the API keeps minutes after the first stop ---- */
export const clockMin = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
export const minClock = (min) => {
  const x = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
export const to12 = (t) => {
  const v = clockMin(t);
  if (v === null) return '—';
  const h = Math.floor(v / 60);
  return `${h % 12 || 12}:${String(v % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const DAY_LABEL = ['Din 1', 'Din 2', 'Din 3', 'Din 4'];

/*
 * Fare in the form, as an operator thinks of it:
 *  - a Boarding stop: fare from here to the last stop ("yahan se aakhri stop tak")
 *  - a Dropping / Both stop: fare from the first stop to here ("pehle stop se yahan tak")
 * The API keeps one number per stop: ₹ from the first stop (cum). full = the last stop's cum.
 */
const toEnd = (type) => type === 'boarding';
const cumOf = (s, full) => (toEnd(s.type) ? full - (Number(s.fare) || 0) : Number(s.fare) || 0);
const shownFare = (type, cum, full) => String(toEnd(type) ? Math.max(0, full - cum) : cum);

/** API route → form. start = the first stop's clock time. */
const routeToForm = (r) => {
  const start = r.departureTime || r.stats?.firstDeparture || '';
  const base = clockMin(start) ?? 0;
  const stops = r.stops || [];
  const full = stops.length ? Number(stops[stops.length - 1].fare) || 0 : 0;
  return {
    _id: r._id, code: r.code, fromCity: r.fromCity, toCity: r.toCity, distanceKm: r.distanceKm,
    hours: String(Math.floor(r.durationMinutes / 60)), minutes: String(r.durationMinutes % 60), status: r.status,
    fullFare: full ? String(full) : '',
    stops: stops.map((st, i) => {
      const at = base + (st.offsetMinutes || 0);
      return {
        name: st.name, city: st.city || '', type: st.type,
        time: start ? minClock(at) : '', day: String(Math.floor(at / 1440) + 1),
        leave: start && st.haltMinutes ? minClock(at + st.haltMinutes) : '',
        fare: full ? shownFare(st.type, Number(st.fare) || 0, full) : '',
        address: st.address || '', phone: st.phone || '', mapUrl: st.mapUrl || '',
        more: Boolean(st.address || st.phone || st.mapUrl),
      };
    }),
  };
};

/** The return trip: stops reversed, boarding ⇄ dropping, times mirrored, fares mirrored. */
const reverseForm = (f) => {
  const n = f.stops.length;
  const start = clockMin(f.stops[0]?.time) ?? 0;
  const abs = f.stops.map((s) => (s.day - 1) * 1440 + (clockMin(s.time) ?? start));
  const span = n ? abs[n - 1] - abs[0] : 0;
  const halt = f.stops.map((s, i) => haltOf(s, i, n));
  const full = Number(f.fullFare) || 0;
  const flip = { boarding: 'dropping', dropping: 'boarding', both: 'both' };
  const stops = [...f.stops].reverse().map((s, k) => {
    const i = n - 1 - k; // index in the original
    // The return bus reaches this stop as far before the end as the up bus left it after the start.
    const offset = span - (abs[i] + halt[i] - abs[0]);
    const cum = full - cumOf(s, full);
    const type = flip[s.type];
    return {
      ...s, type, time: minClock(start + offset), day: String(Math.floor((start + offset) / 1440) + 1),
      leave: halt[i] ? minClock(start + offset + halt[i]) : '', fare: full ? shownFare(type, cum, full) : '',
    };
  });
  const code = f.code.split('-').reverse().join('-');
  return { ...f, _id: undefined, code, fromCity: f.toCity, toCity: f.fromCity, stops };
};

const filled = (v) => String(v ?? '').trim() !== '';

/** Minutes the bus waits at a stop: "Chali" time − "Pahunchi" time (next day if it is earlier). None at the first / last stop. */
function haltOf(s, i, n) {
  if (i === 0 || i === n - 1 || !s.leave || !s.time) return 0;
  const d = clockMin(s.leave) - clockMin(s.time);
  return d < 0 ? d + 1440 : d;
}
const EMPTY_ROUTE = { code: '', fromCity: '', toCity: '', distanceKm: '', hours: '', minutes: '0', status: 'active', fullFare: '', stops: [] };
const EMPTY_STOP = { name: '', city: '', type: 'both', time: '', leave: '', day: '1', fare: '', address: '', phone: '', mapUrl: '', more: false };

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
  const n = form.stops.length;
  const full = Number(form.fullFare) || 0;
  const startMin = clockMin(form.stops[0]?.time);
  // Absolute minutes of each stop from 00:00 of Din 1 (null = time not filled yet).
  const absOf = (s) => (clockMin(s.time) === null ? null : (Number(s.day || 1) - 1) * 1440 + clockMin(s.time));
  const offsetOf = (s, i) => (i === 0 ? 0 : absOf(s) === null || startMin === null ? null : absOf(s) - startMin);
  const lastOffset = n >= 2 ? offsetOf(form.stops[n - 1], n - 1) : null;
  // With 2+ stops the journey time is simply first stop → last stop.
  const duration = n >= 2 ? lastOffset ?? 0 : Number(form.hours || 0) * 60 + Number(form.minutes || 0);

  const setStop = (i, k, v) => set('stops', form.stops.map((s, j) => {
    if (j !== i) return s;
    if (k === 'type' && filled(s.fare) && full) return { ...s, type: v, fare: shownFare(v, cumOf(s, full), full) }; // keep the same ₹, shown the new way
    return { ...s, [k]: v };
  }));
  const addStop = () => {
    const prev = form.stops[n - 1];
    set('stops', [...form.stops, { ...EMPTY_STOP, day: prev?.day || '1', city: prev?.city || '' }]);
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

  // Rupees from the first stop, per stop: first ₹0, last = full route fare.
  const cums = form.stops.map((s, i) => (i === 0 ? 0 : i === n - 1 ? full : filled(s.fare) ? cumOf(s, full) : null));

  const halts = form.stops.map((s, i) => haltOf(s, i, n));
  const warnOf = (s, i) => {
    const off = offsetOf(s, i);
    const prevOff = i > 0 && offsetOf(form.stops[i - 1], i - 1) !== null ? offsetOf(form.stops[i - 1], i - 1) + halts[i - 1] : null;
    if (!s.name.trim()) return 'Stop ka naam bharein';
    if (!s.city.trim()) return 'City bharein (search isi se hota hai)';
    if (!filled(s.time)) return i === 0 ? 'Bus chalne ka time bharein' : 'Time bharein';
    if (i > 0 && off !== null && off < 0) return 'Pehle stop se pehle ka time — Din badhayein?';
    if (i > 0 && off !== null && prevOff !== null && off < prevOff) return 'Pichhle stop se bus chalne se pehle ka time — Din badhayein?';
    if (halts[i] > 720) return 'Bus 12 ghante se zyada nahi ruk sakti — Chali time dekhein';
    if (off !== null && off > 4320) return 'Safar 3 din se lamba nahi ho sakta';
    if (i === 0 && s.type === 'dropping') return 'Pehla stop dropping nahi hona chahiye';
    if (i === n - 1 && n > 1 && s.type === 'boarding') return 'Aakhri stop boarding nahi hona chahiye';
    if (i > 0 && i < n - 1) {
      if (!filled(s.fare)) return 'Kiraya bharein';
      if (Number(s.fare) > full) return 'Poore route ke kiraye se zyada';
      const prev = cums.slice(0, i).filter((c) => c !== null).pop() ?? 0;
      if (cums[i] < prev) return toEnd(s.type) ? 'Pichhle boarding point se zyada kiraya — aage wale stop ka kiraya kam hona chahiye' : 'Pichhle stop se kam kiraya';
    }
    return '';
  };
  const warns = form.stops.map(warnOf);
  const stopsDone = warns.every((w) => !w) && (n < 2 || full > 0);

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
      ...(n ? { departureTime: form.stops[0].time } : {}),
      stops: form.stops.map((s, i) => ({
        name: s.name.trim(), city: s.city.trim(), type: s.type,
        offsetMinutes: i === n - 1 && n > 1 ? duration : offsetOf(s, i), haltMinutes: halts[i], fare: cums[i] ?? 0,
        address: s.address.trim(), phone: s.phone.trim(), mapUrl: s.mapUrl.trim(),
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

  const canSave = !saving && form.code.trim() && form.fromCity.trim() && form.toCity.trim() && Number(form.distanceKm) > 0 && duration >= 10 && stopsDone;
  const sub = { fontSize: 11, color: '#64748b' };

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={form._id ? `Edit Route ${initial.code}` : 'Add New Route'}
      maxWidth={940}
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
          {n >= 2 ? (
            <div className="form-control" style={{ background: '#f8fafc', color: '#334155' }}>{lastOffset === null ? '—' : fmtDuration(Math.max(0, lastOffset))} <span style={sub}>(pehle se aakhri stop tak, apne aap)</span></div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="number" min={0} className="form-control" style={{ width: '50%' }} placeholder="hours" value={form.hours} onChange={(e) => set('hours', e.target.value)} />
              <input type="number" min={0} max={59} className="form-control" style={{ width: '50%' }} placeholder="min" value={form.minutes} onChange={(e) => set('minutes', e.target.value)} />
            </div>
          )}
        </div>
        <div className="form-field">
          <label>Status</label>
          <select className="form-control" value={form.status} onChange={(e) => set('status', e.target.value)}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        {n >= 2 && (
          <div className="form-field">
            <label>Poore route ka kiraya ₹ * <span style={sub}>(pehle stop se aakhri stop tak, seat)</span></label>
            <input type="number" min={1} className="form-control" placeholder="e.g. 1299" value={form.fullFare} onChange={(e) => set('fullFare', e.target.value)} />
          </div>
        )}
      </div>

      <div style={{ marginTop: 20, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Stops (boarding / dropping points)</div>
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
            Wo jagah jahan bus rukti hai. Customer booking ke waqt inhi me se apna boarding aur dropping point chunta hai.
          </div>
        </div>
        <button className="btn btn-outline btn-sm" style={{ flexShrink: 0 }} disabled={n >= 40} onClick={addStop}><Plus size={14} /> Add Stop</button>
      </div>

      <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12, color: '#475569', lineHeight: 1.6 }}>
        <div><strong>Kram:</strong> stops safar ke kram me — pehla stop jahan se bus chalti hai, aakhri jahan safar khatam. Kram badalne ke liye ↑ ↓.</div>
        <div><strong>Time:</strong> har stop par bus <strong>pahunchne</strong> ka <u>ghadi ka time</u> (jaise Begusarai 11:30). Bus wahan rukti hai to <strong>Chali</strong> me chalne ka time (jaise 14:25), warna khaali chhodein. Pehle stop ka time = bus chalne ka time. Raat 12 baje ke baad wale stops par <strong>Din 2</strong> chunein.</div>
        <div><strong>Kiraya:</strong> upar "Poore route ka kiraya" bharein (jaise ₹1299).{' '}
          <span className="status-badge badge-success" style={{ fontSize: 10.5 }}>Boarding</span> stop par: <em>yahan se aakhri stop tak</em> kitna (jaise Purnia ₹1150).{' '}
          <span className="status-badge badge-warning" style={{ fontSize: 10.5 }}>Dropping</span> / <span className="status-badge badge-info" style={{ fontSize: 10.5 }}>Both</span> stop par: <em>pehle stop se yahan tak</em> kitna (jaise Lucknow ₹700).{' '}
          Sab boarding points ka kiraya ek ho to sab me ₹1299 hi likhein. Schedule ka kiraya alag ho to isi anupaat me ghatega-badhega (sleeper ka bhi).
        </div>
      </div>

      {n === 0 && (
        <div style={{ marginTop: 10, padding: 14, textAlign: 'center', fontSize: 12.5, color: '#94a3b8', border: '1px dashed #cbd5e1', borderRadius: 10 }}>
          Abhi koi stop nahi. Kam se kam ek boarding aur ek dropping point jodein, warna customer ko sirf city naam dikhega.
        </div>
      )}
      {n > 0 && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: STOP_COLS, gap: 8, fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.3 }}>
            <span style={{ textAlign: 'center' }}>#</span><span>Stop / Landmark *</span><span>City *</span><span>Type</span><span>Pahunchi *</span><span>Chali</span><span>Din</span><span>Kiraya ₹ *</span><span />
          </div>
          {form.stops.map((s, i) => {
            const warn = warns[i];
            const off = offsetOf(s, i);
            const fixedFare = i === 0 || i === n - 1;
            const fareHint = i === 0 ? 'pehla stop' : i === n - 1 ? 'aakhri stop' : toEnd(s.type) ? 'yahan se aakhri tak' : 'pehle stop se yahan tak';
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
                  <input type="time" className="form-control" value={s.time} onChange={(e) => setStop(i, 'time', e.target.value)} title={i === 0 ? 'Bus chalne ka time' : 'Bus yahan kitne baje pahunchti hai'} />
                  {i === 0 || i === n - 1
                    ? <span style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center' }}>{i === 0 ? 'yahin se chalti' : 'safar khatam'}</span>
                    : <input type="time" className="form-control" value={s.leave} onChange={(e) => setStop(i, 'leave', e.target.value)} title="Bus yahan rukti hai to kitne baje chalti hai (khaali = turant)" />}
                  <select className="form-control" disabled={i === 0} value={i === 0 ? '1' : s.day} onChange={(e) => setStop(i, 'day', e.target.value)}>
                    {DAY_LABEL.map((d, k) => <option key={d} value={String(k + 1)}>{d}</option>)}
                  </select>
                  <input type="number" min={0} className="form-control" placeholder="₹" title={fareHint} disabled={fixedFare}
                    value={i === 0 ? (toEnd(s.type) ? form.fullFare : '0') : i === n - 1 ? form.fullFare : s.fare}
                    onChange={(e) => setStop(i, 'fare', e.target.value)} />
                  <div className="action-btn-group" style={{ flexWrap: 'nowrap' }}>
                    <button className="tbl-icon-btn" disabled={i === 0} onClick={() => moveStop(i, -1)} title="Move up"><ArrowUp size={13} /></button>
                    <button className="tbl-icon-btn" disabled={i === n - 1} onClick={() => moveStop(i, 1)} title="Move down"><ArrowDown size={13} /></button>
                    <button className="tbl-icon-btn" onClick={() => setStop(i, 'more', !s.more)} title="Pata, phone, map"><MapPin size={13} /></button>
                    <button className="tbl-icon-btn danger" onClick={() => set('stops', form.stops.filter((_, j) => j !== i))} title="Remove"><X size={13} /></button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: STOP_COLS, gap: 8, fontSize: 11, marginTop: 2 }}>
                  <span /><span style={{ gridColumn: '2 / 5', color: warn ? '#dc2626' : '#94a3b8' }}>{warn || (i === 0 ? 'Bus yahin se chalti hai' : KIND_HINT[s.type])}</span>
                  <span style={{ color: '#64748b', whiteSpace: 'nowrap', gridColumn: '5 / 8' }}><Clock size={10} style={{ verticalAlign: -1 }} /> {s.time ? to12(s.time) : '—'}{halts[i] ? ` → ${to12(s.leave)} (${fmtDuration(halts[i])} ruke)` : ''}{off !== null && i > 0 ? ` · +${fmtDuration(Math.max(0, off))}` : ''}</span>
                  <span style={{ color: '#64748b', whiteSpace: 'nowrap' }}>{fareHint}</span>
                </div>
                {s.more && (
                  <div style={{ display: 'grid', gridTemplateColumns: '22px 2fr 1fr 2fr', gap: 8, marginTop: 6 }}>
                    <span />
                    <input className="form-control" maxLength={200} placeholder="Pata / kahan khade hon (e.g. Petrol pump ke saamne)" value={s.address} onChange={(e) => setStop(i, 'address', e.target.value)} />
                    <input className="form-control" maxLength={20} placeholder="Pickup phone" value={s.phone} onChange={(e) => setStop(i, 'phone', e.target.value)} />
                    <input className="form-control" maxLength={500} placeholder="Google Maps link (https://...)" value={s.mapUrl} onChange={(e) => setStop(i, 'mapUrl', e.target.value)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {n >= 2 && !full && <div style={{ marginTop: 10, fontSize: 12, color: '#dc2626' }}>Upar "Poore route ka kiraya" bharein.</div>}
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

  const toForm = routeToForm;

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
                          <button className="tbl-icon-btn" title="Return route banayein (ulta)" onClick={() => setEditing(reverseForm(toForm(r)))}><Repeat size={14} /></button>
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
                  {st.address && <div style={{ fontSize: 11.5, color: '#64748b' }}>{st.address}{st.phone ? ` • ${st.phone}` : ''}</div>}
                </div>
                <span style={{ display: 'flex', gap: 6 }}>
                  {(preview.departureTime || preview.stats?.firstDeparture) && <span className="status-badge badge-neutral">{to12(minClock((clockMin(preview.departureTime || preview.stats.firstDeparture)) + st.offsetMinutes))}{st.haltMinutes ? ` → ${to12(minClock((clockMin(preview.departureTime || preview.stats.firstDeparture)) + st.offsetMinutes + st.haltMinutes))}` : ''}</span>}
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
