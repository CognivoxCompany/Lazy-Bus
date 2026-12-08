import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Search, Star, Ticket, ArrowRight, Loader2 } from 'lucide-react';
import { bookingApi } from '../../api/booking.api';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const TABS = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function MyBookings() {
  usePageTitle('My bookings');
  const [view, setView] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ items: [], counts: { all: 0, upcoming: 0, completed: 0, cancelled: 0 }, totalSpent: 0, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const r = await bookingApi.list({ view, search: search.trim(), sort, page, limit: 10 });
      setData(r.data);
    } catch (e) {
      setError(e.message || 'Could not load bookings.');
    } finally {
      setLoading(false);
    }
  }, [view, search, sort, page]);

  useEffect(() => { load(); }, [load]);

  const quickCancel = async (b) => {
    if (!window.confirm(`Cancel booking ${b.bookingNo} (${b.fromCity} → ${b.toCity})?`)) return;
    setCancellingId(b._id);
    setError('');
    try {
      await bookingApi.cancel(b._id, { reason: 'Cancelled by customer' });
      await load();
    } catch (e) {
      setError(e.message || 'Could not cancel booking.');
    } finally {
      setCancellingId('');
    }
  };

  return (
    <>
      <div className="page-hero" style={{ padding: '32px 0' }}>
        <div className="site-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1>My bookings</h1>
            <p>View your upcoming trips, e-tickets, cancellations and ratings.</p>
          </div>
          <div style={{ textAlign: 'right', color: '#dbeafe', fontSize: 13.5 }}>
            <div>Total spent</div>
            <strong style={{ fontSize: 22, color: '#fff' }}>{inr(data.totalSpent)}</strong>
          </div>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 60 }}>
        <div className="bookings-toolbar">
          <div className="pill-tabs" style={{ marginBottom: 0 }}>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`pill-tab${view === t.id ? ' active' : ''}`}
                onClick={() => { setView(t.id); setPage(1); }}
              >
                {t.label} <span>({data.counts?.[t.id] ?? 0})</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <div className="filter-input-wrap" style={{ minWidth: 220 }}>
              <Search size={15} color="var(--text-muted)" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="PNR, booking no, city…"
              />
            </div>
            <select className="filter-select" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
              <option value="newest">Newest booked</option>
              <option value="oldest">Oldest booked</option>
              <option value="travel">Earliest travel</option>
              <option value="travel_desc">Latest travel</option>
            </select>
          </div>
        </div>

        {error && <div className="msg error" style={{ marginBottom: 16 }}>{error}</div>}

        {loading ? (
          <div style={{ display: 'grid', gap: 14 }}>
            {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 140 }} />)}
          </div>
        ) : data.items.length ? (
          <div style={{ display: 'grid', gap: 14 }}>
            {data.items.map((b) => (
              <div key={b._id} className="site-card booking-row-card">
                <div className="booking-row-main">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`cust-badge ${b.view === 'cancelled' ? 'red' : b.view === 'completed' ? 'muted' : 'green'}`}>
                        {b.view}
                      </span>
                      <span style={{ fontSize: 12.5, color: 'var(--text-muted)', fontWeight: 700 }}>
                        {b.bookingNo} • PNR {b.pnr}
                      </span>
                      {b.myRating && (
                        <span className="rating-pill sm"><Star size={11} fill="currentColor" /> {b.myRating}</span>
                      )}
                    </div>
                    <h3 style={{ fontSize: 18, fontWeight: 800, marginTop: 8 }}>
                      {b.fromCity} → {b.toCity}
                    </h3>
                    <p className="muted-p" style={{ marginTop: 2 }}>
                      {b.operatorName} • {b.busType}
                    </p>
                    <div className="booking-meta-line">
                      <span><CalendarDays size={13} /> {b.travelDate} • {b.departureTime} → {b.arrivalTime}</span>
                      <span>Seats: <strong>{b.seats.join(', ')}</strong> ({b.passengers} pax)</span>
                    </div>
                  </div>

                  <div className="booking-row-actions">
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>{inr(b.amount)}</div>
                      {b.refundAmount > 0 && (
                        <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>Refunded {inr(b.refundAmount)}</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {b.canCancel && (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          disabled={cancellingId === b._id}
                          onClick={() => quickCancel(b)}
                        >
                          {cancellingId === b._id ? <Loader2 size={13} className="spin" /> : null} Cancel
                        </button>
                      )}
                      {b.canRate && !b.myRating && (
                        <Link to={`/bookings/${b._id}`} className="btn-site accent" style={{ height: 34, fontSize: 12.5, padding: '0 12px' }}>
                          <Star size={13} /> Rate trip
                        </Link>
                      )}
                      <Link to={`/bookings/${b._id}`} className="btn-site primary" style={{ height: 34, fontSize: 12.5, padding: '0 14px' }}>
                        <Ticket size={14} /> Ticket <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {data.pages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                <button type="button" className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
                <span style={{ alignSelf: 'center', fontSize: 13.5, color: 'var(--text-muted)' }}>
                  Page {data.page} of {data.pages}
                </span>
                <button type="button" className="page-btn" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            )}
          </div>
        ) : (
          <div className="site-card notice">
            <Ticket size={36} color="var(--primary)" />
            <h2 style={{ fontSize: 18, marginTop: 10, color: 'var(--text-primary)' }}>No bookings here yet</h2>
            <p style={{ marginTop: 6 }}>Find a bus and book your next comfortable trip with LazyBus.</p>
            <Link to="/search" className="btn-site primary" style={{ marginTop: 16 }}>Search buses</Link>
          </div>
        )}
      </div>
    </>
  );
}
