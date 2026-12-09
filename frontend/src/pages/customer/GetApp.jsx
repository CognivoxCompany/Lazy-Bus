import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bus, Ticket, Gift, ShieldCheck, Smartphone, BellRing } from 'lucide-react';

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.cognivox.lazybus';

/** Play Store link; a referral code (?ref=CODE) is passed on as the install referrer. */
export function playStoreLink(ref) {
  const code = (ref || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
  return code ? `${PLAY_STORE_URL}&referrer=${encodeURIComponent(`ref=${code}`)}` : PLAY_STORE_URL;
}

const FEATURES = [
  { icon: Bus, title: 'Search & book buses', text: 'Pick your route, date and seat in a few taps.' },
  { icon: Ticket, title: 'E-tickets on your phone', text: 'Show the ticket with its QR code while boarding.' },
  { icon: BellRing, title: 'Trip alerts', text: 'Booking, reminder and cancellation updates.' },
  { icon: Gift, title: 'Offers & Refer and Earn', text: 'Coupons and rewards for inviting friends.' },
];

const ROTATE = ['Search buses', 'Pick your seat', 'Pay safely', 'Get your e-ticket'];

/** Splits text into spans that rise in one after another. */
function Words({ text, start = 0, step = 0.08 }) {
  return text.split(' ').map((w, i) => (
    <span className="ga-word" key={`${w}${i}`} style={{ animationDelay: `${start + i * step}s` }}>{w}&nbsp;</span>
  ));
}

/** "LazyBus" with bouncing letters and a moving shine. */
function BrandWord() {
  return (
    <span className="ga-brand" aria-label="LazyBus">
      {'LazyBus'.split('').map((c, i) => (
        <span key={i} aria-hidden="true" style={{ animationDelay: `${0.45 + i * 0.06}s, ${2 + i * 0.12}s` }}>{c}</span>
      ))}
    </span>
  );
}

/** Cycles through ROTATE every 2 seconds. */
function Rotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % ROTATE.length), 2000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="ga-rotate">
      <span className="ga-dot" />
      <span key={i} className="ga-rotate-word">{ROTATE[i]}</span>
      <span className="ga-rotate-tail">in one app</span>
    </div>
  );
}

/**
 * Customer website: booking happens only in the LazyBus app, so every
 * customer page shows this "please download the app" screen.
 */
export default function GetApp() {
  const [params] = useSearchParams();
  const ref = params.get('ref') || '';
  const link = playStoreLink(ref);
  const featRef = useRef(null);

  // Feature cards slide in when they scroll into view.
  useEffect(() => {
    const el = featRef.current;
    if (!el || !('IntersectionObserver' in window)) { el?.classList.add('in'); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="getapp">
      <div className="site-container getapp-inner">
        <div className="getapp-text">
          <span className="getapp-chip ga-fade"><Smartphone size={15} className="ga-ring" /> LazyBus is now an app</span>
          <h1>
            <Words text="Book bus tickets on the" start={0.1} />
            <BrandWord />
            <span className="ga-word" style={{ animationDelay: '0.95s' }}> app</span>
          </h1>
          <Rotator />
          <p className="lead ga-fade" style={{ animationDelay: '1.1s' }}>
            Please download the LazyBus app from Google Play to search buses, book seats and manage your trips.
          </p>
          {ref && (
            <div className="getapp-ref ga-fade" style={{ animationDelay: '1.25s' }}>
              <Gift size={18} />
              <span>Your friend invited you. Use code <strong>{ref.toUpperCase()}</strong> in the app after you sign up.</span>
            </div>
          )}
          <a className="play-btn ga-pop" href={link} target="_blank" rel="noopener noreferrer" aria-label="Get it on Google Play">
            <svg viewBox="0 0 512 512" width="30" height="30" aria-hidden="true">
              <path fill="#34a853" d="M48 59v394c0 9 5 16 12 20l228-217L60 39c-7 4-12 11-12 20z" />
              <path fill="#fbbc04" d="M370 174 288 256l82 82 84-48c24-14 24-50 0-64z" />
              <path fill="#4285f4" d="M60 473c6 4 15 4 23-1l287-134-82-82z" />
              <path fill="#ea4335" d="M83 40c-8-5-17-5-23-1l228 217 82-82z" />
            </svg>
            <span><small>GET IT ON</small>Google Play</span>
          </a>
          <p className="getapp-note ga-fade" style={{ animationDelay: '1.6s' }}><ShieldCheck size={15} /> Free download · Safe payments · Instant e-tickets</p>
        </div>

        <div className="getapp-phone" aria-hidden="true">
          <div className="phone">
            <div className="phone-head">
              <span className="brand">Lazy<span className="accent">Bus</span></span>
              <Bus className="phone-bus" size={84} />
              <strong className="ga-type">Hello, Traveller 👋</strong>
            </div>
            <div className="phone-card">
              <div className="row"><span>From</span><b>Delhi</b></div>
              <div className="row"><span>To</span><b>Jalandhar</b></div>
              <div className="phone-btn">Search Buses</div>
            </div>
          </div>
        </div>
      </div>

      <div className="site-container getapp-features" ref={featRef}>
        {FEATURES.map((f, i) => (
          <div className="feature" key={f.title} style={{ transitionDelay: `${i * 0.12}s` }}>
            <div className="icon"><f.icon size={22} /></div>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
