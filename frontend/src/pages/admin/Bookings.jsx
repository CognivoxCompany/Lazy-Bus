import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Ticket, CheckCircle2, XCircle, RotateCcw, Plus, Search, Eye, RefreshCw, Wallet, ArrowLeft, Loader2, CalendarCheck, IndianRupee,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { Pager, ErrorBox, EmptyRow } from '../../components/admin/Pager';
import { useAdminData } from '../../context/AdminDataContext';
import { useServerList } from '../../hooks/useServerList';
import { bookingsApi, paymentsApi, routesApi, schedulesApi, tripsApi } from '../../api/fleet.api';
import { formatINR } from '../../utils/formatters';
import {
  BookingDetailModal, SeatPicker, TripCard, PAYMENT_METHODS, methodLabel, todayIST, fmtDate, fmtDateTime, to12h,
  bookingLabel, paymentLabel, personName,
} from '../../components/admin/BookingParts';

/* ------------------------------------------------------------------ */
/* Lists: all bookings, cancellations, reschedules                     */
/* ------------------------------------------------------------------ */

const TABS = [
  ['', 'All'],
  ['upcoming', 'Upcoming'],
  ['completed', 'Completed'],
  ['cancelled', 'Cancelled'],
  ['rescheduled', 'Rescheduled'],
];

const PAGE_META = {
  list: { crumb: 'All Bookings', title: 'Booking Management', icon: Ticket, sub: 'Saari bookings — search, details, cancel aur reschedule.' },
  cancellations: { crumb: 'Cancellations', title: 'Cancellations', icon: RotateCcw, sub: 'Cancel hui bookings, kisne cancel ki aur kitna refund gaya.' },
  reschedules: { crumb: 'Reschedules', title: 'Reschedules', icon: RefreshCw, sub: 'Jin bookings ki date, bus ya seat badli gayi — aur kiraye ka farak.' },
};

function BookingList({ mode }) {
  const navigate = useNavigate();
  const { notify } = useAdminData();
  const [params, setParams] = useSearchParams();
  const fixedView = mode === 'cancellations' ? 'cancelled' : mode === 'reschedules' ? 'rescheduled' : null;
  const [tab, setTab] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const view = fixedView || tab;
  const list = useServerList(bookingsApi.list, {
    filters: { view, paymentMethod, travelFrom: travelDate, travelTo: travelDate },
  });
  const openId = params.get('id');
  const [panel, setPanel] = useState('view');
  const open = (id, p = 'view') => { setPanel(p); setParams({ id }); };
  const close = () => setParams({});

  const s = list.summary || {};
  const meta = PAGE_META[mode];
  const Icon = meta.icon;

  return (
    <div>
      <div className="breadcrumb-row"><span>Bookings</span><span>&gt;</span><strong>{meta.crumb}</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Icon size={22} /></div>
          <div>
            <h1 className="page-title">{meta.title}</h1>
            <p className="page-subtitle">{meta.sub}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/admin/bookings/new')}>
          <Plus size={16} /><span>Add New Booking</span>
        </button>
      </div>

      <div className="kpi-grid">
        {mode === 'list' && (
          <>
            <StatCard label="Total Bookings" value={s.total ?? '—'} tone="blue" icon={Ticket} />
            <StatCard label="Upcoming Trips" value={s.upcoming ?? '—'} tone="green" icon={CalendarCheck} />
            <StatCard label="Completed" value={s.completed ?? '—'} tone="purple" icon={CheckCircle2} />
            <StatCard label="Net Revenue" value={formatINR(s.net)} sub={s.refunded ? `${formatINR(s.refunded)} refunded` : undefined} tone="amber" icon={IndianRupee} />
          </>
        )}
        {mode === 'cancellations' && (
          <>
            <StatCard label="Cancelled Bookings" value={s.cancelled ?? '—'} tone="amber" icon={XCircle} />
            <StatCard label="Cancellation Rate" value={s.total ? `${Math.round((s.cancelled / s.total) * 1000) / 10}%` : '—'} tone="blue" icon={RotateCcw} />
            <StatCard label="Total Refunded" value={formatINR(s.refunded)} sub={`${s.refunds ?? 0} refund(s)`} tone="purple" icon={Wallet} />
          </>
        )}
        {mode === 'reschedules' && (
          <>
            <StatCard label="Rescheduled Bookings" value={s.rescheduled ?? '—'} tone="blue" icon={RefreshCw} />
            <StatCard label="Upcoming Trips" value={s.upcoming ?? '—'} tone="green" icon={CalendarCheck} />
          </>
        )}
      </div>

      {mode === 'list' && (
        <div className="pill-tabs">
          {TABS.map(([k, l]) => (
            <button key={k} className={`pill-tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
              {l}{k && s[k] !== undefined ? ` (${s[k]})` : ''}
            </button>
          ))}
        </div>
      )}

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search booking no, PNR, name, phone, city, bus no..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
        <input type="date" className="filter-select" title="Travel date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} />
        <select className="filter-select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
          <option value="">All Payment Modes</option>
          {PAYMENT_METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>

      <ErrorBox>{list.error}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Passenger</th>
                <th>Trip</th>
                <th>Travel</th>
                <th>Seats</th>
                <th>Amount</th>
                {mode === 'cancellations' ? <th>Cancellation</th> : mode === 'reschedules' ? <th>Last change</th> : <th>Status</th>}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.items.length === 0 && (
                <EmptyRow colSpan={8} loading={list.loading}>
                  {list.search || paymentMethod || travelDate || tab ? 'Koi booking nahi mili.' : mode === 'list' ? 'Abhi koi booking nahi hai. "Add New Booking" se pehli booking banaiye.' : 'Abhi kuch nahi hai.'}
                </EmptyRow>
              )}
              {list.items.map((b) => {
                const last = b.reschedules?.[b.reschedules.length - 1];
                return (
                  <tr key={b._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{b.bookingNo}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>PNR {b.pnr} • {fmtDateTime(b.createdAt)}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.contact.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.contact.phone}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.trip.fromCity} → {b.trip.toCity}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{b.trip.operatorName} • {b.trip.busRegNo}</div>
                    </td>
                    <td>
                      <div>{fmtDate(b.travelDate)}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{to12h(b.trip.departureTime)}</div>
                    </td>
                    <td><strong>{b.seats.join(', ')}</strong></td>
                    <td>
                      <strong>{formatINR(b.fare.total)}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{methodLabel(b.paymentMethod)} • {paymentLabel(b.paymentStatus)}</div>
                    </td>
                    {mode === 'cancellations' ? (
                      <td style={{ maxWidth: 220 }}>
                        <div style={{ fontWeight: 600, color: '#7c3aed' }}>Refund {formatINR(b.cancellation?.refundAmount || 0)}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>{fmtDateTime(b.cancellation?.at)} • {personName(b.cancellation?.by)}</div>
                        <div style={{ fontSize: 11.5, color: '#475569' }}>“{b.cancellation?.reason}”</div>
                      </td>
                    ) : mode === 'reschedules' ? (
                      <td style={{ fontSize: 12 }}>
                        {last && (
                          <>
                            <div>{fmtDate(last.from.travelDate)} {to12h(last.from.departureTime)} → {fmtDate(last.to.travelDate)} {to12h(last.to.departureTime)}</div>
                            <div style={{ color: '#64748b' }}>
                              ×{b.reschedules.length} • {last.fareDifference === 0 ? 'no fare change' : `${last.fareDifference > 0 ? '+' : '−'}${formatINR(Math.abs(last.fareDifference))}`}
                            </div>
                          </>
                        )}
                      </td>
                    ) : (
                      <td>
                        <StatusBadge status={bookingLabel(b)} />
                        {b.reschedules?.length > 0 && <div style={{ fontSize: 11, color: '#1458e8', marginTop: 3 }}>rescheduled</div>}
                      </td>
                    )}
                    <td>
                      <div className="action-btn-group">
                        <button className="tbl-icon-btn" title="View" onClick={() => open(b._id)}><Eye size={14} /></button>
                        {bookingLabel(b) === 'Confirmed' && (
                          <>
                            <button className="tbl-icon-btn" title="Reschedule" onClick={() => open(b._id, 'reschedule')}><RefreshCw size={14} /></button>
                            <button className="tbl-icon-btn danger" title="Cancel" onClick={() => open(b._id, 'cancel')}><XCircle size={14} /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>

      {openId && <BookingDetailModal key={openId + panel} bookingId={openId} initialPanel={panel} onClose={close} onChanged={list.reload} notify={notify} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* New counter booking                                                 */
/* ------------------------------------------------------------------ */

const blankPax = () => ({ name: '', age: '', gender: 'male' });

function NewBooking() {
  const navigate = useNavigate();
  const { notify } = useAdminData();
  const [cities, setCities] = useState({ from: [], to: [] });
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState(todayIST());
  const [trips, setTrips] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [searching, setSearching] = useState(false);
  const [trip, setTrip] = useState(null);
  const [seatMap, setSeatMap] = useState(null);
  const [seats, setSeats] = useState([]);
  const [pax, setPax] = useState({});
  const [contact, setContact] = useState({ name: '', phone: '', email: '' });
  const [boarding, setBoarding] = useState('');
  const [dropping, setDropping] = useState('');
  const [method, setMethod] = useState('cash');
  const [reference, setReference] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState(null); // { code, name, fare } once the server accepted it
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    routesApi.list({ status: 'active', limit: 100 }).then((r) => {
      const uniq = (k) => [...new Set(r.data.items.map((x) => x[k]))].sort();
      setCities({ from: uniq('fromCity'), to: uniq('toCity') });
    }).catch(() => {});
  }, []);

  const search = async () => {
    setSearching(true);
    setError('');
    setTrip(null);
    setSeatMap(null);
    setSeats([]);
    try {
      const r = await tripsApi.search({ from: from.trim(), to: to.trim(), date });
      setTrips(r.data.items);
      setPricing(r.data.pricing);
    } catch (e) {
      setError(e.message);
      setTrips(null);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => { search(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pickTrip = async (t) => {
    setTrip(t);
    setSeats([]);
    setSeatMap(null);
    setBoarding(t.boardingPoints[0] || '');
    setDropping(t.droppingPoints[t.droppingPoints.length - 1] || '');
  };

  // Seats are sold per part of the route: reload the map whenever the trip or its stops change.
  useEffect(() => {
    if (!trip) return undefined;
    let live = true;
    schedulesApi.seats(trip.scheduleId, date, { boarding, dropping })
      .then((r) => live && setSeatMap(r.data))
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [trip, boarding, dropping]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSeat = (s) => {
    setSeats((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
    setPax((p) => (p[s] ? p : { ...p, [s]: blankPax() }));
  };
  const setP = (seat, k, v) => setPax((p) => ({ ...p, [seat]: { ...p[seat], [k]: v } }));
  // First passenger doubles as the contact person unless filled separately.
  const firstName = seats[0] ? pax[seats[0]]?.name : '';

  const applyCoupon = async (code) => {
    if (!code || !trip || !seats.length) return;
    setCouponBusy(true);
    setCouponError('');
    try {
      const r = await bookingsApi.quote({
        scheduleId: trip.scheduleId, travelDate: date, seatCount: seats.length, seats, couponCode: code, paymentMethod: method,
        ...(boarding && { boardingPoint: boarding }), ...(dropping && { droppingPoint: dropping }),
        ...(contact.phone.trim() && { phone: contact.phone.trim() }),
      });
      setCoupon({ ...r.data.coupon, fare: r.data.fare });
    } catch (e) {
      setCoupon(null);
      setCouponError(e.message);
    } finally {
      setCouponBusy(false);
    }
  };
  // Seats, trip, phone or payment method changed: check the applied coupon again on the new booking.
  const appliedCode = coupon?.code;
  useEffect(() => {
    if (!appliedCode) return undefined;
    if (!trip || !seats.length) { setCoupon(null); return undefined; }
    const t = setTimeout(() => applyCoupon(appliedCode), 400);
    return () => clearTimeout(t);
  }, [trip?.scheduleId, seats.join(), boarding, dropping, method, contact.phone]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fare from the server: it depends on the boarding / dropping stops and on seat vs sleeper berth.
  const [plainQuote, setPlainQuote] = useState(null);
  useEffect(() => {
    if (!trip || !seats.length) { setPlainQuote(null); return undefined; }
    let alive = true;
    const t = setTimeout(() => {
      bookingsApi.quote({
        scheduleId: trip.scheduleId, travelDate: date, seatCount: seats.length, seats, paymentMethod: method,
        ...(boarding && { boardingPoint: boarding }), ...(dropping && { droppingPoint: dropping }),
      }).then((r) => { if (alive) setPlainQuote(r.data.fare); }).catch((e) => { if (alive) { setPlainQuote(null); setError(e.message); } });
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [trip?.scheduleId, date, seats.join(), boarding, dropping, method]); // eslint-disable-line react-hooks/exhaustive-deps

  const quote = coupon?.fare && plainQuote && coupon.fare.seatTotal === plainQuote.seatTotal ? coupon.fare : plainQuote;
  const paxOk = seats.every((s) => (pax[s]?.name || '').trim().length >= 2 && pax[s]?.age !== '' && Number(pax[s]?.age) >= 0 && Number(pax[s]?.age) <= 120);
  const contactName = contact.name.trim() || (firstName || '').trim();
  const canSave = trip && seats.length > 0 && paxOk && contactName.length >= 2 && contact.phone.trim().length >= 8 && !saving;

  const save = async () => {
    setSaving(true);
    setError('');
    const body = {
      scheduleId: trip.scheduleId,
      travelDate: date,
      passengers: seats.map((s) => ({ name: pax[s].name.trim(), age: Number(pax[s].age), gender: pax[s].gender, seatNo: s })),
      contact: { name: contactName, phone: contact.phone.trim(), ...(contact.email.trim() && { email: contact.email.trim() }) },
      paymentMethod: method,
      ...(boarding && { boardingPoint: boarding }),
      ...(dropping && { droppingPoint: dropping }),
      ...(reference.trim() && { paymentReference: reference.trim() }),
      ...(coupon && { couponCode: coupon.code }),
    };
    try {
      const r = await bookingsApi.create(body);
      notify(`Booking ${r.data.booking.bookingNo} confirmed — PNR ${r.data.booking.pnr}`);
      navigate(`/admin/bookings?id=${r.data.booking._id}`);
    } catch (e) {
      setError(e.message);
      if (/already booked/i.test(e.message)) pickTrip(trip); // refresh the seat map
      if (/coupon/i.test(e.message)) { setCoupon(null); setCouponError(e.message); }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="breadcrumb-row"><span>Bookings</span><span>&gt;</span><strong>Add New Booking</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Plus size={22} /></div>
          <div>
            <h1 className="page-title">New Counter Booking</h1>
            <p className="page-subtitle">Trip dhundhiye, seat chuniye, passenger details bhariye — payment counter par liya jata hai.</p>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => navigate('/admin/bookings')}><ArrowLeft size={16} /><span>Back to Bookings</span></button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-field" style={{ flex: '1 1 160px' }}>
            <label>From</label>
            <input className="form-control" list="lb-from" placeholder="Any city" value={from} onChange={(e) => setFrom(e.target.value)} />
            <datalist id="lb-from">{cities.from.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div className="form-field" style={{ flex: '1 1 160px' }}>
            <label>To</label>
            <input className="form-control" list="lb-to" placeholder="Any city" value={to} onChange={(e) => setTo(e.target.value)} />
            <datalist id="lb-to">{cities.to.map((c) => <option key={c} value={c} />)}</datalist>
          </div>
          <div className="form-field" style={{ flex: '0 1 170px' }}>
            <label>Travel date</label>
            <input type="date" min={todayIST()} className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button className="btn btn-primary" disabled={searching || !date} onClick={search}>
            {searching ? <Loader2 size={15} className="spin" /> : <Search size={15} />} Search Buses
          </button>
        </div>
      </div>

      <ErrorBox>{error}</ErrorBox>

      <div className="split-grid-main">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header"><div className="card-title">1. Choose a bus {trips ? `(${trips.length} found)` : ''}</div></div>
            <div className="card-body" style={{ display: 'grid', gap: 8 }}>
              {searching && <div style={{ textAlign: 'center' }}><Loader2 size={18} className="spin" /></div>}
              {!searching && trips?.length === 0 && (
                <div style={{ fontSize: 13, color: '#94a3b8' }}>
                  Is date par koi bus nahi mili. Check kariye: route, bus, operator aur schedule active hon, aur schedule us din chalta ho.
                </div>
              )}
              {!searching && trips?.map((t) => (
                <TripCard key={t.scheduleId} trip={t} active={trip?.scheduleId === t.scheduleId} onClick={() => pickTrip(t)} />
              ))}
            </div>
          </div>

          {trip && (
            <div className="card">
              <div className="card-header"><div className="card-title">2. Select seats (max {pricing?.maxSeatsPerBooking})</div></div>
              <div className="card-body">
                {seatMap ? (
                  <SeatPicker seatNumbers={seatMap.seatNumbers} booked={[...seatMap.booked, ...(seatMap.held || [])]} selected={seats} max={pricing?.maxSeatsPerBooking} onToggle={toggleSeat} />
                ) : <div style={{ textAlign: 'center' }}><Loader2 size={18} className="spin" /></div>}
              </div>
            </div>
          )}

          {seats.length > 0 && (
            <div className="card">
              <div className="card-header"><div className="card-title">3. Passenger details</div></div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {seats.map((s) => (
                  <div key={s} style={{ display: 'grid', gridTemplateColumns: '70px 1fr 90px 120px', gap: 8, alignItems: 'center' }}>
                    <strong>Seat {s}</strong>
                    <input className="form-control" maxLength={80} placeholder="Full name" value={pax[s]?.name || ''} onChange={(e) => setP(s, 'name', e.target.value)} />
                    <input className="form-control" type="number" min={0} max={120} placeholder="Age" value={pax[s]?.age ?? ''} onChange={(e) => setP(s, 'age', e.target.value)} />
                    <select className="form-control" value={pax[s]?.gender || 'male'} onChange={(e) => setP(s, 'gender', e.target.value)}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                ))}
                <div className="form-grid" style={{ marginTop: 6 }}>
                  <div className="form-field">
                    <label>Contact name</label>
                    <input className="form-control" maxLength={80} placeholder={firstName || 'Same as first passenger'} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Mobile number *</label>
                    <input className="form-control" maxLength={20} placeholder="+91 98765 43210" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
                  </div>
                  <div className="form-field">
                    <label>Email (optional)</label>
                    <input className="form-control" maxLength={254} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
                  </div>
                  {trip.boardingPoints.length > 0 && (
                    <div className="form-field">
                      <label>Boarding point</label>
                      <select className="form-control" value={boarding} onChange={(e) => setBoarding(e.target.value)}>
                        {trip.boardingPoints.map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </div>
                  )}
                  {trip.droppingPoints.length > 0 && (
                    <div className="form-field">
                      <label>Dropping point</label>
                      <select className="form-control" value={dropping} onChange={(e) => setDropping(e.target.value)}>
                        {trip.droppingPoints.map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card" style={{ alignSelf: 'start', position: 'sticky', top: 16 }}>
          <div className="card-header"><div className="card-title">Booking Summary</div></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            {!trip ? (
              <div style={{ color: '#94a3b8' }}>Bus chuniye.</div>
            ) : (
              <>
                <div>
                  <div style={{ fontWeight: 700 }}>{trip.route.fromCity} → {trip.route.toCity}</div>
                  <div style={{ color: '#64748b' }}>{fmtDate(date)} • {to12h(trip.departureTime)} • {trip.operator.name}</div>
                  <div style={{ color: '#64748b' }}>{trip.bus.name} ({trip.bus.regNo})</div>
                </div>
                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 8 }}>
                  {[
                    [quote?.sleeperFare
                      ? `Seats (${seats.length}: seat ${formatINR(quote.seatFare)}, sleeper ${formatINR(quote.sleeperFare)})`
                      : `Seats (${seats.length} × ${formatINR(quote?.seatFare ?? trip.seatFare ?? trip.baseFare)})`, quote?.seatTotal || 0],
                    ...(quote?.discount > 0 ? [[`Coupon ${coupon?.code || ''}`, -quote.discount]] : []),
                    ['Convenience fee', quote ? quote.convenienceFee : 0],
                    [`GST (${pricing?.gstRate ?? 0}%)`, quote?.gst || 0],
                  ].map(([l, v]) => (
                    <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span style={{ color: '#64748b' }}>{l}</span><span style={v < 0 ? { color: '#16a34a', fontWeight: 600 } : undefined}>{v < 0 ? `−${formatINR(-v)}` : formatINR(v)}</span></div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, fontWeight: 800, fontSize: 15 }}>
                    <span>Total</span><span>{formatINR(quote?.total || 0)}</span>
                  </div>
                </div>
                <div className="form-field">
                  <label>Coupon code</label>
                  {coupon ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 10px', borderRadius: 8, background: '#ecfdf3', fontSize: 12.5 }}>
                      <span><strong style={{ color: '#15803d' }}>{coupon.code}</strong> applied — {formatINR(coupon.fare?.discount || 0)} off{couponBusy ? '…' : ''}</span>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => { setCoupon(null); setCouponInput(''); setCouponError(''); }}>Remove</button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input className="form-control" maxLength={20} placeholder="e.g. LAZY100" value={couponInput}
                        onChange={(e) => { setCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); setCouponError(''); }}
                        onKeyDown={(e) => e.key === 'Enter' && applyCoupon(couponInput)} />
                      <button type="button" className="btn btn-outline" disabled={!couponInput || !seats.length || couponBusy} onClick={() => applyCoupon(couponInput)}>
                        {couponBusy ? <Loader2 size={14} className="spin" /> : 'Apply'}
                      </button>
                    </div>
                  )}
                  {couponError && <span style={{ fontSize: 11.5, color: '#e11d48' }}>{couponError}</span>}
                  {!coupon && !couponError && couponInput && !seats.length && <span style={{ fontSize: 11.5, color: '#64748b' }}>Pehle seat chuniye.</span>}
                </div>
                <div className="form-field">
                  <label>Payment received via</label>
                  <select className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
                    {PAYMENT_METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </div>
                {method !== 'cash' && (
                  <div className="form-field">
                    <label>Reference (UPI / txn id)</label>
                    <input className="form-control" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} />
                  </div>
                )}
                <button className="btn btn-primary" disabled={!canSave} onClick={save}>
                  {saving && <Loader2 size={15} className="spin" />} Confirm Booking {quote ? `• ${formatINR(quote.total)}` : ''}
                </button>
                {seats.length > 0 && !canSave && !saving && (
                  <div style={{ fontSize: 11.5, color: '#d97706' }}>Har passenger ka naam (2+ akshar) aur umar, aur mobile number bhariye.</div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Refunds ledger                                                      */
/* ------------------------------------------------------------------ */

function Refunds() {
  const navigate = useNavigate();
  const [method, setMethod] = useState('');
  const filters = useMemo(() => ({ kind: 'refund', method }), [method]);
  const list = useServerList(paymentsApi.list, { filters });
  const s = list.summary?.refunds || {};

  return (
    <div>
      <div className="breadcrumb-row"><span>Bookings</span><span>&gt;</span><strong>Refunds</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Wallet size={22} /></div>
          <div>
            <h1 className="page-title">Refunds</h1>
            <p className="page-subtitle">Har refund jo diya gaya — cancellation ya reschedule ke kiraye ke farak se.</p>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Refunds Issued" value={s.count ?? '—'} tone="purple" icon={Wallet} />
        <StatCard label="Total Refunded" value={formatINR(s.amount)} tone="amber" icon={IndianRupee} />
        <StatCard label="Refunded (30 days)" value={formatINR(s.last30d)} tone="blue" icon={RotateCcw} />
      </div>

      <div className="filter-bar">
        <div className="filter-input-wrap">
          <Search size={16} color="#64748b" />
          <input placeholder="Search booking no, PNR, name, phone or reference..." value={list.search} onChange={(e) => list.setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="">All Methods</option>
          {PAYMENT_METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>

      <ErrorBox>{list.error}</ErrorBox>

      <div className="card">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Refunded on</th><th>Booking</th><th>Passenger</th><th>Trip</th><th>Reason</th><th>Method</th><th>Amount</th><th>By</th><th /></tr>
            </thead>
            <tbody>
              {list.items.length === 0 && <EmptyRow colSpan={9} loading={list.loading}>{list.search || method ? 'Koi refund nahi mila.' : 'Abhi tak koi refund nahi hua.'}</EmptyRow>}
              {list.items.map((p) => {
                const b = p.booking || {};
                return (
                  <tr key={p._id}>
                    <td>{fmtDateTime(p.createdAt)}</td>
                    <td><div style={{ fontWeight: 700 }}>{b.bookingNo || '—'}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>PNR {b.pnr}</div></td>
                    <td><div style={{ fontWeight: 600 }}>{b.contact?.name}</div><div style={{ fontSize: 11.5, color: '#64748b' }}>{b.contact?.phone}</div></td>
                    <td>{b.trip ? `${b.trip.fromCity} → ${b.trip.toCity}` : '—'}<div style={{ fontSize: 11.5, color: '#64748b' }}>{fmtDate(b.travelDate)}</div></td>
                    <td style={{ fontSize: 12, maxWidth: 200 }}>{b.status === 'cancelled' && b.cancellation?.reason ? `Cancelled: “${b.cancellation.reason}”` : 'Reschedule fare difference'}</td>
                    <td>{methodLabel(p.method)}</td>
                    <td style={{ fontWeight: 700, color: '#7c3aed' }}>{formatINR(p.amount)}</td>
                    <td style={{ fontSize: 12 }}>{personName(p.createdBy)}</td>
                    <td>{b._id && <button className="tbl-icon-btn" title="View booking" onClick={() => navigate(`/admin/bookings?id=${b._id}`)}><Eye size={14} /></button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pager pagination={list.pagination} onPage={list.setPage} />
      </div>
    </div>
  );
}

export default function Bookings({ mode = 'list' }) {
  if (mode === 'new') return <NewBooking />;
  if (mode === 'refunds') return <Refunds />;
  return <BookingList key={mode} mode={mode} />;
}
