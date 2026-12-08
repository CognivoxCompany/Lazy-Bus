import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAdminData } from '../../context/AdminDataContext';
import { getInitials } from '../../utils/formatters';

export function Topbar({ onToggleSidebar, globalQuery, onGlobalQueryChange }) {
  const { adminUser, logout } = useAuth();
  const { notifications, setNotifications, bookings, routes, buses, notify } = useAdminData();
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [isFs, setIsFs] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const quickHits = React.useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const hits = [];
    bookings.filter((b) => b.id.toLowerCase().includes(q) || b.customer.toLowerCase().includes(q)).slice(0, 3)
      .forEach((b) => hits.push({ label: `${b.id} • ${b.customer} (${b.from} → ${b.to})`, tag: 'Booking', path: '/admin/bookings' }));
    routes.filter((r) => `${r.from} ${r.to} ${r.code}`.toLowerCase().includes(q)).slice(0, 3)
      .forEach((r) => hits.push({ label: `${r.from} → ${r.to} (${r.code})`, tag: 'Route', path: '/admin/routes' }));
    buses.filter((b) => `${b.name} ${b.regNo}`.toLowerCase().includes(q)).slice(0, 3)
      .forEach((b) => hits.push({ label: `${b.name} (${b.regNo})`, tag: 'Bus', path: '/admin/buses' }));
    return hits;
  }, [globalQuery, bookings, routes, buses]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const el = document.getElementById('admin-global-search');
        el?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
      setIsFs(true);
    } else {
      document.exitFullscreen?.();
      setIsFs(false);
    }
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notify('All notifications marked as read');
  };

  return (
    <header className="admin-topbar">
      <div className="topbar-left">
        <button className="icon-btn" onClick={onToggleSidebar} title="Toggle Sidebar">
          <Menu size={18} />
        </button>

        <div className="global-search-box" style={{ position: 'relative' }}>
          <Search size={16} color="#64748b" />
          <input
            id="admin-global-search"
            type="text"
            placeholder="Search for bookings, buses, users, routes..."
            value={globalQuery}
            onChange={(e) => onGlobalQueryChange(e.target.value)}
          />
          <span className="kbd-badge">Ctrl + K</span>

          {quickHits.length > 0 && (
            <div
              className="card"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 46,
                zIndex: 70,
                padding: 6,
                boxShadow: '0 16px 36px rgba(15,23,42,0.14)',
              }}
            >
              {quickHits.map((h, i) => (
                <button
                  key={i}
                  onClick={() => {
                    onGlobalQueryChange('');
                    navigate(h.path);
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    fontSize: 13,
                    textAlign: 'left',
                  }}
                >
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{h.label}</span>
                  <span className="status-badge badge-info">{h.tag}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="topbar-right">
        <div style={{ position: 'relative' }}>
          <button
            className="icon-btn"
            onClick={() => {
              setShowNotif((v) => !v);
              setShowProfile(false);
            }}
            title="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notif-dot" />}
          </button>

          {showNotif && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 46,
                width: 340,
                zIndex: 60,
                boxShadow: '0 16px 40px rgba(15,23,42,0.14)',
              }}
            >
              <div className="card-header" style={{ padding: '12px 16px' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>
                  Notifications ({unreadCount})
                </span>
                <button
                  onClick={markAllRead}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#1458e8',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Mark all read
                </button>
              </div>
              <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '11px 16px',
                      borderBottom: '1px solid #f1f5f9',
                      background: n.read ? '#fff' : '#f8fbff',
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      setShowNotif(false);
                      navigate('/admin/notifications');
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                      {n.title}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      {n.message}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                      {n.time}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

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
