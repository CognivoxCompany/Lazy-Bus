import React, { useEffect, useMemo, useState } from 'react';
import { Settings as SettingsIcon, Building2, CreditCard, Bell, Shield, Save, Cloud, Loader2, RotateCcw } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { settingsApi } from '../../api/settings.api';

// Fields the backend accepts in PATCH /admin/settings.
const EDITABLE = [
  'platformName', 'tagline', 'companyName', 'supportEmail', 'supportPhone',
  'commissionRate', 'convenienceFee', 'gstRate', 'maxSeatsPerBooking', 'cancellationCutoffHours',
  'razorpayEnabled', 'upiEnabled', 'walletEnabled', 'codEnabled',
  'smsAlerts', 'emailAlerts', 'pushNotifications',
  'maintenanceMode', 'autoApproveRefunds', 'cloudinaryUploadPreset', 'refundSlabs', 'ladiesSeatRule',
];
const NUMERIC = ['commissionRate', 'convenienceFee', 'gstRate', 'maxSeatsPerBooking', 'cancellationCutoffHours'];

const formatWhen = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');

const SECTIONS = [
  { key: 'general', label: 'General & Business Info', icon: Building2 },
  { key: 'booking', label: 'Booking & Pricing Rules', icon: SettingsIcon },
  { key: 'payments', label: 'Payment Gateways & Payouts', icon: CreditCard },
  { key: 'cloudinary', label: 'Cloudinary Media Storage', icon: Cloud },
  { key: 'notifications', label: 'Notifications & Alerts', icon: Bell },
  { key: 'system', label: 'System & Maintenance', icon: Shield },
];

export default function SettingsPage() {
  const { setSettings: setSharedSettings, notify } = useAdminData();
  const [section, setSection] = useState('general');
  const [saved, setSaved] = useState(null); // last server copy
  const [settings, setSettings] = useState(null); // editable draft
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const applyServer = (server) => {
    setSaved(server);
    setSettings(server);
    // Other admin pages (e.g. bus image upload) read the shared copy.
    setSharedSettings((prev) => ({ ...prev, ...server }));
  };

  useEffect(() => {
    settingsApi
      .get()
      .then((r) => applyServer(r.data.settings))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changes = useMemo(() => {
    if (!saved || !settings) return {};
    const out = {};
    EDITABLE.forEach((k) => {
      let v = settings[k];
      if (NUMERIC.includes(k)) v = v === '' ? NaN : Number(v);
      if (typeof v === 'string') v = v.trim();
      if (k === 'refundSlabs') {
        v = (v || []).map((x) => ({ hours: Number(x.hours), percent: Number(x.percent) }));
        if (JSON.stringify(v) !== JSON.stringify(saved[k] || [])) out[k] = v;
        return;
      }
      if (v !== saved[k]) out[k] = v;
    });
    return out;
  }, [saved, settings]);
  const dirty = Object.keys(changes).length > 0;

  const toggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const r = await settingsApi.update(changes);
      applyServer(r.data.settings);
      notify('Platform settings saved');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
        <Loader2 size={22} className="spin" /> <div style={{ marginTop: 8 }}>Settings load ho rahi hain…</div>
      </div>
    );
  }
  if (!settings) {
    return (
      <div className="card"><div className="card-body" style={{ color: '#b91c1c' }}>Settings load nahi ho payi: {error}</div></div>
    );
  }

  return (
    <div>
      <div className="breadcrumb-row">
        <span>Settings</span><span>&gt;</span><strong>Admin Settings</strong>
      </div>

      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><SettingsIcon size={22} /></div>
          <div>
            <h1 className="page-title">Admin Settings</h1>
            <p className="page-subtitle">Configure platform identity, payment gateways, fee rules and notifications.</p>
          </div>
        </div>
        <div className="page-actions">
          {dirty && (
            <button className="btn btn-outline" disabled={saving} onClick={() => { setSettings(saved); setError(''); }}>
              <RotateCcw size={16} />
              <span>Discard</span>
            </button>
          )}
          <button className="btn btn-primary" disabled={!dirty || saving} onClick={save}>
            {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            <span>{saving ? 'Saving…' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 14 }}>
          {error}
        </div>
      )}
      {saved?.updatedAt && (
        <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 12 }}>
          Last saved {formatWhen(saved.updatedAt)}{saved.updatedBy ? ` by ${saved.updatedBy.name}` : ''}{dirty ? ' • unsaved changes' : ''}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '260px minmax(0, 1fr)', gap: 18, alignItems: 'start' }}>
        <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.key;
            return (
              <button
                key={s.key}
                onClick={() => setSection(s.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '11px 14px',
                  borderRadius: 10,
                  border: 'none',
                  background: active ? '#eaf1ff' : 'transparent',
                  color: active ? '#1458e8' : '#334155',
                  fontWeight: active ? 700 : 500,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Icon size={17} />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">{SECTIONS.find((s) => s.key === section)?.label}</div>
          </div>
          <div className="card-body">
            {section === 'general' && (
              <div className="form-grid">
                <div className="form-field">
                  <label>Platform Name</label>
                  <input className="form-control" value={settings.platformName} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Brand Tagline</label>
                  <input className="form-control" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
                </div>
                <div className="form-field" style={{ gridColumn: '1 / -1' }}>
                  <label>Company Legal Name</label>
                  <input className="form-control" value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Support Email</label>
                  <input className="form-control" value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Helpline Phone</label>
                  <input className="form-control" value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} />
                </div>
              </div>
            )}

            {section === 'booking' && (
              <div className="form-grid">
                <div className="form-field">
                  <label>Platform Commission Rate (%)</label>
                  <input type="number" className="form-control" value={settings.commissionRate} onChange={(e) => setSettings({ ...settings, commissionRate: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Convenience Fee (₹)</label>
                  <input type="number" className="form-control" value={settings.convenienceFee} onChange={(e) => setSettings({ ...settings, convenienceFee: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>GST Percentage (%)</label>
                  <input type="number" className="form-control" value={settings.gstRate} onChange={(e) => setSettings({ ...settings, gstRate: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Max Seats Per Booking</label>
                  <input type="number" className="form-control" value={settings.maxSeatsPerBooking} onChange={(e) => setSettings({ ...settings, maxSeatsPerBooking: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Cancellation Cut-off (hours before departure)</label>
                  <input type="number" className="form-control" value={settings.cancellationCutoffHours} onChange={(e) => setSettings({ ...settings, cancellationCutoffHours: e.target.value })} />
                  <span style={{ fontSize: 11.5, color: '#64748b' }}>Sirf tab lagta hai jab neeche koi refund slab nahi hai (tab cut-off se pehle poora paisa wapas).</span>
                </div>
                <div className="form-field" style={{ gridColumn: '1 / -1' }}>
                  <label>Refund slabs — departure se kitne ghante pehle cancel par kitna % wapas</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {(settings.refundSlabs || []).map((sl, i) => (
                      <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input type="number" min={0} max={720} className="form-control" style={{ width: 110 }} value={sl.hours}
                          onChange={(e) => setSettings({ ...settings, refundSlabs: settings.refundSlabs.map((x, j) => (j === i ? { ...x, hours: e.target.value } : x)) })} />
                        <span style={{ fontSize: 12.5 }}>ghante ya zyada pehle →</span>
                        <input type="number" min={0} max={100} className="form-control" style={{ width: 90 }} value={sl.percent}
                          onChange={(e) => setSettings({ ...settings, refundSlabs: settings.refundSlabs.map((x, j) => (j === i ? { ...x, percent: e.target.value } : x)) })} />
                        <span style={{ fontSize: 12.5 }}>% refund</span>
                        <button type="button" className="tbl-icon-btn danger" onClick={() => setSettings({ ...settings, refundSlabs: settings.refundSlabs.filter((_, j) => j !== i) })}>×</button>
                      </div>
                    ))}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-outline btn-sm" disabled={(settings.refundSlabs || []).length >= 6}
                        onClick={() => setSettings({ ...settings, refundSlabs: [...(settings.refundSlabs || []), { hours: '', percent: '' }] })}>+ Slab jodein</button>
                      {!(settings.refundSlabs || []).length && (
                        <button type="button" className="btn btn-outline btn-sm"
                          onClick={() => setSettings({ ...settings, refundSlabs: [{ hours: 24, percent: 90 }, { hours: 12, percent: 75 }, { hours: 4, percent: 50 }] })}>Aam slab bharein (24h 90%, 12h 75%, 4h 50%)</button>
                      )}
                    </div>
                    <span style={{ fontSize: 11.5, color: '#64748b' }}>Convenience fee kabhi wapas nahi hoti. Sabse chhote slab ke baad cancel par kuch wapas nahi. Bus operator ki taraf se trip cancel ho to hamesha poora paisa wapas.</span>
                  </div>
                </div>
                {[
                  { key: 'autoApproveRefunds', title: 'Customer cancellation apne aap approve', desc: 'Customer app se cancel kare to admin ka intezaar nahi — slab ke hisaab se refund turant shuru.' },
                  { key: 'ladiesSeatRule', title: 'Ladies seat rule', desc: 'Kisi mahila passenger ke bagal wali seat par purush booking nahi kar sakta.' },
                ].map((item) => (
                  <div key={item.key} style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 12, border: '1px solid #e5ecf6' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                      <div style={{ fontSize: 12.5, color: '#64748b' }}>{item.desc}</div>
                    </div>
                    <button type="button" className={`toggle-switch ${settings[item.key] !== false && (item.key === 'ladiesSeatRule' || settings[item.key]) ? 'on' : ''}`} onClick={() => setSettings((p) => ({ ...p, [item.key]: !(p[item.key] !== false && (item.key === 'ladiesSeatRule' || p[item.key])) }))}>
                      <div className="toggle-knob" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {section === 'payments' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { key: 'razorpayEnabled', title: 'Razorpay Payment Gateway', desc: 'Accept Cards, NetBanking, and UPI seamlessly' },
                  { key: 'upiEnabled', title: 'Direct UPI Intent (PhonePe / GPay / Paytm)', desc: 'Zero-redirect instant UPI checkout' },
                  { key: 'walletEnabled', title: 'LazyBus Wallet & Instant Refunds', desc: 'Allow customers to pay and receive instant refunds in wallet' },
                  { key: 'codEnabled', title: 'Pay at Boarding Counter (Cash)', desc: 'Allow operator counter settlement on select routes' },
                ].map((item) => (
                  <div
                    key={item.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 14,
                      borderRadius: 12,
                      border: '1px solid #e5ecf6',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                      <div style={{ fontSize: 12.5, color: '#64748b' }}>{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${settings[item.key] ? 'on' : ''}`}
                      onClick={() => toggle(item.key)}
                    >
                      <div className="toggle-knob" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {section === 'cloudinary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 14,
                    borderRadius: 12,
                    background: '#f0f6ff',
                    border: '1px solid #dbeafe',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
                      Cloudinary CDN &amp; Image Storage
                    </div>
                    <div style={{ fontSize: 12.5, color: '#475569' }}>
                      API Secret securely stored in backend/.env (not exposed in browser JS)
                    </div>
                  </div>
                  <span className={`status-badge ${settings.cloudinaryConnected ? 'badge-success' : 'badge-danger'}`}>
                    {settings.cloudinaryConnected ? 'Connected' : 'Not configured'}
                  </span>
                </div>

                <div className="form-grid">
                  <div className="form-field">
                    <label>Cloud Name (backend/.env)</label>
                    <input className="form-control" value={settings.cloudinaryCloudName || '—'} readOnly />
                  </div>
                  <div className="form-field">
                    <label>API Key (backend/.env)</label>
                    <input className="form-control" value={settings.cloudinaryApiKeyMasked || '—'} readOnly />
                  </div>
                  <div className="form-field">
                    <label>Unsigned Upload Preset (Optional for Browser)</label>
                    <input
                      className="form-control"
                      placeholder="e.g., lazybus_unsigned"
                      value={settings.cloudinaryUploadPreset}
                      onChange={(e) => setSettings({ ...settings, cloudinaryUploadPreset: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>API Secret (Backend Only)</label>
                    <input className="form-control" value="Stored securely on server — never sent to browser" readOnly />
                  </div>
                </div>
              </div>
            )}

            {section === 'notifications' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { key: 'smsAlerts', title: 'SMS Ticket & OTP Alerts', desc: 'Send instant PNR SMS confirmations and OTP verification codes' },
                  { key: 'emailAlerts', title: 'Email E-Ticket Invoices', desc: 'Attach PDF e-ticket and GST invoice to confirmation emails' },
                  { key: 'pushNotifications', title: 'Mobile App Push Alerts', desc: 'Live bus arrival, delay, and offer alerts on Android app' },
                ].map((item) => (
                  <div
                    key={item.key}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 12, border: '1px solid #e5ecf6' }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                      <div style={{ fontSize: 12.5, color: '#64748b' }}>{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${settings[item.key] ? 'on' : ''}`}
                      onClick={() => toggle(item.key)}
                    >
                      <div className="toggle-knob" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {section === 'system' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { key: 'maintenanceMode', title: 'Platform Maintenance Mode', desc: 'Temporarily pause public bookings during scheduled upgrades' },
                ].map((item) => (
                  <div
                    key={item.key}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 12, border: '1px solid #e5ecf6' }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                      <div style={{ fontSize: 12.5, color: '#64748b' }}>{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch ${settings[item.key] ? 'on' : ''}`}
                      onClick={() => toggle(item.key)}
                    >
                      <div className="toggle-knob" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
