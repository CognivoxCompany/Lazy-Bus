import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Loader2, Tag, Users, X, ShieldAlert } from 'lucide-react';
import { busApi } from '../../api/bus.api';
import { bookingApi } from '../../api/booking.api';
import { couponApi } from '../../api/coupon.api';
import { customerApi } from '../../api/public.api';
import { useAuth } from '../../context/AuthContext';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

function useCountdown(expiresAt) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!expiresAt) return undefined;
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  const mins = String(Math.floor(left / 60)).padStart(2, '0');
  const secs = String(left % 60).padStart(2, '0');
  return { left, text: `${mins}:${secs}` };
}

export default function PassengerDetails() {
  usePageTitle('Passenger details');
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings } = useOutletContext();

  const scheduleId = params.get('scheduleId') || '';
  const date = params.get('date') || '';
  const stateData = location.state || {};

  const [trip, setTrip] = useState(stateData.trip || null);
  const [hold, setHold] = useState(stateData.hold || null);
  const [savedPassengers, setSavedPassengers] = useState([]);
  const [offers, setOffers] = useState([]);
  const [boardingPoint, setBoardingPoint] = useState(params.get('boarding') || stateData.boardingPoint || '');
  const [droppingPoint, setDroppingPoint] = useState(params.get('dropping') || stateData.droppingPoint || '');

  const [passengers, setPassengers] = useState([]);
  const [contact, setContact] = useState({
    name: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
    phone: (user?.contactPhone || user?.phone || '').replace(/^\+91/, ''),
    email: user?.email || '',
  });
  const [whatsappUpdates, setWhatsappUpdates] = useState(true);
  const [gstInvoice, setGstInvoice] = useState(false);
  const [gstDetails, setGstDetails] = useState({ gstin: '', businessName: '' });
  const [paymentMethod, setPaymentMethod] = useState('upi');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [quote, setQuote] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const timer = useCountdown(hold?.expiresAt);

  useEffect(() => {
    if (!scheduleId || !date) {
      setLoading(false);
      setError('Missing trip information.');
      return;
    }
    let alive = true;
    setLoading(true);
    Promise.all([
      trip ? Promise.resolve({ data: trip }) : busApi.details(scheduleId, date),
      busApi.myHold(scheduleId, date),
      customerApi.passengers().catch(() => ({ data: { passengers: [] } })),
      couponApi.offers().catch(() => ({ data: { items: [] } })),
    ])
      .then(([dRes, hRes, pRes, oRes]) => {
        if (!alive) return;
        const t = dRes.data;
        const h = hRes.data.hold;
        setTrip(t);
        setHold(h);
        setSavedPassengers(pRes.data?.passengers || []);
        setOffers(oRes.data?.items || []);
        if (!boardingPoint) setBoardingPoint(t.points?.boarding?.[0]?.name || t.route.fromCity);
        if (!droppingPoint) setDroppingPoint(t.points?.dropping?.[t.points.dropping.length - 1]?.name || t.route.toCity);
        if (h?.seats?.length) {
          setPassengers((prev) => (prev.length === h.seats.length ? prev : h.seats.map((seatNo) => ({
            seatNo, name: '', age: '', gender: 'male',
          }))));
        }
      })
      .catch((e) => {
        if (alive) setError(e.message || 'Could not load your seat selection.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, [scheduleId, date]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchQuote = async (codeToTry = appliedCoupon) => {
    if (!hold?.seats?.length) return;
    try {
      const r = await bookingApi.quote({
        scheduleId,
        travelDate: date,
        seats: hold.seats,
        couponCode: codeToTry || undefined,
        paymentMethod,
        phone: contact.phone || undefined,
      });
      setQuote(r.data);
      setCouponError('');
      if (codeToTry) setAppliedCoupon(r.data.coupon?.code || codeToTry);
    } catch (e) {
      setCouponError(e.message || 'Could not apply coupon.');
      if (codeToTry) {
        setAppliedCoupon('');
        const fallback = await bookingApi.quote({ scheduleId, travelDate: date, seats: hold.seats, paymentMethod }).catch(() => null);
        if (fallback) setQuote(fallback.data);
      }
    }
  };

  useEffect(() => {
    if (hold?.seats?.length) {
      fetchQuote(appliedCoupon);
    }
  }, [hold?.seats?.join(','), paymentMethod]); // eslint-disable-line react-hooks/exhaustive-deps

  const paymentOptions = useMemo(() => ([
    { id: 'upi', label: 'UPI (GPay, PhonePe, Paytm)', enabled: settings.upiEnabled !== false },
    { id: 'card', label: 'Credit / Debit Card', enabled: true },
    { id: 'netbanking', label: 'Net Banking', enabled: true },
    { id: 'wallet', label: 'Wallets', enabled: settings.walletEnabled !== false },
  ]), [settings]);

  const fillPassenger = (idx, sp) => {
    setPassengers((prev) => prev.map((p, i) => (i === idx ? {
      ...p,
      name: sp.name,
      age: String(sp.age),
      gender: sp.gender,
    } : p)));
  };

  const applyCoupon = (code) => {
    const c = (code || couponInput).trim().toUpperCase();
    if (!c) return;
    setCouponInput(c);
    fetchQuote(c);
  };

  const removeCoupon = () => {
    setCouponInput('');
    setAppliedCoupon('');
    setCouponError('');
    fetchQuote('');
  };

  const releaseAndBack = async () => {
    try { await busApi.releaseHold(scheduleId, date); } catch { /* ignore */ }
    navigate(`/bus/${scheduleId}?date=${date}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!hold?.seats?.length || timer.left === 0) {
      setError('Your seat hold has expired. Please select your seats again.');
      return;
    }
    for (const p of passengers) {
      if (!p.name.trim() || p.name.trim().length < 2) return setError(`Enter full name for seat ${p.seatNo}.`);
      const age = Number(p.age);
      if (!Number.isInteger(age) || age < 1 || age > 120) return setError(`Enter a valid age (1–120) for seat ${p.seatNo}.`);
    }
    if (!contact.phone.trim()) return setError('Enter contact mobile number.');

    setSubmitting(true);
    try {
      const payload = {
        scheduleId,
        travelDate: date,
        passengers: passengers.map((p) => ({
          name: p.name.trim(),
          age: Number(p.age),
          gender: p.gender,
          seatNo: p.seatNo,
        })),
        contact: {
          name: contact.name.trim() || passengers[0].name.trim(),
          phone: contact.phone.trim(),
          email: contact.email.trim(),
        },
        boardingPoint,
        droppingPoint,
        couponCode: appliedCoupon || undefined,
        paymentMethod,
        whatsappUpdates,
        gstInvoice,
        gstDetails: gstInvoice ? gstDetails : undefined,
      };
      const res = await bookingApi.createCheckout(payload);
      navigate(`/booking/payment/${res.data.checkout._id}`, {
        state: { checkout: res.data.checkout, payment: res.data.payment, trip },
      });
    } catch (e2) {
      setError(e2.message || 'Could not start checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '40px 20px' }}>
        <div className="skeleton" style={{ height: 420 }} />
      </div>
    );
  }

  if (!hold || !hold.seats?.length || !trip) {
    return (
      <div className="site-container" style={{ padding: '48px 20px' }}>
        <div className="site-card notice">
          <ShieldAlert size={36} color="var(--warning)" />
          <h2 style={{ fontSize: 18, marginTop: 10, color: 'var(--text-primary)' }}>No active seat hold</h2>
          <p style={{ marginTop: 6 }}>{error || 'Your selected seats expired or were released. Please pick your seats again.'}</p>
          <Link to={scheduleId && date ? `/bus/${scheduleId}?date=${date}` : '/search'} className="btn-site primary" style={{ marginTop: 16 }}>
            Select seats again
          </Link>
        </div>
      </div>
    );
  }

  const fare = quote?.fare;

  return (
    <>
      <div className="page-hero" style={{ padding: '26px 0' }}>
        <div className="site-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <button type="button" onClick={releaseAndBack} style={{ background: 'none', border: 'none', color: '#dbeafe', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
              <ArrowLeft size={15} /> Change seats
            </button>
            <h1>Passenger details</h1>
            <p>{trip.route.fromCity} → {trip.route.toCity} • {date} • Seats: {hold.seats.join(', ')}</p>
          </div>
          <div className="hold-timer-pill">
            <Clock size={15} /> Seats held for <strong>{timer.text}</strong>
          </div>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 56 }}>
        <form className="seat-page-grid" onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gap: 18 }}>
            <div className="site-card" style={{ padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}><Users size={17} style={{ verticalAlign: -3 }} /> Traveller details</h2>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Name as on government ID</span>
              </div>

              {passengers.map((p, idx) => (
                <div key={p.seatNo} className="passenger-box">
                  <div className="passenger-box-head">
                    <strong>Passenger {idx + 1} • Seat {p.seatNo}</strong>
                    {savedPassengers.length > 0 && (
                      <div className="quick-fill-row">
                        <span>Quick fill:</span>
                        {savedPassengers.slice(0, 4).map((sp) => (
                          <button key={sp._id} type="button" className="mini-chip" onClick={() => fillPassenger(idx, sp)}>
                            {sp.name}{sp.isSelf ? ' (Me)' : ''}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="passenger-fields">
                    <div className="auth-field" style={{ marginTop: 0 }}>
                      <label>Full name</label>
                      <input
                        value={p.name}
                        placeholder="e.g. Rahul Sharma"
                        onChange={(e) => setPassengers((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                        required
                      />
                    </div>
                    <div className="auth-field" style={{ marginTop: 0 }}>
                      <label>Age</label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={p.age}
                        placeholder="25"
                        onChange={(e) => setPassengers((prev) => prev.map((x, i) => (i === idx ? { ...x, age: e.target.value } : x)))}
                        required
                      />
                    </div>
                    <div className="auth-field" style={{ marginTop: 0 }}>
                      <label>Gender</label>
                      <select
                        className="form-control"
                        style={{ height: 48 }}
                        value={p.gender}
                        onChange={(e) => setPassengers((prev) => prev.map((x, i) => (i === idx ? { ...x, gender: e.target.value } : x)))}
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="site-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Contact &amp; ticket delivery</h2>
              <p className="muted-p">Your e-ticket and live updates will be sent here.</p>
              <div className="passenger-fields" style={{ marginTop: 14 }}>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Contact name</label>
                  <input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="Full name" />
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Mobile number</label>
                  <input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="9876543210" required />
                </div>
                <div className="auth-field" style={{ marginTop: 0 }}>
                  <label>Email address</label>
                  <input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="you@example.com" />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 16 }}>
                <label className="check-row">
                  <input type="checkbox" checked={whatsappUpdates} onChange={(e) => setWhatsappUpdates(e.target.checked)} />
                  <span>Send booking updates on WhatsApp</span>
                </label>
                <label className="check-row">
                  <input type="checkbox" checked={gstInvoice} onChange={(e) => setGstInvoice(e.target.checked)} />
                  <span>I need a GST invoice</span>
                </label>
              </div>

              {gstInvoice && (
                <div className="passenger-fields" style={{ marginTop: 14, gridTemplateColumns: '1fr 1fr' }}>
                  <div className="auth-field" style={{ marginTop: 0 }}>
                    <label>GSTIN (15 characters)</label>
                    <input
                      value={gstDetails.gstin}
                      maxLength={15}
                      placeholder="27AABCU9603R1ZM"
                      onChange={(e) => setGstDetails({ ...gstDetails, gstin: e.target.value.toUpperCase() })}
                    />
                  </div>
                  <div className="auth-field" style={{ marginTop: 0 }}>
                    <label>Business name</label>
                    <input
                      value={gstDetails.businessName}
                      placeholder="Company Pvt Ltd"
                      onChange={(e) => setGstDetails({ ...gstDetails, businessName: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="site-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Payment method</h2>
              <div className="pay-method-grid">
                {paymentOptions.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!m.enabled}
                    className={`pay-method-btn${paymentMethod === m.id ? ' active' : ''}`}
                    onClick={() => setPaymentMethod(m.id)}
                  >
                    <strong>{m.label}</strong>
                    {!m.enabled && <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Currently unavailable</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <aside className="site-card booking-side">
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 12 }}>Fare summary</h3>

            <div className="coupon-box">
              <div className="coupon-input-row">
                <Tag size={15} color="var(--primary)" />
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  disabled={Boolean(appliedCoupon)}
                />
                {appliedCoupon ? (
                  <button type="button" className="link-btn" onClick={removeCoupon}><X size={15} /></button>
                ) : (
                  <button type="button" className="link-btn" onClick={() => applyCoupon()}>Apply</button>
                )}
              </div>
              {couponError && <p style={{ color: 'var(--danger)', fontSize: 12.5, marginTop: 6 }}>{couponError}</p>}
              {quote?.coupon && (
                <p style={{ color: 'var(--success)', fontSize: 12.5, fontWeight: 700, marginTop: 6 }}>
                  {quote.coupon.code} applied — you save {inr(quote.coupon.discount)}!
                </p>
              )}
              {!appliedCoupon && offers.length > 0 && (
                <div className="quick-fill-row" style={{ marginTop: 8 }}>
                  {offers.slice(0, 3).map((o) => (
                    <button key={o.code} type="button" className="mini-chip" onClick={() => applyCoupon(o.code)}>
                      {o.code} ({o.offerText})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {fare && (
              <div className="side-summary-box">
                <div className="row-kv"><span>Seat total ({hold.seats.length})</span><span>{inr(fare.seatTotal)}</span></div>
                {fare.discount > 0 && (
                  <div className="row-kv" style={{ color: 'var(--success)' }}><span>Coupon discount</span><span>-{inr(fare.discount)}</span></div>
                )}
                <div className="row-kv"><span>Convenience fee</span><span>{inr(fare.convenienceFee)}</span></div>
                <div className="row-kv"><span>GST ({fare.gstRate}%)</span><span>{inr(fare.gst)}</span></div>
                <div className="row-kv total"><span>Total payable</span><strong>{inr(fare.total)}</strong></div>
              </div>
            )}

            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 10 }}>
              <div>Boarding: <strong>{boardingPoint}</strong></div>
              <div>Dropping: <strong>{droppingPoint}</strong></div>
            </div>

            {error && <div className="msg error">{error}</div>}

            <button type="submit" className="btn-site primary block" style={{ marginTop: 16, height: 48 }} disabled={submitting || timer.left === 0}>
              {submitting ? <Loader2 size={17} className="spin" /> : null}
              Proceed to pay {fare ? inr(fare.total) : ''}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </aside>
        </form>
      </div>
    </>
  );
}
