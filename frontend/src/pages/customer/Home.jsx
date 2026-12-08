import React from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowRight, Clock, Route as RouteIcon, ShieldCheck, Armchair, BadgePercent, Headphones } from 'lucide-react';
import SearchFilters from '../../components/customer/SearchFilters';
import BannerCard from '../../components/customer/BannerCard';
import FaqList from '../../components/customer/FaqList';
import { usePageTitle } from '../../hooks/useSiteData';

const hm = (m) => (m ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : '');
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const FEATURES = [
  { Icon: Armchair, title: 'Pick your seat', text: 'See the live seat map and choose the seat you like.' },
  { Icon: BadgePercent, title: 'Fair fares', text: 'Clear prices with GST shown up front. No hidden charges.' },
  { Icon: ShieldCheck, title: 'Safe payments', text: 'Pay securely. Your ticket is confirmed instantly.' },
  { Icon: Headphones, title: 'Real support', text: 'Talk to our team for any change or cancellation.' },
];

export default function Home() {
  usePageTitle('');
  const { settings, banners, faqs, popular, loading } = useOutletContext();
  const navigate = useNavigate();
  const hero = banners.filter((b) => b.placement === 'home_hero');
  const offers = banners.filter((b) => b.placement === 'offers');

  return (
    <>
      <section className="hero">
        <div className="site-container">
          <h1>Travel easy with <span className="accent">{settings.platformName || 'LazyBus'}</span></h1>
          <p>{settings.tagline || 'Book comfortable bus seats in under a minute. Choose your seat, pay securely, and travel relaxed.'}</p>
        </div>
      </section>

      <div className="site-container">
        <SearchFilters />
      </div>

      {hero.length > 0 && (
        <section className="section">
          <div className="site-container">
            <div className="banner-strip">{hero.map((b) => <BannerCard key={b._id} banner={b} tall />)}</div>
          </div>
        </section>
      )}

      {offers.length > 0 && (
        <section className="section">
          <div className="site-container">
            <div className="section-head">
              <div><h2>Offers for you</h2><p>Use these codes when you book.</p></div>
              <Link to="/offers" className="btn-site ghost">All offers <ArrowRight size={16} /></Link>
            </div>
            <div className="banner-strip">{offers.map((b) => <BannerCard key={b._id} banner={b} />)}</div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="site-container">
          <div className="section-head">
            <div><h2>Popular routes</h2><p>Where people are travelling with us.</p></div>
          </div>
          {popular.length ? (
            <div className="grid-cards">
              {popular.map((r) => (
                <button
                  type="button" key={`${r.from}-${r.to}`} className="site-card route-card"
                  onClick={() => navigate(`/search?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`)}
                >
                  <div className="cities">{r.from} <ArrowRight size={16} color="var(--primary)" /> {r.to}</div>
                  <div className="meta">
                    {r.durationMinutes > 0 && <span><Clock size={13} style={{ verticalAlign: -2 }} /> {hm(r.durationMinutes)}</span>}
                    {r.distanceKm > 0 && <span><RouteIcon size={13} style={{ verticalAlign: -2 }} /> {r.distanceKm} km</span>}
                    <span>{r.departures} departure{r.departures === 1 ? '' : 's'}</span>
                  </div>
                  {r.fromFare > 0 && <div className="price">from <strong>{inr(r.fromFare)}</strong></div>}
                </button>
              ))}
            </div>
          ) : (
            <div className="site-card notice">{loading ? 'Loading routes…' : 'Routes will appear here soon.'}</div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="site-container">
          <div className="section-head"><div><h2>Why travel with us</h2></div></div>
          <div className="feature-grid">
            {FEATURES.map(({ Icon, title, text }) => (
              <div className="site-card feature" key={title}>
                <div className="icon"><Icon size={22} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="section">
          <div className="site-container">
            <div className="section-head">
              <div><h2>Questions people ask</h2></div>
              <Link to="/help" className="btn-site ghost">All FAQs <ArrowRight size={16} /></Link>
            </div>
            <FaqList items={faqs.slice(0, 5)} />
          </div>
        </section>
      )}
    </>
  );
}
