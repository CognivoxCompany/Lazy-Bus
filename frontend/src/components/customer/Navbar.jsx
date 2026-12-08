import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, LogOut, LayoutDashboard, ChevronDown, LifeBuoy,
  Ticket, UserRound, Settings, Gift,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/search', label: 'Search' },
  { to: '/offers', label: 'Offers' },
  { to: '/help', label: 'Help' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

function initials(u) {
  const s = [u.firstName, u.lastName].filter(Boolean).map((x) => x[0]).join('') || (u.email || u.phone || 'U')[0];
  return s.toUpperCase().slice(0, 2);
}

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setOpen(false); setMenu(false); }, [location.pathname]);
  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  const name = user ? [user.firstName, user.lastName].filter(Boolean).join(' ') || 'My account' : '';
  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;

  return (
    <header className="site-nav no-print">
      <div className="site-container">
        <Link to="/" className="site-brand" aria-label="LazyBus home">
          <img src="/logo.jpeg" alt="" />
          <span>Lazy<span className="accent">Bus</span></span>
        </Link>

        <nav className={`site-links${open ? ' open' : ''}`}>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>{l.label}</NavLink>
          ))}
          {user && !isAdmin && (
            <NavLink to="/bookings" className={({ isActive }) => (isActive ? 'active' : '')}>My bookings</NavLink>
          )}
        </nav>

        <div className="site-nav-right">
          {user ? (
            <div className="user-chip" ref={menuRef}>
              <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
                <span className="user-avatar">{user.profileImage ? <img src={user.profileImage} alt="" /> : initials(user)}</span>
                <span className="name">{name}</span>
                <ChevronDown size={15} />
              </button>
              {menu && (
                <div className="user-menu">
                  <div className="who"><strong>{name}</strong>{user.email || user.phone}</div>
                  {isAdmin ? (
                    <Link to="/admin/dashboard"><LayoutDashboard size={16} /> Admin panel</Link>
                  ) : (
                    <>
                      <Link to="/bookings"><Ticket size={16} /> My bookings</Link>
                      <Link to="/profile"><UserRound size={16} /> Profile &amp; saved</Link>
                      <Link to="/refer-earn"><Gift size={16} /> Refer &amp; earn</Link>
                      <Link to="/settings"><Settings size={16} /> Settings &amp; alerts</Link>
                    </>
                  )}
                  <Link to="/help"><LifeBuoy size={16} /> Help &amp; support</Link>
                  <button type="button" className="danger" onClick={async () => { await logout(); navigate('/'); }}>
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            location.pathname !== '/login' && <Link to={loginHref} className="btn-site primary">Login / Sign up</Link>
          )}
          <button type="button" className="site-menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}
