import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowLeftRight, CalendarDays, Search } from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { todayIST } from '../../hooks/useSiteData';

let citiesCache = null;

function CityField({ id, label, value, onChange, options, placeholder }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  const q = value.trim().toLowerCase();
  const list = useMemo(() => {
    const starts = options.filter((c) => c.toLowerCase().startsWith(q));
    const has = options.filter((c) => !c.toLowerCase().startsWith(q) && c.toLowerCase().includes(q));
    return [...starts, ...has].slice(0, 8);
  }, [options, q]);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (c) => { onChange(c); setOpen(false); };
  const onKey = (e) => {
    if (!open || !list.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % list.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + list.length) % list.length); }
    if (e.key === 'Enter') { e.preventDefault(); pick(list[active]); }
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div className="search-field" ref={ref}>
      <label htmlFor={id}>{label}</label>
      <div className="search-input">
        <MapPin size={18} color="var(--primary)" />
        <input
          id={id} value={value} placeholder={placeholder} autoComplete="off" role="combobox" aria-expanded={open}
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(0); }}
          onFocus={() => setOpen(true)} onKeyDown={onKey}
        />
      </div>
      {open && (
        <div className="suggest" role="listbox">
          {list.map((c, i) => (
            <button key={c} type="button" className={i === active ? 'active' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)}>
              <MapPin size={15} /> {c}
            </button>
          ))}
          {!list.length && <div className="empty">{options.length ? 'No buses from this city yet.' : 'Loading cities…'}</div>}
        </div>
      )}
    </div>
  );
}

/** From / To / Date search box. Sends the customer to /search?from=&to=&date= */
export default function SearchFilters({ initial = {} }) {
  const navigate = useNavigate();
  const [cities, setCities] = useState(citiesCache || { from: [], to: [], pairs: [] });
  const [from, setFrom] = useState(initial.from || '');
  const [to, setTo] = useState(initial.to || '');
  const [date, setDate] = useState(initial.date || todayIST());
  const [error, setError] = useState('');
  const today = todayIST();
  const tomorrow = todayIST(1);

  useEffect(() => {
    if (citiesCache) return;
    publicApi.cities().then((r) => { citiesCache = r.data; setCities(r.data); }).catch(() => {});
  }, []);

  // Only offer destinations that actually have a bus from the chosen city.
  const toOptions = useMemo(() => {
    const f = cities.from.find((c) => c.toLowerCase() === from.trim().toLowerCase());
    return f ? cities.pairs.filter((p) => p.from === f).map((p) => p.to) : cities.to;
  }, [cities, from]);

  const canon = (v, list) => list.find((c) => c.toLowerCase() === v.trim().toLowerCase());

  const submit = (e) => {
    e.preventDefault();
    const f = canon(from, cities.from) || from.trim();
    const t = canon(to, cities.to) || to.trim();
    if (!f || !t) return setError('Choose where you are leaving from and going to.');
    if (f.toLowerCase() === t.toLowerCase()) return setError('From and To cannot be the same city.');
    if (!date || date < today) return setError('Pick today or a later date.');
    setError('');
    return navigate(`/search?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}&date=${date}`);
  };

  return (
    <form className="search-card" onSubmit={submit}>
      <CityField id="from" label="From" value={from} onChange={setFrom} options={cities.from} placeholder="Leaving from" />
      <button type="button" className="swap-btn" aria-label="Swap cities" onClick={() => { setFrom(to); setTo(from); }}>
        <ArrowLeftRight size={18} />
      </button>
      <CityField id="to" label="To" value={to} onChange={setTo} options={toOptions} placeholder="Going to" />
      <div className="search-field">
        <label htmlFor="date">Date of journey</label>
        <div className="search-input">
          <CalendarDays size={18} color="var(--primary)" />
          <input id="date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="date-chips">
          <button type="button" className={date === today ? 'active' : ''} onClick={() => setDate(today)}>Today</button>
          <button type="button" className={date === tomorrow ? 'active' : ''} onClick={() => setDate(tomorrow)}>Tomorrow</button>
        </div>
      </div>
      <button type="submit" className="btn-site accent" style={{ marginBottom: 26 }}><Search size={18} /> Search buses</button>
      {error && <div className="search-error" role="alert">{error}</div>}
    </form>
  );
}
