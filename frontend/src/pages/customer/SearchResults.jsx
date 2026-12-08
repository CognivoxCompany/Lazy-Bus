import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bus, SlidersHorizontal, RotateCcw, ArrowUpDown } from 'lucide-react';
import SearchFilters from '../../components/customer/SearchFilters';
import BusCard from '../../components/customer/BusCard';
import { busApi } from '../../api/bus.api';
import { todayIST, usePageTitle } from '../../hooks/useSiteData';

const DEPARTURE_SLOTS = [
  { id: 'early', label: 'Before 6 AM', sub: '00:00 – 06:00' },
  { id: 'morning', label: 'Morning', sub: '06:00 – 12:00' },
  { id: 'afternoon', label: 'Afternoon', sub: '12:00 – 18:00' },
  { id: 'night', label: 'Evening / Night', sub: '18:00 – 24:00' },
];

const SORTS = [
  { id: 'departure', label: 'Earliest departure' },
  { id: 'departure_late', label: 'Latest departure' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'rating', label: 'Top rated' },
  { id: 'seats', label: 'Most seats left' },
];

export default function SearchResults() {
  const [params] = useSearchParams();
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const date = params.get('date') || todayIST();
  const initial = { from, to, date };

  usePageTitle(from && to ? `${from} to ${to}` : 'Search buses');

  const [ac, setAc] = useState([]);
  const [seat, setSeat] = useState([]);
  const [departure, setDeparture] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [operator, setOperator] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('departure');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const [data, setData] = useState({ items: [], total: 0, facets: null });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Reset filters when route changes
  useEffect(() => {
    setAc([]);
    setSeat([]);
    setDeparture([]);
    setAmenities([]);
    setOperator('');
    setMinRating('');
    setMaxPrice('');
  }, [from, to, date]);

  const queryParams = useMemo(() => ({
    from,
    to,
    date,
    ac: ac.join(','),
    seat: seat.join(','),
    departure: departure.join(','),
    amenities: amenities.join(','),
    operator,
    minRating,
    maxPrice,
    sort,
  }), [from, to, date, ac, seat, departure, amenities, operator, minRating, maxPrice, sort]);

  useEffect(() => {
    if (!from || !to) {
      setData({ items: [], total: 0, facets: null });
      return;
    }
    let alive = true;
    setLoading(true);
    setError('');
    busApi.search(queryParams)
      .then((r) => {
        if (!alive) return;
        setData(r.data);
      })
      .catch((e) => {
        if (!alive) return;
        setError(e.message || 'Could not search buses.');
        setData({ items: [], total: 0, facets: null });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, [queryParams, from, to]);

  const toggle = (list, setList, val) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const clearFilters = () => {
    setAc([]);
    setSeat([]);
    setDeparture([]);
    setAmenities([]);
    setOperator('');
    setMinRating('');
    setMaxPrice('');
  };

  const hasActiveFilters = ac.length || seat.length || departure.length || amenities.length || operator || minRating || maxPrice;
  const facets = data.facets;

  return (
    <>
      <div className="page-hero" style={{ paddingBottom: 100 }}>
        <div className="site-container">
          <h1>{from && to ? `${from} → ${to}` : 'Search buses'}</h1>
          {from && to && <p>Showing departures for {date}</p>}
        </div>
      </div>

      <div className="site-container" style={{ paddingBottom: 56 }}>
        <SearchFilters key={`${from}|${to}|${date}`} initial={initial} />

        {!from || !to ? (
          <div className="site-card notice" style={{ marginTop: 24 }}>
            <Bus size={36} color="var(--primary)" />
            <h2 style={{ fontSize: 18, marginTop: 10, color: 'var(--text-primary)' }}>Choose your route</h2>
            <p style={{ marginTop: 6 }}>Enter From city, To city, and journey date above to view available buses.</p>
          </div>
        ) : (
          <div className="search-layout">
            <div className="search-mobile-bar">
              <button type="button" className="btn-site ghost" onClick={() => setShowFiltersMobile((s) => !s)}>
                <SlidersHorizontal size={16} /> Filters {hasActiveFilters ? '(Active)' : ''}
              </button>
              <div className="sort-wrap">
                <ArrowUpDown size={15} color="var(--text-muted)" />
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort buses">
                  {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
            </div>

            <aside className={`site-card filter-panel${showFiltersMobile ? ' open' : ''}`}>
              <div className="filter-panel-head">
                <strong><SlidersHorizontal size={16} /> Filters</strong>
                {hasActiveFilters && (
                  <button type="button" className="link-btn" onClick={clearFilters}>
                    <RotateCcw size={13} /> Clear
                  </button>
                )}
              </div>

              <div className="filter-group">
                <span className="fg-title">Bus type</span>
                <div className="chip-group">
                  <button type="button" className={ac.includes('ac') ? 'active' : ''} onClick={() => toggle(ac, setAc, 'ac')}>
                    AC {facets ? `(${facets.ac})` : ''}
                  </button>
                  <button type="button" className={ac.includes('non_ac') ? 'active' : ''} onClick={() => toggle(ac, setAc, 'non_ac')}>
                    Non-AC {facets ? `(${facets.nonAc})` : ''}
                  </button>
                  <button type="button" className={seat.includes('sleeper') ? 'active' : ''} onClick={() => toggle(seat, setSeat, 'sleeper')}>
                    Sleeper {facets ? `(${facets.sleeper})` : ''}
                  </button>
                  <button type="button" className={seat.includes('seater') ? 'active' : ''} onClick={() => toggle(seat, setSeat, 'seater')}>
                    Seater {facets ? `(${facets.seater})` : ''}
                  </button>
                </div>
              </div>

              <div className="filter-group">
                <span className="fg-title">Departure time</span>
                <div className="slot-grid">
                  {DEPARTURE_SLOTS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={departure.includes(s.id) ? 'active' : ''}
                      onClick={() => toggle(departure, setDeparture, s.id)}
                    >
                      <strong>{s.label}</strong>
                      <span>{s.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              {facets && facets.priceMax > facets.priceMin && (
                <div className="filter-group">
                  <span className="fg-title">
                    Max price: {maxPrice ? `₹${Number(maxPrice).toLocaleString('en-IN')}` : 'Any'}
                  </span>
                  <input
                    type="range"
                    min={facets.priceMin}
                    max={facets.priceMax}
                    value={maxPrice || facets.priceMax}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    style={{ width: '100%' }}
                  />
                  <div className="range-labels">
                    <span>₹{facets.priceMin}</span>
                    <span>₹{facets.priceMax}</span>
                  </div>
                </div>
              )}

              <div className="filter-group">
                <span className="fg-title">Minimum rating</span>
                <div className="chip-group">
                  {['', '3', '3.5', '4', '4.5'].map((r) => (
                    <button
                      key={r || 'any'}
                      type="button"
                      className={minRating === r ? 'active' : ''}
                      onClick={() => setMinRating(r)}
                    >
                      {r ? `${r}★ & up` : 'Any'}
                    </button>
                  ))}
                </div>
              </div>

              {facets?.operators?.length > 1 && (
                <div className="filter-group">
                  <span className="fg-title">Operator</span>
                  <select className="form-control" style={{ width: '100%' }} value={operator} onChange={(e) => setOperator(e.target.value)}>
                    <option value="">All operators</option>
                    {facets.operators.map((op) => <option key={op} value={op}>{op}</option>)}
                  </select>
                </div>
              )}

              {facets?.amenities?.length > 0 && (
                <div className="filter-group">
                  <span className="fg-title">Amenities</span>
                  <div className="chip-group">
                    {facets.amenities.map((a) => (
                      <button
                        key={a}
                        type="button"
                        className={amenities.includes(a) ? 'active' : ''}
                        onClick={() => toggle(amenities, setAmenities, a)}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>

            <div className="search-results-col">
              <div className="results-toolbar">
                <div>
                  <strong>{data.items.length}</strong> bus{data.items.length === 1 ? '' : 'es'} shown
                  {data.total > data.items.length && <span style={{ color: 'var(--text-muted)' }}> (out of {data.total})</span>}
                </div>
                <div className="sort-wrap desktop-only">
                  <ArrowUpDown size={15} color="var(--text-muted)" />
                  <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort buses">
                    {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              {error && <div className="msg error" style={{ marginBottom: 16 }}>{error}</div>}

              {loading ? (
                <div style={{ display: 'grid', gap: 14 }}>
                  {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 170 }} />)}
                </div>
              ) : data.items.length ? (
                <div style={{ display: 'grid', gap: 14 }}>
                  {data.items.map((trip) => <BusCard key={trip.scheduleId} trip={trip} />)}
                </div>
              ) : (
                <div className="site-card notice">
                  <Bus size={36} color="var(--primary)" />
                  <h2 style={{ fontSize: 18, marginTop: 10, color: 'var(--text-primary)' }}>
                    {hasActiveFilters ? 'No buses match your filters' : 'No buses found on this date'}
                  </h2>
                  <p style={{ marginTop: 6 }}>
                    {hasActiveFilters
                      ? 'Try clearing some filters or picking a different departure slot.'
                      : 'Try another travel date or check our popular routes on the home page.'}
                  </p>
                  {hasActiveFilters && (
                    <button type="button" className="btn-site primary" style={{ marginTop: 16 }} onClick={clearFilters}>
                      Reset filters
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
