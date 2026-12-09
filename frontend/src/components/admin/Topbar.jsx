import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Maximize2,
  Minimize2,
  ChevronDown,
  LogOut,
  Settings,
  User,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { notificationsApi, searchApi } from '../../api/fleet.api';
import { getInitials } from '../../utils/formatters';

const NOTIF_EVENT = 'lazybus:notifications-changed';
export const notificationsChanged = () => window.dispatchEvent(new Event(NOTIF_EVENT));

export function timeAgo(d) {
  const s = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} day${s < 2 * 86400 ? '' : 's'} ago`;
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

const dropdownStyle = { position: 'absolute', top: 46, zIndex: 70, boxShadow: '0 16px 36px rgba(15,23,42,0.14)' };

/** Topbar search across bookings, customers, buses, routes, operators and coupons. */
function GlobalSearch({ query, setQuery }) {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setLoading(false); return undefined; }
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      searchApi(q)
        .then((r) => { if (alive) { setResults(r.data.results); setActive(0); } })
        .catch(() => alive && setResults([]))
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [query]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        document.getElementById('admin-global-search')?.focus();
      }
    };
    const onClick = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, []);

  const go = (h) => { setQuery(''); setOpen(false); navigate(h.path); };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setOpen(false); e.currentTarget.blur(); }
    if (!results.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length); }
    if (e.key === 'Enter') go(results[active]);
  };
  const show = open && query.trim().length >= 2;

  return (
    <div className="global-search-box" style={{ position: 'relative' }} ref={boxRef}>
      <Search size={16} color="#64748b" />
      <input
        id="admin-global-search" type="text" autoComplete="off"
        placeholder="Search booking no, PNR, phone, customer, bus no, route, coupon..."
        value={query} onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
      />
      {loading ? <Loader2 size={14} className="spin" color="#64748b" /> : <span className="kbd-badge">Ctrl + K</span>}
      {show && (
        <div className="card" style={{ ...dropdownStyle, left: 0, right: 0, padding: 6, maxHeight: 420, overflowY: 'auto' }}>
          {!loading && !results.length && <div style={{ padding: '10px 12px', fontSize: 13, color: '#64748b' }}>Kuch nahi mila.</div>}
          {results.map((h, i) => (
            <button key={`${h.type}-${h.id}`} onMouseEnter={() => setActive(i)} onClick={() => go(h)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 10px', borderRadius: 8, border: 'none', background: i === active ? '#f1f5f9' : 'transparent', cursor: 'pointer', textAlign: 'left' }}>
              <span style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.label}</div>
                {h.sub && <div style={{ fontSize: 11.5, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.sub}</div>}
              </span>
              <span className="status-badge badge-info" style={{ flexShrink: 0 }}>{h.type}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Title of the open page, shown in the top bar. Pages keep their own
 * <h1 class="page-title"> (hidden on the page itself); this reads it, so
 * titles that change (e.g. Add / Edit Bus) follow along.
 */
function PageHeading() {
  const { pathname } = useLocation();
  const [title, setTitle] = useState('');
  useEffect(() => {
    const main = document.querySelector('.page-container');
    if (!main) return undefined;
    const read = () => {
      const t = (main.querySelector('.page-title')?.textContent || '').trim();
      setTitle((old) => (old === t ? old : t));
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(main, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, [pathname]);
  useEffect(() => {
    document.title = title ? `${title} | LazyBus Admin` : 'LazyBus Admin';
  }, [title]);
  if (!title) return null;
  return <h1 className="topbar-title" key={title}>{title}</h1>;
}

/** Bell: latest system alerts for this admin, refreshed every minute and after any change. */
function NotificationBell({ open, setOpen }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(() => {
    notificationsApi.list({ kind: 'alert', limit: 8 })
      .then((r) => { setItems(r.data.items); setUnread(r.data.summary.unread); })
      .catch(() => {});
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    window.addEventListener(NOTIF_EVENT, load);
    return () => { clearInterval(t); window.removeEventListener(NOTIF_EVENT, load); };
  }, [load]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) { await notificationsApi.markRead({ ids: [n._id] }).catch(() => {}); notificationsChanged(); }
    navigate(n.link || '/admin/notifications');
  };
  const markAll = async () => { await notificationsApi.markRead({ all: true }).catch(() => {}); notificationsChanged(); };

  return (
    <div style={{ position: 'relative' }}>
      <button className="icon-btn" onClick={() => setOpen(!open)} title="Notifications" style={{ position: 'relative' }}>
        <Bell size={18} />
        {unread > 0 && (
          <span style={{ position: 'absolute', top: 2, right: 2, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: '#ef4444', color: '#fff', fontSize: 10, fontWeight: 700, lineHeight: '16px', textAlign: 'center' }}>
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="card" style={{ ...dropdownStyle, right: 0, width: 360, zIndex: 60 }}>
          <div className="card-header" style={{ padding: '12px 16px' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Notifications {unread ? `(${unread} new)` : ''}</span>
            {unread > 0 && <button onClick={markAll} style={{ border: 'none', background: 'transparent', color: '#1458e8', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Mark all read</button>}
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {!items.length && <div style={{ padding: '18px 16px', fontSize: 13, color: '#64748b' }}>Abhi koi notification nahi.</div>}
            {items.map((n) => (
              <div key={n._id} onClick={() => openItem(n)} style={{ padding: '11px 16px', borderBottom: '1px solid #f1f5f9', background: n.read ? '#fff' : '#f0f6ff', cursor: 'pointer' }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 13, fontWeight: n.read ? 600 : 700, color: '#0f172a' }}>{n.title}</span>
                  <span style={{ fontSize: 11, color: '#94a3b8', whiteSpace: 'nowrap' }}>{timeAgo(n.createdAt)}</span>
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{n.message}</div>
              </div>
            ))}
          </div>
          <button onClick={() => { setOpen(false); navigate('/admin/notifications'); }}
            style={{ width: '100%', padding: 10, border: 'none', borderTop: '1px solid #e2e8f0', background: '#f8fafc', color: '#1458e8', fontWeight: 600, fontSize: 12.5, cursor: 'pointer', borderRadius: '0 0 14px 14px' }}>
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar({ onToggleSidebar, globalQuery, onGlobalQueryChange }) {
  const { adminUser, logout } = useAuth();
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [isFs, setIsFs] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFs(true);
    } else {
      document.exitFullscreen?.();
      setIsFs(false);
    }
  };

  return (
    <header className="admin-topbar">
      <div className="topbar-left">
        <button className="icon-btn" onClick={onToggleSidebar} title="Toggle Sidebar">
          <Menu size={18} />
        </button>
        <PageHeading />
        <GlobalSearch query={globalQuery} setQuery={onGlobalQueryChange} />
      </div>

      <div className="topbar-right">
        <NotificationBell open={showNotif} setOpen={(v) => { setShowNotif(v); if (v) setShowProfile(false); }} />

        <button className="icon-btn" onClick={toggleFullscreen} title="Toggle Fullscreen">
          {isFs ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
        </button>

        <div style={{ position: 'relative' }}>
          <div
            className="profile-pill"
            onClick={() => {
              setShowProfile((v) => !v);
              setShowNotif(false);
            }}
          >
            {adminUser?.profileImage ? (
              <img
                src={adminUser.profileImage}
                alt=""
                referrerPolicy="no-referrer"
                style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <div className="avatar-circle">{getInitials(adminUser?.name)}</div>
            )}
            <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                {adminUser?.name}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                {adminUser?.role}
              </div>
            </div>
            <ChevronDown size={15} color="#64748b" />
          </div>

          {showProfile && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 48,
                width: 220,
                zIndex: 60,
                padding: 8,
                boxShadow: '0 16px 40px rgba(15,23,42,0.14)',
              }}
            >
              <button
                className="nav-sub-btn"
                style={{ color: '#0f172a' }}
                onClick={() => {
                  setShowProfile(false);
                  navigate('/admin/profile');
                }}
              >
                <User size={15} />
                <span>Admin Profile</span>
              </button>
              <button
                className="nav-sub-btn"
                style={{ color: '#0f172a' }}
                onClick={() => {
                  setShowProfile(false);
                  navigate('/admin/settings');
                }}
              >
                <Settings size={15} />
                <span>Platform Settings</span>
              </button>
              <div style={{ height: 1, background: '#e2e8f0', margin: '6px 0' }} />
              <button
                className="nav-sub-btn"
                style={{ color: '#dc2626' }}
                onClick={() => {
                  logout();
                  navigate('/admin/login');
                }}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
