import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Laptop, LogOut, Sliders, Loader2 } from 'lucide-react';
import { customerApi } from '../../api/public.api';
import { usePageTitle } from '../../hooks/useSiteData';

const NOTIF_TABS = ['all', 'booking', 'offer', 'update'];

export default function Settings() {
  usePageTitle('Settings & notifications');
  const [tab, setTab] = useState('preferences'); // preferences | notifications | sessions
  const [prefs, setPrefs] = useState({
    language: 'en',
    theme: 'light',
    fontSize: 'medium',
    notifications: { push: true, email: true, sms: true },
  });
  const [notifTab, setNotifTab] = useState('all');
  const [notifData, setNotifData] = useState({ items: [], counts: { all: 0, booking: 0, offer: 0, update: 0 }, unread: 0 });
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async (activeTab = notifTab) => {
    const r = await customerApi.notifications({ tab: activeTab, limit: 30 });
    setNotifData(r.data);
  }, [notifTab]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      customerApi.preferences(),
      customerApi.notifications({ tab: 'all', limit: 30 }),
      customerApi.sessions(),
    ])
      .then(([pRes, nRes, sRes]) => {
        if (!alive) return;
        setPrefs(pRes.data.preferences);
        setNotifData(nRes.data);
        setSessions(sRes.data.sessions || []);
      })
      .catch((e) => { if (alive) setError(e.message || 'Could not load settings.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const savePrefs = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      const r = await customerApi.updatePreferences(prefs);
      setPrefs(r.data.preferences);
      setMsg('Preferences saved.');
    } catch (e2) {
      setError(e2.message || 'Could not save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const markAllRead = async () => {
    try {
      await customerApi.markNotificationsRead({ all: true });
      await loadNotifications(notifTab);
    } catch (e) { setError(e.message); }
  };

  const markOneRead = async (id) => {
    try {
      await customerApi.markNotificationsRead({ ids: [id] });
      await loadNotifications(notifTab);
    } catch { /* ignore */ }
  };

  const revokeOne = async (id) => {
    setError('');
    try {
      await customerApi.revokeSession(id);
      const r = await customerApi.sessions();
      setSessions(r.data.sessions || []);
      setMsg('That device has been logged out.');
    } catch (e) { setError(e.message); }
  };

  const revokeOthers = async () => {
    setError('');
    try {
      const r = await customerApi.revokeOtherSessions();
      const s = await customerApi.sessions();
      setSessions(s.data.sessions || []);
      setMsg(r.message || 'Other devices logged out.');
    } catch (e) { setError(e.message); }
  };

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '40px 20px' }}>
        <div className="skeleton" style={{ height: 360 }} />
      </div>
    );
  }

  return (
    <>
      <div className="page-hero" style={{ padding: '32px 0' }}>
        <div className="site-container">
          <h1>Settings &amp; activity</h1>
          <p>Manage notifications, app preferences, and active device sessions.</p>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 64 }}>
        <div className="pill-tabs">
          <button type="button" className={`pill-tab${tab === 'preferences' ? ' active' : ''}`} onClick={() => setTab('preferences')}>
            <Sliders size={14} /> Preferences
          </button>
          <button type="button" className={`pill-tab${tab === 'notifications' ? ' active' : ''}`} onClick={() => setTab('notifications')}>
            <Bell size={14} /> Notifications {notifData.unread > 0 ? `(${notifData.unread})` : ''}
          </button>
          <button type="button" className={`pill-tab${tab === 'sessions' ? ' active' : ''}`} onClick={() => setTab('sessions')}>
            <Laptop size={14} /> Login activity
          </button>
        </div>

        {error && <div className="msg error" style={{ marginBottom: 14 }}>{error}</div>}
        {msg && <div className="msg info" style={{ marginBottom: 14 }}>{msg}</div>}

        {tab === 'preferences' && (
          <form className="site-card" style={{ padding: 24, maxWidth: 680 }} onSubmit={savePrefs}>
            <h2 style={{ fontSize: 18, fontWeight: 800 }}>App &amp; notification preferences</h2>
            <div className="passenger-fields" style={{ marginTop: 14 }}>
              <div className="auth-field" style={{ marginTop: 0 }}>
                <label>Language</label>
                <select className="form-control" style={{ height: 48 }} value={prefs.language} onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}>
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
              <div className="auth-field" style={{ marginTop: 0 }}>
                <label>Theme</label>
                <select className="form-control" style={{ height: 48 }} value={prefs.theme} onChange={(e) => setPrefs({ ...prefs, theme: e.target.value })}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="system">System default</option>
                </select>
              </div>
              <div className="auth-field" style={{ marginTop: 0 }}>
                <label>Text size</label>
                <select className="form-control" style={{ height: 48 }} value={prefs.fontSize} onChange={(e) => setPrefs({ ...prefs, fontSize: e.target.value })}>
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={prefs.notifications?.push ?? true}
                  onChange={(e) => setPrefs({ ...prefs, notifications: { ...prefs.notifications, push: e.target.checked } })}
                />
                <span>Push notifications for bus updates &amp; reminders</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={prefs.notifications?.email ?? true}
                  onChange={(e) => setPrefs({ ...prefs, notifications: { ...prefs.notifications, email: e.target.checked } })}
                />
                <span>Email e-tickets, invoices &amp; offers</span>
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={prefs.notifications?.sms ?? true}
                  onChange={(e) => setPrefs({ ...prefs, notifications: { ...prefs.notifications, sms: e.target.checked } })}
                />
                <span>SMS alerts for boarding &amp; delays</span>
              </label>
            </div>

            <button type="submit" className="btn-site primary" style={{ marginTop: 20 }} disabled={saving}>
              {saving ? <Loader2 size={15} className="spin" /> : null} Save preferences
            </button>
          </form>
        )}

        {tab === 'notifications' && (
          <div className="site-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
              <div className="pill-tabs" style={{ marginBottom: 0 }}>
                {NOTIF_TABS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`pill-tab${notifTab === t ? ' active' : ''}`}
                    style={{ textTransform: 'capitalize' }}
                    onClick={() => { setNotifTab(t); loadNotifications(t); }}
                  >
                    {t} ({notifData.counts?.[t] ?? 0})
                  </button>
                ))}
              </div>
              {notifData.unread > 0 && (
                <button type="button" className="btn-site ghost" style={{ height: 36 }} onClick={markAllRead}>
                  <CheckCheck size={15} /> Mark all read
                </button>
              )}
            </div>

            {notifData.items?.length ? (
              <div style={{ display: 'grid', gap: 10 }}>
                {notifData.items.map((n) => (
                  <div
                    key={n._id}
                    className={`notif-card${n.read ? '' : ' unread'}`}
                    onClick={() => { if (!n.read) markOneRead(n._id); }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                      <strong>{n.title}</strong>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(n.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <p className="muted-p" style={{ marginTop: 4 }}>{n.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-p">No notifications in this tab.</p>
            )}
          </div>
        )}

        {tab === 'sessions' && (
          <div className="site-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}>Login activity</h2>
                <p className="muted-p">Recent devices signed in to your account.</p>
              </div>
              <button type="button" className="btn btn-danger-outline" onClick={revokeOthers}>
                <LogOut size={15} /> Log out other devices
              </button>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {sessions.map((s) => (
                <div key={s._id} className="saved-row">
                  <div>
                    <strong>{s.device}</strong> {s.current && <span className="cust-badge green">This device</span>}{' '}
                    <span className={`cust-badge ${s.status === 'active' ? 'blue' : 'muted'}`}>{s.status}</span>
                    <div className="muted-p" style={{ fontSize: 12.5, marginTop: 2 }}>
                      {s.provider?.toUpperCase()} • {s.ip || 'IP unavailable'} • {new Date(s.loggedInAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                  {!s.current && s.status === 'active' && (
                    <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => revokeOne(s._id)}>
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
