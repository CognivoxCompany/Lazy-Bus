import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Clock, CreditCard, Loader2, ShieldCheck, ShieldAlert, ArrowLeft } from 'lucide-react';
import { bookingApi } from '../../api/booking.api';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function Payment() {
  usePageTitle('Complete payment');
  const { checkoutId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateData = location.state || {};
  const [checkout, setCheckout] = useState(stateData.checkout || null);
  const [payment] = useState(stateData.payment || null);
  const [trip] = useState(stateData.trip || null);
  const [loading, setLoading] = useState(!stateData.checkout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (checkout) return;
    let alive = true;
    bookingApi.getCheckout(checkoutId)
      .then((r) => { if (alive) setCheckout(r.data.checkout); })
      .catch((e) => { if (alive) setError(e.message || 'Could not load checkout.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [checkoutId, checkout]);

  useEffect(() => {
    if (!checkout?.expiresAt || checkout.status !== 'pending') return undefined;
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(checkout.expiresAt).getTime() - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [checkout]);

  const openRazorpay = async () => {
    if (!payment?.orderId || !payment?.keyId) {
      setError('Payment session details are missing. Please go back and start checkout again.');
      return;
    }
    setBusy(true);
    setError('');
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setBusy(false);
      setError('Could not load Razorpay Checkout. Check your internet connection.');
      return;
    }

    const rzp = new window.Razorpay({
      key: payment.keyId,
      amount: payment.amount,
      currency: payment.currency || 'INR',
      name: payment.name || 'LazyBus',
      description: payment.description || 'Bus ticket booking',
      order_id: payment.orderId,
      prefill: payment.prefill || {},
      theme: { color: '#1458e8' },
      handler: async (resp) => {
        try {
          const verified = await bookingApi.verifyPayment(checkout._id, {
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_signature: resp.razorpay_signature,
          });
          navigate(`/booking/success/${verified.data.booking._id}`, {
            replace: true,
            state: { booking: verified.data.booking },
          });
        } catch (e) {
          setError(e.message || 'Payment verification failed.');
          setBusy(false);
        }
      },
      modal: {
        ondismiss: () => setBusy(false),
      },
    });
    rzp.on('payment.failed', (resp) => {
      setError(resp.error?.description || 'Payment failed. You can try again.');
      setBusy(false);
    });
    rzp.open();
  };

  const handleAbandon = async () => {
    setBusy(true);
    try {
      await bookingApi.abandonCheckout(checkout._id);
    } catch { /* ignore if already expired */ }
    navigate(checkout?.scheduleId ? `/bus/${checkout.scheduleId}?date=${checkout.travelDate}` : '/search');
  };

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '48px 20px', maxWidth: 640 }}>
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  if (!checkout) {
    return (
      <div className="site-container" style={{ padding: '48px 20px', maxWidth: 560 }}>
        <div className="site-card notice">
          <ShieldAlert size={36} color="var(--danger)" />
          <h2 style={{ fontSize: 18, marginTop: 10, color: 'var(--text-primary)' }}>Checkout not found</h2>
          <p style={{ marginTop: 6 }}>{error || 'This payment session is unavailable.'}</p>
          <Link to="/bookings" className="btn-site primary" style={{ marginTop: 16 }}>My bookings</Link>
        </div>
      </div>
    );
  }

  const mins = String(Math.floor(left / 60)).padStart(2, '0');
  const secs = String(left % 60).padStart(2, '0');

  return (
    <>
      <div className="page-hero" style={{ padding: '28px 0' }}>
        <div className="site-container">
          <h1>Complete payment</h1>
          <p>
            {trip ? `${trip.route.fromCity} → ${trip.route.toCity} • ` : ''}
            {checkout.travelDate} • Seats: {checkout.seats.join(', ')}
          </p>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 28, paddingBottom: 60, maxWidth: 720 }}>
        <div className="site-card" style={{ padding: 26 }}>
          {checkout.status === 'paid' ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <ShieldCheck size={42} color="var(--success)" />
              <h2 style={{ fontSize: 20, marginTop: 10 }}>Payment already completed</h2>
              <p className="muted-p" style={{ marginTop: 6 }}>Your booking is confirmed.</p>
              <Link to={`/booking/success/${checkout.bookingId || checkout._id}`} className="btn-site primary" style={{ marginTop: 16 }}>
                View e-ticket
              </Link>
            </div>
          ) : checkout.status !== 'pending' || left === 0 ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <ShieldAlert size={42} color="var(--warning)" />
              <h2 style={{ fontSize: 20, marginTop: 10 }}>Payment session {checkout.status === 'pending' ? 'expired' : checkout.status}</h2>
              <p className="muted-p" style={{ marginTop: 6 }}>Your seats have been released. Please select seats again.</p>
              <Link to={`/bus/${checkout.scheduleId}?date=${checkout.travelDate}`} className="btn-site primary" style={{ marginTop: 16 }}>
                Select seats again
              </Link>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                <div>
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Amount to pay</span>
                  <div style={{ fontSize: 30, fontWeight: 800, color: 'var(--primary)' }}>{inr(checkout.fare.total)}</div>
                </div>
                <div className="hold-timer-pill dark">
                  <Clock size={15} /> Complete within <strong>{mins}:{secs}</strong>
                </div>
              </div>

              <div className="side-summary-box" style={{ marginTop: 18 }}>
                <div className="row-kv"><span>Passengers</span><strong>{checkout.passengers.map((p) => `${p.name} (${p.seatNo})`).join(', ')}</strong></div>
                <div className="row-kv"><span>Boarding</span><span>{checkout.boardingPoint}</span></div>
                <div className="row-kv"><span>Dropping</span><span>{checkout.droppingPoint}</span></div>
                <div className="row-kv"><span>Payment method</span><strong style={{ textTransform: 'uppercase' }}>{checkout.paymentMethod}</strong></div>
                <div className="row-kv"><span>Contact</span><span>{checkout.contact.phone}{checkout.contact.email ? ` • ${checkout.contact.email}` : ''}</span></div>
              </div>

              {error && <div className="msg error">{error}</div>}

              <div style={{ display: 'flex', gap: 12, marginTop: 22, flexWrap: 'wrap' }}>
                <button type="button" className="btn-site primary" style={{ flex: 1, height: 48 }} disabled={busy || !payment} onClick={openRazorpay}>
                  {busy ? <Loader2 size={17} className="spin" /> : <CreditCard size={17} />}
                  Pay {inr(checkout.fare.total)} securely
                </button>
                <button type="button" className="btn-site ghost" style={{ height: 48 }} disabled={busy} onClick={handleAbandon}>
                  <ArrowLeft size={16} /> Cancel &amp; release seats
                </button>
              </div>

              {!payment && (
                <p className="muted-p" style={{ fontSize: 12.5, marginTop: 12 }}>
                  Tip: If you refreshed this page, cancel and start checkout again to reopen Razorpay payment.
                </p>
              )}

              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={14} color="var(--success)" /> Secured by Razorpay. Seats stay reserved until the timer ends.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}
