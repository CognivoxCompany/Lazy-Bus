import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, LayoutDashboard, Smartphone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PLAY_STORE_URL } from '../../pages/customer/GetApp';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/help', label: 'Help' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setOpen(false); }, [location.pathname]);

  return (
    <header className="site-nav no-print">
      <div className="site-container">
        <Link to="/" className="site-brand" aria-label="LazyBus home">
          <img src="/logo-small.jpg" alt="LazyBus logo" width="40" height="40" decoding="async" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
          <span>Lazy<span className="accent">Bus</span></span>
        </Link>

        <nav className={`site-links${open ? ' open' : ''}`}>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>{l.label}</NavLink>
          ))}
        </nav>

        <div className="site-nav-right">
          {user && isAdmin ? (
            <Link to="/admin/dashboard" className="btn-site ghost"><LayoutDashboard size={16} /> Admin panel</Link>
          ) : (
            <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="btn-site primary">
              <Smartphone size={16} /> Get the app
            </a>
          )}
          <button type="button" className="site-menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}
