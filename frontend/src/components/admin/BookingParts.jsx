import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Printer, XCircle, RefreshCw, ArrowRight } from 'lucide-react';
import { Modal } from '../common/Modal';
import { StatusBadge } from './StatusBadge';
import { ErrorBox } from './Pager';
import { bookingsApi, schedulesApi, tripsApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';

export const PAYMENT_METHODS = [
  ['cash', 'Cash'],
  ['upi', 'UPI'],
  ['card', 'Card'],
  ['netbanking', 'Net Banking'],
  ['wallet', 'Wallet'],
];
export const methodLabel = (m) => PAYMENT_METHODS.find(([k]) => k === m)?.[1] || m || '—';

export const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
export const money = (n) => Math.round(n * 100) / 100;
export const fmtDate = (ymd) =>
  ymd ? new Date(`${ymd}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '—';
export const to12h = (hhmm) => {
  if (!hhmm) return '—';
  const [h, m] = hhmm.split(':').map(Number);
  return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export const personName = (u) => (u ? [u.firstName, u.lastName].filter(Boolean).join(' ') || 'Admin' : '—');

/** Booking status shown to admins: a confirmed booking whose bus has left is "Completed". */
export const bookingLabel = (b) =>
  b.status === 'cancelled' ? 'Cancelled' : new Date(b.boardAt || b.departureAt) <= new Date() ? 'Completed' : 'Confirmed';
export const paymentLabel = (s) => ({ paid: 'Paid', refunded: 'Refunded', partially_refunded: 'Part Refunded' }[s] || s);

/** Coupon discount on a seat total, same as the backend (whole rupees, capped). */
export function couponDiscount(rule, seatTotal) {
  if (!rule?.discountType || seatTotal <= 0) return 0;
  let d = rule.discountType === 'percent' ? (seatTotal * rule.discountValue) / 100 : rule.discountValue;
  if (rule.discountType === 'percent' && rule.maxDiscount > 0) d = Math.min(d, rule.maxDiscount);
  return Math.floor(Math.min(d, seatTotal));
}

/** Fare for a seat count, same formula as the backend (convenience fee once per booking, GST after discount). */
export function quoteFare(seatFare, seats, pricing, convenienceFee = pricing.convenienceFee, couponRule = null) {
  const seatTotal = money(seatFare * seats);
  const discount = couponDiscount(couponRule, seatTotal);
  const gst = money(((seatTotal - discount) * pricing.gstRate) / 100);
  return { seatTotal, discount, convenienceFee: money(convenienceFee), gst, total: money(seatTotal - discount + convenienceFee + gst) };
}

/** 2 + 2 seat grid. `own` = seats that look booked but belong to this booking (can be re-picked). */
export function SeatPicker({ seatNumbers, booked = [], own = [], selected, onToggle, max }) {
  const rows = [];
  for (let i = 0; i < seatNumbers.length; i += 4) rows.push(seatNumbers.slice(i, i + 4));
  const seatBtn = (s) => {
    const isBooked = booked.includes(s) && !own.includes(s);
    const isSel = selected.includes(s);
    const full = !isSel && max && selected.length >= max;
    return (
      <button
        key={s}
        type="button"
        disabled={isBooked}
        onClick={() => !full && onToggle(s)}
        title={isBooked ? 'Already booked' : full ? `Maximum ${max} seat(s)` : `Seat ${s}`}
        style={{
          height: 38, borderRadius: 8, fontWeight: 700, fontSize: 12.5, border: '1px solid',
          cursor: isBooked ? 'not-allowed' : full ? 'default' : 'pointer',
          borderColor: isBooked ? '#fecdd3' : isSel ? '#1458e8' : '#86efac',
          background: isBooked ? '#ffe4e6' : isSel ? '#1458e8' : '#dcfce7',
          color: isBooked ? '#be123c' : isSel ? '#ffffff' : '#15803d',
          opacity: full ? 0.55 : 1,
        }}
      >
        {s}
      </button>
    );
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: '100%' }}>
      <div style={{ display: 'flex', gap: 14, fontSize: 12, fontWeight: 600 }}>
        <span style={{ color: '#16a34a' }}>■ Available</span>
        <span style={{ color: '#1458e8' }}>■ Selected</span>
        <span style={{ color: '#e11d48' }}>■ Booked</span>
      </div>
      <div style={{ border: '2px solid #cbd5e1', borderRadius: 22, padding: 16, background: '#f8fafc', width: '100%', maxWidth: 340 }}>
        <div style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: '#64748b', marginBottom: 12 }}>DRIVER CABIN ↑</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((row, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 18px 1fr 1fr', gap: 8 }}>
              {row.slice(0, 2).map(seatBtn)}
              <div />
              {row.slice(2).map(seatBtn)}
            </div>
          ))}
        </div>
      </div>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>
        Selected: {selected.join(', ') || 'None'}{max ? ` (${selected.length}/${max})` : ` (${selected.length})`}
      </div>
    </div>
  );
}

/** One trip (schedule + date) as a selectable card. */
export function TripCard({ trip, active, onClick, note }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={trip.seats.available === 0}
      style={{
        textAlign: 'left', width: '100%', padding: 12, borderRadius: 12, cursor: trip.seats.available ? 'pointer' : 'not-allowed',
        border: `1.5px solid ${active ? '#1458e8' : '#e2e8f0'}`, background: active ? '#eff6ff' : '#fff', opacity: trip.seats.available ? 1 : 0.6,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>
            {to12h(trip.departureTime)} <ArrowRight size={12} style={{ verticalAlign: 'middle' }} /> {to12h(trip.arrivalTime)}
            {trip.arrivalDayOffset > 0 && <span style={{ fontSize: 11, color: '#64748b' }}> (+{trip.arrivalDayOffset}d)</span>}
          </div>
          <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{trip.operator.name} • {trip.bus.name} ({trip.bus.type})</div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>{trip.bus.regNo} • {trip.route.fromCity} → {trip.route.toCity} ({trip.route.code})</div>
        </div>
        <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{formatINR(trip.seatFare ?? trip.baseFare)}</div>
          {trip.seatFare != null && trip.seatFare !== trip.baseFare && (
            <div style={{ fontSize: 11, color: '#64748b' }}>
              <s>{formatINR(trip.baseFare)}</s>{trip.fareRule ? ` • ${trip.fareRule}` : ''}{trip.surgePercent ? ` • +${trip.surgePercent}% surge` : ''}
            </div>
          )}
          <div style={{ fontSize: 11.5, color: trip.seats.available ? '#16a34a' : '#e11d48', fontWeight: 600 }}>
            {trip.seats.available ? `${trip.seats.available} seats left` : 'Sold out'}
          </div>
          {note && <div style={{ fontSize: 11, color: '#64748b' }}>{note}</div>}
        </div>
      </div>
    </button>
  );
}

const Row = ({ label, children, strong }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '5px 0', fontSize: 13 }}>
    <span style={{ color: '#64748b' }}>{label}</span>
    <span style={{ fontWeight: strong ? 800 : 600, textAlign: 'right' }}>{children}</span>
  </div>
);

function CancelPanel({ booking, onDone, onBack }) {
  const a = booking.actions;
  const all = booking.passengers.map((p) => p.seatNo);
  const [pick, setPick] = useState(all);
  const [reason, setReason] = useState('');
  // A berth (U1…) of a Seater + Sleeper bus costs the sleeper fare: the refund share follows seat prices.
  const priceOf = (no) => (booking.fare.sleeperFare && /^U\d+$/i.test(no) ? booking.fare.sleeperFare : booking.fare.seatFare);
  const share = all.length ? pick.reduce((x, n) => x + priceOf(n), 0) / all.reduce((x, n) => x + priceOf(n), 0) : 1;
  const partial = pick.length > 0 && pick.length < all.length;
  const policy = money(a.policyRefund * share);
  const max = money(a.maxRefund * share);
  const [refund, setRefund] = useState(String(a.policyRefund));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const amount = Number(refund);
  const valid = pick.length > 0 && reason.trim().length >= 3 && refund !== '' && amount >= 0 && amount <= max;
  const togglePick = (no) => {
    const next = pick.includes(no) ? pick.filter((x) => x !== no) : [...pick, no];
    setPick(next);
    const sh = next.reduce((x, n) => x + priceOf(n), 0) / all.reduce((x, n) => x + priceOf(n), 0);
    setRefund(String(money(a.policyRefund * sh)));
  };

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const body = { reason: reason.trim() };
      if (amount !== policy) body.refundAmount = amount;
      if (partial) body.seats = pick;
      const r = await bookingsApi.cancel(booking._id, body);
      onDone(r.data.booking, `${partial ? `Seat ${pick.join(', ')} of ${booking.bookingNo}` : `Booking ${booking.bookingNo}`} cancelled${amount > 0 ? `, ${formatINR(amount)} refunded` : ''}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ padding: 12, borderRadius: 10, background: '#fff7ed', fontSize: 13, color: '#9a3412' }}>
        Policy: {a.policyRefund > 0
          ? `abhi cancel par ${a.refundPercent ?? 100}% (convenience fee chhod kar) — ${formatINR(policy)} refund.`
          : `cut-off (${fmtDateTime(a.cancelCutoffAt)}) nikal gaya — policy ke hisaab se refund ₹0. Zarurat ho to amount badal sakte hain.`}
        {' '}Seats turant free ho jayengi.
      </div>
      <div>
        <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Kaun cancel ho raha hai? {partial ? '(baaki passengers ki booking chalti rahegi)' : ''}</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {booking.passengers.map((p) => (
            <label key={p.seatNo} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 12.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={pick.includes(p.seatNo)} onChange={() => togglePick(p.seatNo)} /> Seat {p.seatNo} — {p.name}
            </label>
          ))}
        </div>
      </div>
      <div className="form-grid">
        <div className="form-field" style={{ gridColumn: '1 / -1' }}>
          <label>Reason *</label>
          <input className="form-control" maxLength={300} placeholder="e.g. Customer request, plans changed" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="form-field">
          <label>Refund amount (₹) — max {formatINR(max)}</label>
          <input type="number" min={0} max={max} step="0.01" className="form-control" value={refund} onChange={(e) => setRefund(e.target.value)} />
        </div>
        <div className="form-field">
          <label>Refund via</label>
          <input className="form-control" disabled value={`${methodLabel(booking.paymentMethod)} (original method)`} />
        </div>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button className="btn btn-outline" disabled={busy} onClick={onBack}>Back</button>
        <button className="btn btn-danger" style={{ background: '#e11d48', color: '#fff' }} disabled={!valid || busy} onClick={submit}>
          {busy && <Loader2 size={15} className="spin" />} Confirm Cancellation
        </button>
      </div>
    </div>
  );
}

function ReschedulePanel({ booking, onDone, onBack }) {
  const n = booking.passengers.length;
  const [date, setDate] = useState(booking.travelDate >= todayIST() ? booking.travelDate : todayIST());
  const [trips, setTrips] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [trip, setTrip] = useState(null);
  const [seatMap, setSeatMap] = useState(null);
  const [seats, setSeats] = useState([]);
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState(booking.paymentMethod);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setTrips(null); setTrip(null); setSeatMap(null); setSeats([]); setError('');
    tripsApi.search({ route: booking.route, date })
      .then((r) => { setTrips(r.data.items); setPricing(r.data.pricing); })
      .catch((e) => { setTrips([]); setError(e.message); });
  }, [booking.route, date]);

  useEffect(() => {
    if (!trip) return;
    setSeatMap(null); setSeats([]);
    schedulesApi.seats(trip.scheduleId, date).then((r) => setSeatMap(r.data)).catch((e) => setError(e.message));
  }, [trip, date]);

  const sameTrip = trip && trip.scheduleId === booking.schedule && date === booking.travelDate;
  const own = sameTrip ? booking.seats : [];
  const quote = trip && pricing ? quoteFare(trip.seatFare ?? trip.baseFare, n, pricing, booking.fare.convenienceFee, booking.fare.couponRule) : null;
  const diff = quote ? money(quote.total - booking.fare.total) : 0;
  const unchanged = sameTrip && [...seats].join() === booking.seats.join();
  const valid = trip && seats.length === n && !unchanged;

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const body = { scheduleId: trip.scheduleId, travelDate: date, seats, reason: reason.trim() };
      if (diff > 0) { body.paymentMethod = method; if (reference.trim()) body.paymentReference = reference.trim(); }
      const r = await bookingsApi.reschedule(booking._id, body);
      const d = r.data.fareDifference;
      onDone(r.data.booking, `Booking rescheduled${d > 0 ? `, ${formatINR(d)} collected` : d < 0 ? `, ${formatINR(-d)} refunded` : ''}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 13, color: '#475569' }}>
        Same route ({booking.trip.fromCity} → {booking.trip.toCity}) par dusri date, time ya bus chuniye, phir {n} seat(s).
        Naya kiraya lagega; convenience fee dobara nahi lagegi.
      </div>
      <div className="form-field" style={{ maxWidth: 220 }}>
        <label>New travel date</label>
        <input type="date" min={todayIST()} className="form-control" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </div>
      {!trips ? (
        <div style={{ textAlign: 'center', padding: 12 }}><Loader2 size={18} className="spin" /></div>
      ) : trips.length === 0 ? (
        <div style={{ fontSize: 13, color: '#94a3b8', padding: 8 }}>Is date par is route ki koi bus available nahi hai.</div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {trips.map((t) => (
            <TripCard key={t.scheduleId} trip={t} active={trip?.scheduleId === t.scheduleId} onClick={() => setTrip(t)}
              note={t.scheduleId === booking.schedule && date === booking.travelDate ? 'current trip' : undefined} />
          ))}
        </div>
      )}
      {trip && (seatMap ? (
        <SeatPicker seatNumbers={seatMap.seatNumbers} booked={[...seatMap.booked, ...(seatMap.held || [])]} own={own} selected={seats} max={n}
          onToggle={(s) => setSeats((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))} />
      ) : <div style={{ textAlign: 'center' }}><Loader2 size={18} className="spin" /></div>)}
      {quote && (
        <div style={{ padding: 12, borderRadius: 10, background: diff > 0 ? '#fff7ed' : diff < 0 ? '#ecfdf3' : '#f1f5f9', fontSize: 13 }}>
          <Row label="Current total">{formatINR(booking.fare.total)}</Row>
          <Row label="New total">{formatINR(quote.total)}</Row>
          <Row label={diff > 0 ? 'Customer pays extra' : diff < 0 ? 'Refund to customer' : 'Difference'} strong>{formatINR(Math.abs(diff))}</Row>
        </div>
      )}
      <div className="form-grid">
        <div className="form-field" style={{ gridColumn: '1 / -1' }}>
          <label>Reason (optional)</label>
          <input className="form-control" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        {diff > 0 && (
          <>
            <div className="form-field">
              <label>Extra amount collected via</label>
              <select className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
                {PAYMENT_METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Reference (UPI / txn id)</label>
              <input className="form-control" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          </>
        )}
      </div>
      {unchanged && seats.length === n && <div style={{ fontSize: 12.5, color: '#d97706' }}>Same trip aur same seats — kuch badla nahi.</div>}
      <ErrorBox>{error}</ErrorBox>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <button className="btn btn-outline" disabled={busy} onClick={onBack}>Back</button>
        <button className="btn btn-primary" disabled={!valid || busy} onClick={submit}>
          {busy && <Loader2 size={15} className="spin" />} Confirm Reschedule
        </button>
      </div>
    </div>
  );
}

/** Full booking view with cancel / reschedule / print. `initialPanel` = 'cancel' | 'reschedule'. */
export function BookingDetailModal({ bookingId, initialPanel = 'view', onClose, onChanged, notify }) {
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState(initialPanel);

  useEffect(() => {
    setBooking(null);
    setError('');
    bookingsApi.get(bookingId).then((r) => setBooking(r.data.booking)).catch((e) => setError(e.message));
  }, [bookingId]);

  const done = (b, msg) => {
    setBooking(b);
    setPanel('view');
    notify?.(msg);
    onChanged?.();
  };

  const title = booking ? `Booking ${booking.bookingNo}` : 'Booking';
  const subtitle = booking ? `PNR ${booking.pnr} • booked ${fmtDateTime(booking.createdAt)} via ${booking.channel}` : undefined;
  const a = booking?.actions;

  const footer = booking && panel === 'view' ? (
    <>
      <button className="btn btn-outline" onClick={() => window.print()}><Printer size={15} /> Print</button>
      {a.canReschedule && <button className="btn btn-outline" onClick={() => setPanel('reschedule')}><RefreshCw size={15} /> Reschedule</button>}
      {a.canCancel && <button className="btn btn-outline" style={{ color: '#e11d48', borderColor: '#fecdd3' }} onClick={() => setPanel('cancel')}><XCircle size={15} /> Cancel Booking</button>}
    </>
  ) : null;

  return (
    <Modal open onClose={onClose} title={panel === 'cancel' ? `Cancel ${title}` : panel === 'reschedule' ? `Reschedule ${title}` : title} subtitle={subtitle} maxWidth={760} footer={footer}>
      {error && <ErrorBox>{error}</ErrorBox>}
      {!booking && !error && <div style={{ textAlign: 'center', padding: 24 }}><Loader2 size={20} className="spin" /></div>}
      {booking && panel === 'cancel' && <CancelPanel booking={booking} onDone={done} onBack={() => setPanel('view')} />}
      {booking && panel === 'reschedule' && <ReschedulePanel booking={booking} onDone={done} onBack={() => setPanel('view')} />}
      {booking && panel === 'view' && <BookingView booking={booking} />}
    </Modal>
  );
}

function BookingView({ booking: b }) {
  const paidRows = useMemo(() => b.payments || [], [b.payments]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <StatusBadge status={bookingLabel(b)} />
        <StatusBadge status={paymentLabel(b.paymentStatus)} />
        {b.reschedules?.length > 0 && <span className="status-badge badge-info">Rescheduled ×{b.reschedules.length}</span>}
      </div>

      <div style={{ padding: 14, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <div style={{ fontWeight: 800, fontSize: 16 }}>{b.trip.fromCity} → {b.trip.toCity}</div>
        <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
          {fmtDate(b.travelDate)} • departs {to12h(b.trip.departureTime)} • {b.trip.operatorName}
        </div>
        <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
          {b.trip.busName} ({b.trip.busType}) • {b.trip.busRegNo} • Boarding: {b.boardingPoint || '—'} • Dropping: {b.droppingPoint || '—'}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Passengers ({b.passengers.length})</div>
          {b.passengers.map((p) => (
            <div key={p.seatNo} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px dashed #e2e8f0', fontSize: 13 }}>
              <span>{p.name} <span style={{ color: '#64748b' }}>({p.age}, {p.gender})</span></span>
              <strong>Seat {p.seatNo}</strong>
            </div>
          ))}
          <div style={{ fontWeight: 700, margin: '14px 0 6px' }}>Contact</div>
          <div style={{ fontSize: 13 }}>{b.contact.name}</div>
          <div style={{ fontSize: 12.5, color: '#64748b' }}>{[b.contact.phone, b.contact.email].filter(Boolean).join(' • ')}</div>
        </div>
        <div>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Fare</div>
          <Row label={`Seats (${b.seats.length} × ${formatINR(b.fare.seatFare)})`}>{formatINR(b.fare.seatTotal)}</Row>
          {b.fare.discount > 0 && <Row label={`Discount ${b.fare.couponCode}`}>−{formatINR(b.fare.discount)}</Row>}
          <Row label="Convenience fee">{formatINR(b.fare.convenienceFee)}</Row>
          <Row label={`GST (${b.fare.gstRate}%)`}>{formatINR(b.fare.gst)}</Row>
          <Row label="Total" strong>{formatINR(b.fare.total)}</Row>
          <div style={{ borderTop: '1px solid #e2e8f0', marginTop: 6, paddingTop: 6 }}>
            <Row label="Paid">{formatINR(b.amounts.paid)}</Row>
            {b.amounts.refunded > 0 && <Row label="Refunded">−{formatINR(b.amounts.refunded)}</Row>}
            <Row label="Net received" strong>{formatINR(b.amounts.net)}</Row>
          </div>
        </div>
      </div>

      {b.cancelledPassengers?.length > 0 && (
        <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: '#fff1f2', fontSize: 12.5 }}>
          <strong style={{ color: '#be123c' }}>Cancelled passengers:</strong>{' '}
          {b.cancelledPassengers.map((p) => `Seat ${p.seatNo} ${p.name} (${fmtDateTime(p.at)}, refund ${formatINR(p.refundAmount || 0)})`).join(' • ')}
        </div>
      )}
      {b.status === 'cancelled' && b.cancellation && (
        <div style={{ padding: 12, borderRadius: 10, background: '#fff1f2', fontSize: 13 }}>
          <strong style={{ color: '#be123c' }}>Cancelled</strong> on {fmtDateTime(b.cancellation.at)} by {personName(b.cancellation.by)} —
          “{b.cancellation.reason}”. Refund: {formatINR(b.cancellation.refundAmount || 0)}
        </div>
      )}

      {b.reschedules?.length > 0 && (
        <div>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Reschedule history</div>
          {b.reschedules.map((r, i) => (
            <div key={i} style={{ fontSize: 12.5, padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
              {fmtDateTime(r.at)}: {fmtDate(r.from.travelDate)} {to12h(r.from.departureTime)} (seats {r.from.seats.join(', ')})
              {' → '}{fmtDate(r.to.travelDate)} {to12h(r.to.departureTime)} (seats {r.to.seats.join(', ')})
              {r.fareDifference !== 0 && <strong> • {r.fareDifference > 0 ? '+' : '−'}{formatINR(Math.abs(r.fareDifference))}</strong>}
              {r.reason && <span style={{ color: '#64748b' }}> — {r.reason}</span>}
            </div>
          ))}
        </div>
      )}

      <div>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Payments ledger</div>
        <table className="admin-table">
          <thead><tr><th>When</th><th>Type</th><th>Method</th><th>Reference</th><th>Amount</th></tr></thead>
          <tbody>
            {paidRows.map((p) => (
              <tr key={p._id}>
                <td>{fmtDateTime(p.createdAt)}</td>
                <td>{p.kind === 'refund' ? <span style={{ color: '#7c3aed', fontWeight: 600 }}>Refund</span> : 'Payment'}</td>
                <td>{methodLabel(p.method)}</td>
                <td style={{ fontSize: 12 }}>{p.reference || '—'}</td>
                <td style={{ fontWeight: 700 }}>{p.kind === 'refund' ? '−' : ''}{formatINR(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
