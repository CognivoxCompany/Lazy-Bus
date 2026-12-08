import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';

export default function Footer({ settings = {}, popular = [] }) {
  const year = new Date().getFullYear();
  const name = settings.platformName || 'LazyBus';
  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="footer-grid">
          <div>
            <h4>{name}</h4>
            <p style={{ lineHeight: 1.6, maxWidth: 300 }}>{settings.tagline || 'Comfortable buses, fair fares, easy booking.'}</p>
            {settings.supportEmail && <a href={`mailto:${settings.supportEmail}`}><Mail size={14} style={{ verticalAlign: -2, marginRight: 6 }} />{settings.supportEmail}</a>}
            {settings.supportPhone && <a href={`tel:${settings.supportPhone}`}><Phone size={14} style={{ verticalAlign: -2, marginRight: 6 }} />{settings.supportPhone}</a>}
          </div>
          <div>
            <h4>Company</h4>
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/offers">Offers</Link>
          </div>
          <div>
            <h4>Help</h4>
            <Link to="/help">FAQs &amp; support</Link>
            <Link to="/cancellation-policy">Cancellation policy</Link>
            <Link to="/terms">Terms &amp; conditions</Link>
            <Link to="/privacy">Privacy policy</Link>
          </div>
          <div>
            <h4>Popular routes</h4>
            {popular.slice(0, 5).map((r) => (
              <Link key={`${r.from}-${r.to}`} to={`/search?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`}>{r.from} → {r.to}</Link>
            ))}
            {!popular.length && <span style={{ color: '#93a4d6' }}>Coming soon</span>}
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {year} {name}. All rights reserved.</span>
          <span>Fares include GST where applicable.</span>
        </div>
      </div>
    </footer>
  );
}
