import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star, Clock, MapPin, ShieldCheck, ChevronDown, ChevronUp,
  Wifi, Zap, Snowflake, Sparkles, Bus, MessageSquare,
} from 'lucide-react';
import { busApi } from '../../api/bus.api';

const hm = (m) => (m ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : '');
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const AMENITY_ICON = {
  'Wi-Fi': Wifi,
  'Charging Port': Zap,
  AC: Snowflake,
};

export default function BusCard({ trip }) {
  const navigate = useNavigate();
  const [openTab, setOpenTab] = useState(''); // '' | 'details' | 'points' | 'reviews'
  const [details, setDetails] = useState(null);
  const [reviewsData, setReviewsData] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  const toggleTab = async (tab) => {
    if (openTab === tab) {
      setOpenTab('');
      return;
    }
    setOpenTab(tab);
    if (!details && !loadingDetails) {
      setLoadingDetails(true);
      setDetailsError('');
      try {
        const res = await busApi.details(trip.scheduleId, trip.travelDate);
        setDetails(res.data);
      } catch (e) {
        setDetailsError(e.message || 'Could not load trip details.');
      } finally {
        setLoadingDetails(false);
      }
    }
    if (tab === 'reviews' && !reviewsData) {
      try {
        const r = await busApi.reviews(trip.scheduleId, { limit: 10 });
        setReviewsData(r.data);
      } catch { /* fallback to details.ratings */ }
    }
  };

  const seatUrl = `/bus/${trip.scheduleId}?date=${encodeURIComponent(trip.travelDate)}`;

  return (
    <article className="site-card bus-card">
      <div className="bus-card-main">
        <div className="bus-card-info">
          <div className="bus-card-top">
            <div>
              <div className="bus-op-row">
                <h3>{trip.operator?.name}</h3>
                {trip.popular && <span className="cust-badge amber"><Sparkles size={11} /> Popular</span>}
                {trip.fillingFast && <span className="cust-badge red">Filling fast</span>}
              </div>
              <p className="bus-sub">{trip.bus?.name} • {trip.bus?.type}</p>
            </div>
            {trip.rating ? (
              <div className="rating-pill">
                <Star size={13} fill="currentColor" />
                <strong>{trip.rating}</strong>
                <span>({trip.ratingCount})</span>
              </div>
            ) : (
              <span className="cust-badge muted">New</span>
            )}
          </div>

          <div className="bus-timing-row">
            <div>
              <div className="time">{trip.departureTime}</div>
              <div className="place">{trip.boardingPoint}</div>
            </div>
            <div className="dur-line">
              <span><Clock size={12} /> {hm(trip.durationMinutes)}</span>
              <div className="line" />
            </div>
            <div>
              <div className="time">
                {trip.arrivalTime}
                {trip.arrivalDayOffset > 0 && <span className="day-plus">+{trip.arrivalDayOffset}d</span>}
              </div>
              <div className="place">{trip.droppingPoint}</div>
            </div>
          </div>

          {trip.bus?.amenities?.length > 0 && (
            <div className="amenity-row">
              {trip.bus.amenities.slice(0, 5).map((a) => {
                const Icon = AMENITY_ICON[a];
                return (
                  <span key={a} className="amenity-chip">
                    {Icon && <Icon size={12} />} {a}
                  </span>
                );
              })}
              {trip.bus.amenities.length > 5 && (
                <span className="amenity-chip">+{trip.bus.amenities.length - 5} more</span>
              )}
            </div>
          )}
        </div>

        <div className="bus-card-cta">
          <div className="fare-box">
            <span className="from-label">Starts from</span>
            <div className="fare-val">{inr(trip.price)}</div>
            {trip.baseFare > trip.price && <span className="strike">{inr(trip.baseFare)}</span>}
            {trip.fareRule && <span className="fare-tag">{trip.fareRule}</span>}
          </div>
          <div className="seats-left">
            {trip.seatsLeft > 0 ? `${trip.seatsLeft} of ${trip.totalSeats} seats left` : 'Sold out'}
          </div>
          <button
            type="button"
            className="btn-site primary"
            disabled={trip.seatsLeft <= 0}
            onClick={() => navigate(seatUrl)}
          >
            {trip.seatsLeft > 0 ? 'Select seats' : 'Sold out'}
          </button>
        </div>
      </div>

      <div className="bus-card-tabs">
        {[
          { id: 'details', label: 'Bus & policies' },
          { id: 'points', label: 'Boarding & dropping' },
          { id: 'reviews', label: `Reviews${trip.ratingCount ? ` (${trip.ratingCount})` : ''}` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={openTab === t.id ? 'active' : ''}
            onClick={() => toggleTab(t.id)}
          >
            {t.label}
            {openTab === t.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        ))}
      </div>

      {openTab && (
        <div className="bus-card-drawer">
          {loadingDetails && <div style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>Loading trip details…</div>}
          {detailsError && <div className="msg error" style={{ marginTop: 0 }}>{detailsError}</div>}

          {!loadingDetails && details && openTab === 'details' && (
            <div className="drawer-grid">
              <div>
                <h4><Bus size={14} /> Bus details</h4>
                <p className="muted-p">
                  {details.bus?.model ? `${details.bus.model}${details.bus.year ? ` (${details.bus.year})` : ''}` : details.bus?.type}
                  {details.bus?.gpsTracking ? ' • Live GPS tracking enabled' : ''}
                </p>
                {details.bus?.description && <p className="muted-p" style={{ marginTop: 6 }}>{details.bus.description}</p>}
                {details.bus?.amenities?.length > 0 && (
                  <div className="amenity-row" style={{ marginTop: 10 }}>
                    {details.bus.amenities.map((a) => <span key={a} className="amenity-chip">{a}</span>)}
                  </div>
                )}
              </div>
              <div>
                <h4><ShieldCheck size={14} /> Policies</h4>
                <ul className="policy-list">
                  <li>Cancel up to {details.policies?.cancellationCutoffHours ?? 4} hours before departure for policy refund.</li>
                  <li>Maximum {details.policies?.maxSeatsPerBooking ?? 6} seats per booking.</li>
                  <li>Selected seats are held for {details.policies?.seatHoldMinutes ?? 10} minutes while you pay.</li>
                </ul>
              </div>
            </div>
          )}

          {!loadingDetails && details && openTab === 'points' && (
            <div className="drawer-grid">
              <div>
                <h4><MapPin size={14} /> Boarding points</h4>
                <ul className="points-list">
                  {(details.points?.boarding || []).map((p) => (
                    <li key={`${p.name}-${p.time}`}>
                      <strong>{p.time}</strong>
                      <span>{p.name}{p.city ? ` (${p.city})` : ''}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4><MapPin size={14} /> Dropping points</h4>
                <ul className="points-list">
                  {(details.points?.dropping || []).map((p) => (
                    <li key={`${p.name}-${p.time}`}>
                      <strong>{p.time}</strong>
                      <span>{p.name}{p.city ? ` (${p.city})` : ''}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {!loadingDetails && openTab === 'reviews' && (
            <div>
              {(() => {
                const items = reviewsData?.items || details?.ratings?.reviews || [];
                const avg = reviewsData?.summary?.average ?? details?.ratings?.average;
                const count = reviewsData?.summary?.count ?? details?.ratings?.count ?? 0;
                if (!count && !items.length) {
                  return <p className="muted-p"><MessageSquare size={14} style={{ verticalAlign: -2 }} /> No customer reviews yet for this bus.</p>;
                }
                return (
                  <div className="reviews-drawer">
                    {avg && (
                      <div className="reviews-summary">
                        <div className="avg-big">{avg} <Star size={18} fill="#f59e0b" color="#f59e0b" /></div>
                        <span>Based on {count} verified trip rating{count === 1 ? '' : 's'}</span>
                      </div>
                    )}
                    <div className="reviews-list">
                      {items.map((r) => (
                        <div key={r._id} className="review-item">
                          <div className="review-head">
                            <strong>{r.reviewerName}</strong>
                            <span className="rating-pill sm"><Star size={11} fill="currentColor" /> {r.rating}</span>
                          </div>
                          {r.comment && <p>{r.comment}</p>}
                          {r.tags?.length > 0 && (
                            <div className="amenity-row" style={{ marginTop: 6 }}>
                              {r.tags.map((t) => <span key={t} className="amenity-chip">{t.replace(/_/g, ' ')}</span>)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
