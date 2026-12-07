import React, { useState } from 'react';
import { Settings as SettingsIcon, Building2, CreditCard, Bell, Shield, Save, Cloud } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';

const SECTIONS = [
  { key: 'general', label: 'General & Business Info', icon: Building2 },
  { key: 'booking', label: 'Booking & Pricing Rules', icon: SettingsIcon },
  { key: 'payments', label: 'Payment Gateways & Payouts', icon: CreditCard },
  { key: 'cloudinary', label: 'Cloudinary Media Storage', icon: Cloud },
  { key: 'notifications', label: 'Notifications & Alerts', icon: Bell },
  { key: 'system', label: 'System & Maintenance', icon: Shield },
];

export default function SettingsPage() {
  const { settings, setSettings, notify } = useAdminData();
  const [section, setSection] = useState('general');

  const toggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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
        <button className="btn btn-primary" onClick={() => notify('All platform settings saved successfully!')}>
          <Save size={16} />
          <span>Save Changes</span>
        </button>
      </div>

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
                  <input type="number" className="form-control" value={settings.commissionRate} onChange={(e) => setSettings({ ...settings, commissionRate: Number(e.target.value) })} />
                </div>
                <div className="form-field">
                  <label>Convenience Fee (₹)</label>
                  <input type="number" className="form-control" value={settings.convenienceFee} onChange={(e) => setSettings({ ...settings, convenienceFee: Number(e.target.value) })} />
                </div>
                <div className="form-field">
                  <label>GST Percentage (%)</label>
                  <input type="number" className="form-control" value={settings.gstRate} onChange={(e) => setSettings({ ...settings, gstRate: Number(e.target.value) })} />
                </div>
                <div className="form-field">
                  <label>Max Seats Per Booking</label>
                  <input type="number" className="form-control" value={settings.maxSeatsPerBooking} onChange={(e) => setSettings({ ...settings, maxSeatsPerBooking: Number(e.target.value) })} />
                </div>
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
                  <span className="status-badge badge-success">Connected</span>
                </div>

                <div className="form-grid">
                  <div className="form-field">
                    <label>Cloud Name</label>
                    <input
                      className="form-control"
                      value={settings.cloudinaryCloudName}
                      onChange={(e) => setSettings({ ...settings, cloudinaryCloudName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>API Key</label>
                    <input
                      className="form-control"
                      value={settings.cloudinaryApiKey}
                      onChange={(e) => setSettings({ ...settings, cloudinaryApiKey: e.target.value })}
                    />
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
                    <input className="form-control" value="CuCHw0XID••••••••••••••••••••" readOnly />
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
                  { key: 'autoApproveRefunds', title: 'Auto-Approve Low-Risk Wallet Refunds', desc: 'Automatically process wallet refunds under ₹1,500' },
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
