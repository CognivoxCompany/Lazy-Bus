import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Printer, Ticket, MapPin, CalendarDays, ShieldAlert } from 'lucide-react';
import { bookingApi } from '../../api/booking.api';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function BookingSuccess() {
  usePageTitle('Booking confirmed');
  const { bookingId } = useParams();
  const location = useLocation();
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState('');

  useEffect(() => {
    if (booking) return;
    let alive = true;
    bookingApi.get(bookingId)
      .then((r) => { if (alive) setBooking(r.data.booking); })
      .catch((e) => { if (alive) setError(e.message || 'Could not load booking.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [bookingId, booking]);

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '48px 20px', maxWidth: 760 }}>
        <div className="skeleton" style={{ height: 380 }} />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="site-container" style={{ padding: '48px 20px', maxWidth: 560 }}>
        <div className="site-card notice">
          <ShieldAlert size={36} color="var(--danger)" />
          <h2 style={{ fontSize: 18, marginTop: 10 }}>Booking not found</h2>
          <p style={{ marginTop: 6 }}>{error}</p>
          <Link to="/bookings" className="btn-site primary" style={{ marginTop: 16 }}>Go to My bookings</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="site-container" style={{ padding: '36px 20px 64px', maxWidth: 820 }}>
      <div className="site-card" style={{ padding: 28 }}>
        <div style={{ textAlign: 'center', paddingBottom: 22, borderBottom: '1px solid var(--border)' }}>
          <div className="success-circle"><CheckCircle2 size={36} /></div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginTop: 12 }}>Booking confirmed!</h1>
          <p className="muted-p" style={{ marginTop: 4 }}>
            Your e-ticket is ready. {booking.contact?.email ? `A copy has been sent to ${booking.contact.email}.` : ''}
          </p>
          <div className="pnr-strip">
            <span>Booking No: <strong>{booking.bookingNo}</strong></span>
            <span>PNR: <strong>{booking.pnr}</strong></span>
          </div>
        </div>

        <div className="ticket-info-grid" style={{ marginTop: 22 }}>
          <div>
            <h3><MapPin size={15} /> {booking.trip.fromCity} → {booking.trip.toCity}</h3>
            <p className="muted-p" style={{ marginTop: 4 }}>
              {booking.trip.operatorName} • {booking.trip.busName} ({booking.trip.busType})
            </p>
            <div style={{ display: 'grid', gap: 6, marginTop: 12, fontSize: 14 }}>
              <div><CalendarDays size={14} style={{ verticalAlign: -2 }} /> Journey date: <strong>{booking.travelDate}</strong></div>
              <div>Boarding: <strong>{booking.boarding.name}</strong> at <strong>{booking.boarding.time}</strong></div>
              <div>Dropping: <strong>{booking.dropping.name}</strong> at <strong>{booking.dropping.time}</strong></div>
            </div>
          </div>

          <div className="side-summary-box" style={{ marginTop: 0 }}>
            <div className="row-kv"><span>Seats</span><strong>{booking.seats.join(', ')}</strong></div>
            <div className="row-kv"><span>Passengers</span><strong>{booking.passengers.length}</strong></div>
            <div className="row-kv"><span>Payment</span><strong style={{ textTransform: 'uppercase' }}>{booking.paymentMethod} • {booking.paymentStatus}</strong></div>
            <div className="row-kv total"><span>Total paid</span><strong>{inr(booking.fare.total)}</strong></div>
          </div>
        </div>

        <div style={{ marginTop: 22 }}>
          <h3 style={{ fontSize: 15.5, fontWeight: 800, marginBottom: 10 }}>Passengers</h3>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Seat</th>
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

        <div className="no-print" style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to={`/bookings/${booking._id}`} className="btn-site primary">
            <Ticket size={16} /> View full e-ticket
          </Link>
          <button type="button" className="btn-site ghost" onClick={() => window.print()}>
            <Printer size={16} /> Print ticket
          </button>
          <Link to="/bookings" className="btn-site ghost">My bookings</Link>
        </div>
      </div>
    </div>
  );
}
