import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, CalendarDays, CheckCircle2, Copy, Check, Loader2, MapPin,
  Printer, QrCode, ShieldAlert, Star, XCircle,
} from 'lucide-react';
import { bookingApi } from '../../api/booking.api';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const RATING_TAGS = [
  'on_time', 'clean_bus', 'comfortable_seats', 'polite_staff', 'safe_driving', 'good_ac',
  'late', 'dirty', 'rude_staff', 'rash_driving',
];

export default function TicketDetails() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [ratingInfo, setRatingInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [showCancel, setShowCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelMsg, setCancelMsg] = useState('');

  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState([]);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingMsg, setRatingMsg] = useState('');

  usePageTitle(booking ? `Ticket ${booking.pnr}` : 'E-Ticket');

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bRes, rRes] = await Promise.all([
        bookingApi.get(id),
        bookingApi.getRating(id).catch(() => ({ data: null })),
      ]);
      setBooking(bRes.data.booking);
      if (rRes.data) {
        setRatingInfo(rRes.data);
        if (rRes.data.rating) {
          setStars(rRes.data.rating.rating);
          setComment(rRes.data.rating.comment || '');
          setTags(rRes.data.rating.tags || []);
        }
      }
    } catch (e) {
      setError(e.message || 'Could not load ticket.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadTicket(); }, [loadTicket]);

  const copyPnr = async () => {
    try {
      await navigator.clipboard.writeText(booking.pnr);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* ignore */ }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    setCancelling(true);
    setError('');
    try {
      const r = await bookingApi.cancel(id, { reason: cancelReason });
      setBooking(r.data.booking);
      setCancelMsg(r.message || 'Booking cancelled.');
      setShowCancel(false);
    } catch (e2) {
      setError(e2.message || 'Could not cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  const handleRate = async (e) => {
    e.preventDefault();
    setRatingBusy(true);
    setRatingMsg('');
    setError('');
    try {
      const r = await bookingApi.rate(id, { rating: stars, comment, tags });
      setRatingMsg(r.message || 'Thanks for your rating!');
      await loadTicket();
    } catch (e2) {
      setError(e2.message || 'Could not submit rating.');
    } finally {
      setRatingBusy(false);
    }
  };

  const toggleTag = (t) => {
    if (tags.includes(t)) setTags(tags.filter((x) => x !== t));
    else if (tags.length < 6) setTags([...tags, t]);
  };

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '40px 20px', maxWidth: 860 }}>
        <div className="skeleton" style={{ height: 420 }} />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="site-container" style={{ padding: '48px 20px', maxWidth: 560 }}>
        <div className="site-card notice">
          <ShieldAlert size={36} color="var(--danger)" />
          <h2 style={{ fontSize: 18, marginTop: 10 }}>Ticket not found</h2>
          <p style={{ marginTop: 6 }}>{error}</p>
          <Link to="/bookings" className="btn-site primary" style={{ marginTop: 16 }}>Back to My bookings</Link>
        </div>
      </div>
    );
  }

  const isCancelled = booking.status === 'cancelled';

  return (
    <>
      <div className="page-hero no-print" style={{ padding: '26px 0' }}>
        <div className="site-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <Link to="/bookings" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#dbeafe', fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>
              <ArrowLeft size={15} /> All bookings
            </Link>
            <h1>E-Ticket • {booking.trip.fromCity} → {booking.trip.toCity}</h1>
            <p>{booking.travelDate} • Booking {booking.bookingNo} • PNR {booking.pnr}</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn-site ghost" onClick={() => window.print()}>
              <Printer size={16} /> Print ticket
            </button>
          </div>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 64, maxWidth: 920 }}>
        {cancelMsg && <div className="msg info" style={{ marginBottom: 16 }}>{cancelMsg}</div>}
        {error && <div className="msg error" style={{ marginBottom: 16 }}>{error}</div>}

        <div className="site-card" style={{ padding: 26 }}>
          <div className="ticket-top-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className={`cust-badge ${isCancelled ? 'red' : 'green'}`}>
                {isCancelled ? <XCircle size={13} /> : <CheckCircle2 size={13} />}
                {isCancelled ? 'Cancelled' : 'Confirmed'}
              </span>
              <span className="cust-badge muted">Booking #{booking.bookingNo}</span>
              <button type="button" className="cust-badge blue" style={{ border: 'none', cursor: 'pointer' }} onClick={copyPnr}>
                PNR: {booking.pnr} {copied ? <Check size={12} /> : <Copy size={12} />}
              </button>
            </div>
            <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Booked on {new Date(booking.createdAt).toLocaleDateString('en-IN')}
            </span>
          </div>

          <div className="ticket-info-grid" style={{ marginTop: 20 }}>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>
                {booking.trip.fromCity} → {booking.trip.toCity}
              </h2>
              <p className="muted-p" style={{ marginTop: 4 }}>
                {booking.trip.operatorName} • {booking.trip.busName} ({booking.trip.busType}) • {booking.trip.busRegNo}
              </p>

              <div className="ticket-stops-box">
                <div>
                  <span className="stop-label">Boarding</span>
                  <div className="stop-time">{booking.boarding.time}</div>
                  <div className="stop-name"><MapPin size={13} /> {booking.boarding.name}</div>
                  <div className="stop-date"><CalendarDays size={12} /> {booking.travelDate}</div>
                </div>
                <div className="stop-arrow">→</div>
                <div>
                  <span className="stop-label">Dropping</span>
                  <div className="stop-time">{booking.dropping.time}</div>
                  <div className="stop-name"><MapPin size={13} /> {booking.dropping.name}</div>
                  <div className="stop-date"><CalendarDays size={12} /> {booking.arrivalDate}</div>
                </div>
              </div>
            </div>

            {booking.ticket?.qrData && (
              <div className="qr-pass-box">
                <QrCode size={68} color="var(--navy-top)" />
                <strong>Boarding Pass QR</strong>
                <code>{booking.ticket.qrData}</code>
                <span>Show PNR or pass to bus staff</span>
              </div>
            )}
          </div>

          <div style={{ marginTop: 22 }}>
            <h3 style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 10 }}>Passengers &amp; seats</h3>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Passenger</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Seat No</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.passengers.map((p) => (
                    <tr key={p.seatNo}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.age}</td>
                      <td style={{ textTransform: 'capitalize' }}>{p.gender}</td>
                      <td><strong>{p.seatNo}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="ticket-info-grid" style={{ marginTop: 22 }}>
            <div className="side-summary-box" style={{ marginTop: 0 }}>
              <h4 style={{ fontSize: 14, fontWeight: 800, marginBottom: 8 }}>Fare &amp; payment</h4>
              <div className="row-kv"><span>Seat total</span><span>{inr(booking.fare.seatTotal)}</span></div>
              {booking.fare.discount > 0 && (
                <div className="row-kv" style={{ color: 'var(--success)' }}>
                  <span>Discount ({booking.fare.couponCode})</span><span>-{inr(booking.fare.discount)}</span>
                </div>
              )}
              <div className="row-kv"><span>Convenience fee</span><span>{inr(booking.fare.convenienceFee)}</span></div>
              <div className="row-kv"><span>GST ({booking.fare.gstRate}%)</span><span>{inr(booking.fare.gst)}</span></div>
              <div className="row-kv total"><span>Total paid ({booking.paymentMethod?.toUpperCase()})</span><strong>{inr(booking.fare.total)}</strong></div>
              {booking.cancellation && (
                <div className="msg error" style={{ marginTop: 10 }}>
                  Cancelled: {booking.cancellation.reason} • Refund: {inr(booking.cancellation.refundAmount)}
                </div>
              )}
            </div>

            <div className="side-summary-box" style={{ marginTop: 0 }}>
              <h4 style={{ fontSize: 14, fontWeight: 800, marginBottom: 8 }}>Travel instructions</h4>
              <ul className="policy-list">
                {(booking.ticket?.instructions || []).map((line) => <li key={line}>{line}</li>)}
              </ul>
              {booking.gstDetails?.gstin && (
                <p style={{ fontSize: 12.5, marginTop: 10, color: 'var(--text-secondary)' }}>
                  GSTIN: <strong>{booking.gstDetails.gstin}</strong> {booking.gstDetails.businessName ? `(${booking.gstDetails.businessName})` : ''}
                </p>
              )}
            </div>
          </div>

          {booking.actions?.canCancel && (
            <div className="no-print" style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
              {!showCancel ? (
                <button type="button" className="btn btn-danger-outline" onClick={() => setShowCancel(true)}>
                  Cancel ticket (Est. refund {inr(booking.actions.refundIfCancelledNow)})
                </button>
              ) : (
                <form onSubmit={handleCancel} className="cancel-box">
                  <h4 style={{ fontSize: 15, fontWeight: 800 }}>Confirm ticket cancellation</h4>
                  <p className="muted-p" style={{ marginTop: 4 }}>
                    Refund of <strong>{inr(booking.actions.refundIfCancelledNow)}</strong> will be processed to your original payment method.
                  </p>
                  <div className="auth-field" style={{ marginTop: 10 }}>
                    <label>Reason (optional)</label>
                    <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Change of travel plans" />
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                    <button type="submit" className="btn-site primary" style={{ background: 'var(--danger)' }} disabled={cancelling}>
                      {cancelling ? <Loader2 size={15} className="spin" /> : null} Confirm cancel
                    </button>
                    <button type="button" className="btn-site ghost" onClick={() => setShowCancel(false)}>Keep ticket</button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {ratingInfo?.canRate && (
          <div className="site-card no-print" style={{ padding: 24, marginTop: 20 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>
              {ratingInfo.rating ? 'Update your trip rating' : 'Rate your trip'}
            </h3>
            <p className="muted-p" style={{ marginTop: 4 }}>Your review helps fellow travellers pick the right bus.</p>
            <form onSubmit={handleRate} style={{ marginTop: 14 }}>
              <div className="star-picker">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className={n <= stars ? 'active' : ''} onClick={() => setStars(n)} aria-label={`${n} stars`}>
                    <Star size={24} fill={n <= stars ? '#f59e0b' : 'none'} color={n <= stars ? '#f59e0b' : '#94a3b8'} />
                  </button>
                ))}
              </div>
              <div className="chip-group" style={{ marginTop: 12 }}>
                {RATING_TAGS.map((t) => (
                  <button key={t} type="button" className={tags.includes(t) ? 'active' : ''} onClick={() => toggleTag(t)}>
                    {t.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
              <div className="auth-field" style={{ marginTop: 12 }}>
                <label>Review comment (optional)</label>
                <textarea
                  className="form-control"
                  rows={3}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how the journey, bus cleanliness and staff were…"
                />
              </div>
              {ratingMsg && <div className="msg info">{ratingMsg}</div>}
              <button type="submit" className="btn-site primary" style={{ marginTop: 14 }} disabled={ratingBusy}>
                {ratingBusy ? <Loader2 size={15} className="spin" /> : null}
                {ratingInfo.rating ? 'Update rating' : 'Submit rating'}
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
