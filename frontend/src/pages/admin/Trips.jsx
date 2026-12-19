import React, { useEffect, useState } from 'react';
import { CalendarClock, Printer, XCircle, Clock, Lock, Unlock, Users, Phone, RotateCcw, Loader2, Bus, CheckCircle2, UserX } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Modal } from '../../components/common/Modal';
import { ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { SeatPicker, todayIST, fmtDate, to12h } from '../../components/admin/BookingParts';
import { useAdminData } from '../../context/AdminDataContext';
import { tripOpsApi, schedulesApi, driversApi, conductorsApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dayTag = (d) => (d > 0 ? ` (+${d})` : '');

/** Printable passenger chart for the conductor (opens the print dialog). */
function printChart(m) {
  const w = window.open('', '_blank');
  if (!w) return;
  const rows = m.passengers.map((p, i) => `<tr><td>${i + 1}</td><td><b>${esc(p.seatNo)}</b></td><td>${esc(p.name)}</td><td>${esc(p.age)}/${esc(p.gender?.[0]?.toUpperCase())}</td><td>${esc(p.phone)}</td><td>${esc(p.boardingPoint)} ${esc(to12h(p.boardingTime))}</td><td>${esc(p.droppingPoint)}</td><td>${esc(p.pnr)}</td><td>${p.paymentMethod === 'cash' && p.channel !== 'online' ? 'Cash' : 'Paid'}</td><td style="width:60px"></td></tr>`).join('');
  const blocks = m.blocks.map((b) => `${esc(b.seats.join(', '))} — ${esc(b.note || 'Blocked')}`).join('<br>');
  w.document.write(`<!doctype html><html><head><title>Chart ${esc(m.trip.route.code)} ${esc(m.trip.travelDate)}</title>
<style>body{font-family:Arial,sans-serif;font-size:12px;margin:16px}h2{margin:0 0 4px}table{border-collapse:collapse;width:100%;margin-top:10px}td,th{border:1px solid #999;padding:4px 6px;text-align:left}th{background:#eee}.muted{color:#555}</style></head><body>
<h2>${esc(m.trip.route.fromCity)} → ${esc(m.trip.route.toCity)} (${esc(m.trip.route.code)})</h2>
<div class="muted">${esc(fmtDate(m.trip.travelDate))} • Departure ${esc(to12h(m.trip.departureTime))}${m.status.delayMinutes ? ` • <b>${m.status.delayMinutes} min late</b>` : ''} • Bus ${esc(m.trip.bus.regNo)} (${esc(m.trip.bus.name)})</div>
<div class="muted">Driver: ${esc(m.crew.driver ? `${m.crew.driver.name} ${m.crew.driver.phone}` : '—')} • Conductor: ${esc(m.crew.conductor ? `${m.crew.conductor.name} ${m.crew.conductor.phone}` : '—')}</div>
<div class="muted">Passengers ${m.summary.passengers} / ${m.summary.totalSeats} seats${blocks ? `<br>Blocked: ${blocks}` : ''}</div>
<table><tr><th>#</th><th>Seat</th><th>Name</th><th>Age/G</th><th>Phone</th><th>Boarding</th><th>Dropping</th><th>PNR</th><th>Pay</th><th>Sign</th></tr>${rows || '<tr><td colspan="10">No passengers</td></tr>'}</table>
<script>window.onload=()=>window.print()</script></body></html>`);
  w.document.close();
}

/* ---------------- one trip ---------------- */
function TripPanel({ scheduleId, date, onClose, onChanged }) {
  const { notify } = useAdminData();
  const [m, setM] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [dialog, setDialog] = useState(null); // 'cancel' | 'delay' | 'block'
  const [reason, setReason] = useState('');
  const [delay, setDelay] = useState({ minutes: '30', note: '' });
  const [block, setBlock] = useState({ seats: [], note: '', boardingPoint: '', droppingPoint: '' });
  const [seatMap, setSeatMap] = useState(null);
  const [staff, setStaff] = useState({ drivers: [], conductors: [] });

  const load = () => tripOpsApi.manifest(scheduleId, date).then((r) => { setM(r.data); setError(''); }).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    Promise.all([driversApi.list({ limit: 100, status: 'active' }), conductorsApi.list({ limit: 100, status: 'active' })])
      .then(([d, c]) => setStaff({ drivers: d.data.items, conductors: c.data.items })).catch(() => {});
  }, [scheduleId, date]); // eslint-disable-line react-hooks/exhaustive-deps

  // Seat map for blocking, on the chosen part of the route.
  useEffect(() => {
    if (dialog !== 'block') return undefined;
    let live = true;
    schedulesApi.seats(scheduleId, date, { boarding: block.boardingPoint, dropping: block.droppingPoint })
      .then((r) => live && setSeatMap(r.data)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [dialog, block.boardingPoint, block.droppingPoint]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (key, fn, msg) => {
    setBusy(key);
    setError('');
    try {
      const r = await fn();
      if (r?.data?.trip) setM(r.data);
      else await load();
      if (msg) notify(typeof msg === 'function' ? msg(r.data) : msg);
      setDialog(null);
      onChanged();
      return r;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setBusy('');
    }
  };

  const mark = (p, status) => run(`b${p.booking}${p.seatNo}`, () => tripOpsApi.boarding(scheduleId, date, { booking: p.booking, seatNo: p.seatNo, status: p.status === status ? null : status }));

  if (!m) {
    return (
      <Modal open onClose={onClose} title="Trip" maxWidth={1000}>
        {error ? <ErrorBox>{error}</ErrorBox> : <div style={{ padding: 30, textAlign: 'center' }}><Loader2 className="spin" /></div>}
      </Modal>
    );
  }
  const t = m.trip;
  const cancelled = m.status.cancelled || t.offDay;
  const boardPts = m.timetable.filter((x, i) => x.type !== 'dropping' && i < m.timetable.length - 1);
  const dropPts = m.timetable.filter((x, i) => x.type !== 'boarding' && i > 0);

  return (
    <Modal open onClose={onClose} maxWidth={1100}
      title={`${t.route.fromCity} → ${t.route.toCity} • ${to12h(t.departureTime)}`}
      subtitle={`${fmtDate(t.travelDate)} • ${t.bus.regNo} (${t.bus.name}) • ${t.route.code}`}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <button className="btn btn-outline btn-sm" onClick={() => printChart(m)}><Printer size={14} /> Chart print / PDF</button>
        {!cancelled && <button className="btn btn-outline btn-sm" onClick={() => setDialog('delay')}><Clock size={14} /> Bus late hai</button>}
        {!cancelled && <button className="btn btn-outline btn-sm" onClick={() => { setBlock({ seats: [], note: '', boardingPoint: '', droppingPoint: '' }); setDialog('block'); }}><Lock size={14} /> Seat block</button>}
        {!cancelled && <button className="btn btn-outline btn-sm" style={{ color: '#dc2626', borderColor: '#fecaca' }} onClick={() => { setReason(''); setDialog('cancel'); }}><XCircle size={14} /> Poori trip cancel</button>}
        {cancelled && <button className="btn btn-outline btn-sm" disabled={busy === 'reopen'} onClick={() => run('reopen', () => tripOpsApi.reopen(scheduleId, date), 'Trip phir se booking ke liye khul gayi')}><RotateCcw size={14} /> Trip dobara kholein</button>}
      </div>

      {cancelled && (
        <div style={{ padding: '10px 12px', borderRadius: 10, background: '#fef2f2', color: '#b91c1c', fontSize: 13, marginBottom: 12 }}>
          Ye trip cancel hai{m.status.cancelReason ? `: ${m.status.cancelReason}` : ''}. Is date par nayi booking band hai.
        </div>
      )}
      {m.status.delayMinutes > 0 && !cancelled && (
        <div style={{ padding: '10px 12px', borderRadius: 10, background: '#fffbeb', color: '#b45309', fontSize: 13, marginBottom: 12 }}>
          Bus {m.status.delayMinutes} min late hai{m.status.delayNote ? ` — ${m.status.delayNote}` : ''}. Neeche ke time isi hisaab se hain.
        </div>
      )}
      <ErrorBox>{error}</ErrorBox>

      <div className="kpi-grid" style={{ marginBottom: 12 }}>
        <StatCard label="Passengers" value={`${m.summary.passengers} / ${m.summary.totalSeats}`} tone="blue" icon={Users} />
        <StatCard label="Chadh gaye" value={m.summary.boarded} sub={`${m.summary.noShow} nahi aaye`} tone="green" icon={CheckCircle2} />
        <StatCard label="Blocked seats" value={m.summary.blockedSeats} tone="amber" icon={Lock} />
        <StatCard label="Collection" value={formatINR(m.summary.collected)} tone="purple" icon={Bus} />
      </div>

      <div className="form-grid" style={{ marginBottom: 12 }}>
        {[['driver', 'Driver', staff.drivers], ['conductor', 'Conductor', staff.conductors]].map(([k, label, list]) => (
          <div className="form-field" key={k}>
            <label>{label} (is trip ke liye)</label>
            <select className="form-control" value={m.crew[k]?._id || ''} disabled={busy === k}
              onChange={(e) => run(k, () => tripOpsApi.crew(scheduleId, date, { [k]: e.target.value || null }), `${label} saved`)}>
              <option value="">— Bus wala {label.toLowerCase()} —</option>
              {list.map((s) => <option key={s._id} value={s._id}>{s.name} • {s.phone}</option>)}
            </select>
            <span style={{ fontSize: 11.5, color: '#64748b' }}>Customer ke ticket par iska naam aur number dikhega.</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {m.timetable.map((s) => (
          <span key={s.index} className="status-badge badge-neutral" style={{ fontSize: 11.5 }}>{s.name} <strong>{to12h(s.time)}{s.leaveTime ? ` → ${to12h(s.leaveTime)}` : ''}</strong>{dayTag(s.dayOffset)}</span>
        ))}
      </div>

      {m.blocks.length > 0 && (
        <div style={{ marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {m.blocks.map((b) => (
            <span key={b._id} className="status-badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Lock size={12} /> {b.seats.join(', ')} — {b.note || 'Blocked'}{b.boardingPoint ? ` (${b.boardingPoint} → ${b.droppingPoint || 'end'})` : ''}
              <button className="tbl-icon-btn" title="Release" disabled={busy === b._id} onClick={() => run(b._id, () => tripOpsApi.unblock(scheduleId, date, b._id), 'Seats released')}><Unlock size={12} /></button>
            </span>
          ))}
        </div>
      )}

      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Seat</th><th>Passenger</th><th>Phone</th><th>Boarding</th><th>Dropping</th><th>Booking</th><th>Boarding check</th></tr>
          </thead>
          <tbody>
            {m.passengers.length === 0 && <EmptyRow colSpan={7}>Is trip par abhi koi passenger nahi.</EmptyRow>}
            {m.passengers.map((p) => (
              <tr key={`${p.booking}${p.seatNo}`}>
                <td><strong>{p.seatNo}</strong></td>
                <td>{p.name}<div style={{ fontSize: 11.5, color: '#64748b' }}>{p.age} • {p.gender}</div></td>
                <td>{p.phone ? <a href={`tel:${p.phone}`}><Phone size={12} /> {p.phone}</a> : '—'}</td>
                <td>{p.boardingPoint}<div style={{ fontSize: 11.5, color: '#64748b' }}>{to12h(p.boardingTime)}</div></td>
                <td>{p.droppingPoint}</td>
                <td>{p.bookingNo}<div style={{ fontSize: 11.5, color: '#64748b' }}>PNR {p.pnr} • {p.channel}</div></td>
                <td>
                  <div className="action-btn-group">
                    <button className={`btn btn-sm ${p.status === 'boarded' ? 'btn-primary' : 'btn-outline'}`} disabled={cancelled || busy === `b${p.booking}${p.seatNo}`} onClick={() => mark(p, 'boarded')}><CheckCircle2 size={13} /> Chadha</button>
                    <button className={`btn btn-sm ${p.status === 'no_show' ? 'btn-danger' : 'btn-outline'}`} disabled={cancelled || busy === `b${p.booking}${p.seatNo}`} onClick={() => mark(p, 'no_show')}><UserX size={13} /> Nahi aaya</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dialog === 'cancel' && (
        <Modal open onClose={() => setDialog(null)} title="Poori trip cancel karein?" maxWidth={520}
          footer={<>
            <button className="btn btn-outline" onClick={() => setDialog(null)}>Wapas</button>
            <button className="btn btn-danger" disabled={reason.trim().length < 3 || busy === 'cancel'}
              onClick={() => run('cancel', () => tripOpsApi.cancel(scheduleId, date, reason.trim()),
                (d) => `${d.cancelled} booking cancel, ${formatINR(d.refunded)} refund${d.failed.length ? ` — ${d.failed.length} fail (dobara try karein)` : ''}`)}>
              {busy === 'cancel' && <Loader2 size={15} className="spin" />} Haan, trip cancel karo
            </button>
          </>}>
          <p style={{ fontSize: 13, color: '#475569', marginTop: 0 }}>
            {m.summary.bookings} booking ({m.summary.passengers} passenger) cancel hongi aur sabko <strong>poora paisa wapas</strong> (convenience fee bhi) jayega.
            App wale customers ko notification jayega. Is date par nayi booking band ho jayegi. Ye wapas nahi hoga.
          </p>
          <div className="form-field"><label>Kaaran (customer ko dikhega) *</label>
            <input className="form-control" maxLength={300} placeholder="e.g. Bus kharab ho gayi" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        </Modal>
      )}
      {dialog === 'delay' && (
        <Modal open onClose={() => setDialog(null)} title="Bus kitni late hai?" maxWidth={480}
          footer={<>
            <button className="btn btn-outline" onClick={() => setDialog(null)}>Wapas</button>
            <button className="btn btn-primary" disabled={busy === 'delay' || !(Number(delay.minutes) >= 0)}
              onClick={() => run('delay', () => tripOpsApi.delay(scheduleId, date, { minutes: Number(delay.minutes), note: delay.note.trim() }),
                (d) => `${d.notified} customer ko bataya${d.toCall.length ? `; ${d.toCall.length} counter booking ko call karein` : ''}`)}>
              {busy === 'delay' && <Loader2 size={15} className="spin" />} Save aur customers ko batao
            </button>
          </>}>
          <div className="form-grid">
            <div className="form-field"><label>Kitne minute late (0 = time par)</label><input type="number" min={0} max={1440} className="form-control" value={delay.minutes} onChange={(e) => setDelay({ ...delay, minutes: e.target.value })} /></div>
            <div className="form-field"><label>Note (optional)</label><input className="form-control" maxLength={300} placeholder="e.g. Traffic jam" value={delay.note} onChange={(e) => setDelay({ ...delay, note: e.target.value })} /></div>
          </div>
        </Modal>
      )}
      {dialog === 'block' && (
        <Modal open onClose={() => setDialog(null)} title="Seat block karein" subtitle="Staff, agent ya counter ke liye seat rok lein. Customer ko ye seat booked dikhegi." maxWidth={620}
          footer={<>
            <button className="btn btn-outline" onClick={() => setDialog(null)}>Wapas</button>
            <button className="btn btn-primary" disabled={!block.seats.length || busy === 'block'}
              onClick={() => run('block', () => tripOpsApi.block(scheduleId, date, block), 'Seats blocked')}>
              {busy === 'block' && <Loader2 size={15} className="spin" />} {block.seats.length} seat block karo
            </button>
          </>}>
          <div className="form-grid">
            <div className="form-field"><label>Kiske liye (note)</label><input className="form-control" maxLength={200} placeholder="e.g. Agent Ramesh" value={block.note} onChange={(e) => setBlock({ ...block, note: e.target.value })} /></div>
            <div className="form-field"><label>Kahan se (optional)</label>
              <select className="form-control" value={block.boardingPoint} onChange={(e) => setBlock({ ...block, boardingPoint: e.target.value, seats: [] })}>
                <option value="">Poora route</option>
                {boardPts.map((s) => <option key={s.index} value={s.name}>{s.name}</option>)}
              </select></div>
            <div className="form-field"><label>Kahan tak (optional)</label>
              <select className="form-control" value={block.droppingPoint} onChange={(e) => setBlock({ ...block, droppingPoint: e.target.value, seats: [] })}>
                <option value="">Poora route</option>
                {dropPts.map((s) => <option key={s.index} value={s.name}>{s.name}</option>)}
              </select></div>
          </div>
          <div style={{ marginTop: 12 }}>
            {seatMap ? (
              <SeatPicker seatNumbers={seatMap.seatNumbers} booked={[...seatMap.booked, ...(seatMap.held || [])]} selected={block.seats}
                onToggle={(s) => setBlock((b) => ({ ...b, seats: b.seats.includes(s) ? b.seats.filter((x) => x !== s) : [...b.seats, s] }))} />
            ) : <Loader2 className="spin" />}
          </div>
        </Modal>
      )}
    </Modal>
  );
}

/* ---------------- trips of a date ---------------- */
export default function Trips() {
  const [date, setDate] = useState(todayIST());
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);

  const load = () => tripOpsApi.list(date).then((r) => { setItems(r.data.items); setError(''); }).catch((e) => setError(e.message));
  useEffect(() => { setItems(null); load(); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = items || [];
  return (
    <div>
      <div className="breadcrumb-row"><span>Bookings</span><span>&gt;</span><strong>Trips & Chart</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><CalendarClock size={22} /></div>
          <div>
            <h1 className="page-title">Trips & Passenger Chart</h1>
            <p className="page-subtitle">Ek din ki har bus: passenger chart, chadhne ka check, late ki khabar, seat block, driver/conductor aur trip cancel.</p>
          </div>
        </div>
        <input type="date" className="form-control" style={{ width: 180 }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </div>

      <div className="kpi-grid">
        <StatCard label="Trips" value={items ? list.length : '—'} tone="blue" icon={Bus} />
        <StatCard label="Passengers" value={items ? list.reduce((a, t) => a + t.passengers, 0) : '—'} tone="green" icon={Users} />
        <StatCard label="Late" value={items ? list.filter((t) => t.delayMinutes > 0).length : '—'} tone="amber" icon={Clock} />
        <StatCard label="Cancelled" value={items ? list.filter((t) => t.cancelled).length : '—'} tone="purple" icon={XCircle} />
      </div>
      <ErrorBox>{error}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Departure</th><th>Route</th><th>Bus</th><th>Passengers</th><th>Blocked</th><th>Status</th><th /></tr></thead>
            <tbody>
              {list.length === 0 && <EmptyRow colSpan={7} loading={!items && !error}>Is date par koi bus nahi chalti.</EmptyRow>}
              {list.map((t) => (
                <tr key={t.scheduleId} style={{ cursor: 'pointer' }} onClick={() => setOpen(t.scheduleId)}>
                  <td><strong>{to12h(t.departureTime)}</strong></td>
                  <td>{t.route.fromCity} → {t.route.toCity}<div style={{ fontSize: 11.5, color: '#64748b' }}>{t.route.code}</div></td>
                  <td>{t.bus.regNo}<div style={{ fontSize: 11.5, color: '#64748b' }}>{t.bus.type}</div></td>
                  <td><strong>{t.passengers}</strong> / {t.bus.totalSeats}</td>
                  <td>{t.blockedSeats || '—'}</td>
                  <td>
                    {t.cancelled ? <span className="status-badge badge-danger">Cancelled</span>
                      : t.delayMinutes ? <span className="status-badge badge-warning">{t.delayMinutes} min late</span>
                        : <span className="status-badge badge-success">On time</span>}
                  </td>
                  <td><button className="btn btn-outline btn-sm">Chart kholein</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {open && <TripPanel scheduleId={open} date={date} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}
