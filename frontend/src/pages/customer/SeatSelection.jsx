import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Loader2, MapPin, ShieldAlert } from 'lucide-react';
import SeatLayout from '../../components/customer/SeatLayout';
import { busApi } from '../../api/bus.api';
import { useAuth } from '../../context/AuthContext';
import { todayIST, usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function SeatSelection() {
  const { scheduleId } = useParams();
  const [params] = useSearchParams();
  const date = params.get('date') || todayIST();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();

  const [trip, setTrip] = useState(null);
  const [seatMap, setSeatMap] = useState(null);
  const [selected, setSelected] = useState([]);
  const [boardingPoint, setBoardingPoint] = useState('');
  const [droppingPoint, setDroppingPoint] = useState('');
  const [loading, setLoading] = useState(true);
  const [holding, setHolding] = useState(false);
  const [error, setError] = useState('');

  usePageTitle(trip ? `${trip.route.fromCity} → ${trip.route.toCity} • Select seats` : 'Select seats');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dRes, sRes] = await Promise.all([
        busApi.details(scheduleId, date),
        busApi.seats(scheduleId, date),
      ]);
      const d = dRes.data;
      const s = sRes.data;
      setTrip(d);
      setSeatMap(s);
      setBoardingPoint((prev) => prev || d.points?.boarding?.[0]?.name || d.route.fromCity);
      setDroppingPoint((prev) => prev || d.points?.dropping?.[d.points.dropping.length - 1]?.name || d.route.toCity);
      if (s.myHold?.seats?.length) {
        setSelected(s.myHold.seats);
      }
    } catch (e) {
      setError(e.message || 'Could not load seat map.');
    } finally {
      setLoading(false);
    }
  }, [scheduleId, date]);

  useEffect(() => { loadData(); }, [loadData]);

  const maxSeats = seatMap?.maxSeatsPerBooking || 6;

  const toggleSeat = (seatNo) => {
    setError('');
    if (selected.includes(seatNo)) {
      setSelected(selected.filter((x) => x !== seatNo));
      return;
    }
    if (selected.length >= maxSeats) {
      setError(`You can select up to ${maxSeats} seats in one booking.`);
      return;
    }
    setSelected([...selected, seatNo]);
  };

  const handleContinue = async () => {
    if (!selected.length) {
      setError('Select at least one seat to continue.');
      return;
    }
    if (!isAuthenticated) {
      const next = encodeURIComponent(`/bus/${scheduleId}?date=${date}`);
      navigate(`/login?next=${next}`);
      return;
    }
    if (isAdmin) {
      setError('Please sign in with a customer account to book seats.');
      return;
    }

    setHolding(true);
    setError('');
    try {
      const r = await busApi.holdSeats({ scheduleId, travelDate: date, seats: selected });
      const hold = r.data.hold;
      const qp = new URLSearchParams({
        scheduleId,
        date,
        boarding: boardingPoint,
        dropping: droppingPoint,
      });
      navigate(`/booking/passengers?${qp.toString()}`, {
        state: { trip, seatMap, hold, boardingPoint, droppingPoint },
      });
    } catch (e) {
      setError(e.message || 'Could not hold seats.');
      loadData();
    } finally {
      setHolding(false);
    }
  };

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '40px 20px' }}>
        <div className="skeleton" style={{ height: 420 }} />
      </div>
    );
  }

  if (!trip || !seatMap) {
    return (
      <div className="site-container" style={{ padding: '48px 20px' }}>
        <div className="site-card notice">
          <ShieldAlert size={36} color="var(--danger)" />
          <h2 style={{ fontSize: 18, marginTop: 10, color: 'var(--text-primary)' }}>Trip unavailable</h2>
          <p style={{ marginTop: 6 }}>{error || 'This schedule could not be loaded.'}</p>
          <Link to="/search" className="btn-site primary" style={{ marginTop: 16 }}>Back to search</Link>
        </div>
      </div>
    );
  }

  const seatTotal = selected.length * (seatMap.price || 0);

  return (
    <>
      <div className="page-hero" style={{ padding: '28px 0' }}>
        <div className="site-container">
          <Link
            to={`/search?from=${encodeURIComponent(trip.route.fromCity)}&to=${encodeURIComponent(trip.route.toCity)}&date=${date}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#dbeafe', fontSize: 13.5, fontWeight: 600, marginBottom: 10 }}
          >
            <ArrowLeft size={15} /> Back to buses
          </Link>
          <h1>{trip.route.fromCity} → {trip.route.toCity}</h1>
          <p>{trip.operator.name} • {trip.bus.name} ({trip.bus.type}) • {date} at {trip.departureTime}</p>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 56 }}>
        <div className="seat-page-grid">
          <div className="site-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>Choose your seats</h2>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {seatMap.seatsLeft} available • Max {maxSeats} seats
              </span>
            </div>
            <SeatLayout decks={seatMap.decks} selected={selected} onToggle={toggleSeat} />
          </div>

          <aside className="site-card booking-side">
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 14 }}>Trip &amp; boarding summary</h3>

            <div className="auth-field" style={{ marginTop: 0 }}>
              <label htmlFor="boarding"><MapPin size={13} style={{ verticalAlign: -2 }} /> Boarding point</label>
              <select id="boarding" className="form-control" value={boardingPoint} onChange={(e) => setBoardingPoint(e.target.value)}>
                {(trip.points?.boarding || []).map((p) => (
                  <option key={p.name} value={p.name}>{p.time} — {p.name}</option>
                ))}
              </select>
            </div>

            <div className="auth-field">
              <label htmlFor="dropping"><MapPin size={13} style={{ verticalAlign: -2 }} /> Dropping point</label>
              <select id="dropping" className="form-control" value={droppingPoint} onChange={(e) => setDroppingPoint(e.target.value)}>
                {(trip.points?.dropping || []).map((p) => (
                  <option key={p.name} value={p.name}>{p.time} — {p.name}</option>
                ))}
              </select>
            </div>

            <div className="side-summary-box">
              <div className="row-kv">
                <span>Selected seats ({selected.length})</span>
                <strong>{selected.length ? selected.join(', ') : 'None'}</strong>
              </div>
              <div className="row-kv">
                <span>Seat fare</span>
                <strong>{inr(seatMap.price)} × {selected.length} = {inr(seatTotal)}</strong>
              </div>
              <p className="muted-p" style={{ fontSize: 12, marginTop: 8 }}>
                <Clock size={12} style={{ verticalAlign: -2 }} /> Seats are held for {trip.policies?.seatHoldMinutes ?? 10} minutes once you continue. GST &amp; convenience fee are shown on the next step.
              </p>
            </div>

            {error && <div className="msg error">{error}</div>}

            <button
              type="button"
              className="btn-site primary block"
              style={{ marginTop: 16, height: 48 }}
              disabled={!selected.length || holding}
              onClick={handleContinue}
            >
              {holding ? <Loader2 size={17} className="spin" /> : null}
              {isAuthenticated ? 'Continue to passenger details' : 'Login to continue'}
              {!holding && <ArrowRight size={17} />}
            </button>
          </aside>
        </div>
      </div>
    </>
  );
}
