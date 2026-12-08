import React, { useState } from 'react';
import { Wallet, Bell, FileText, CheckCircle2, Send, CreditCard, Save } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

export function NotificationsPage() {
  const { notifications, setNotifications, notify } = useAdminData();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  const sendBroadcast = (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setNotifications((prev) => [
      { id: Date.now(), title, message, time: 'Just now', type: 'info', read: false },
      ...prev,
    ]);
    setTitle('');
    setMessage('');
    notify('Broadcast notification sent to customers & operators!');
  };

  return (
    <div>
      <div className="breadcrumb-row"><span>Notifications</span><span>&gt;</span><strong>Alerts &amp; Broadcasts</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><Bell size={22} /></div>
          <div>
            <h1 className="page-title">Notifications Center</h1>
            <p className="page-subtitle">Send push announcements and review system alerts.</p>
          </div>
        </div>
      </div>

      <div className="split-grid-main">
        <div className="card">
          <div className="card-header"><div className="card-title">Recent System Notifications</div></div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notifications.map((n) => (
              <div key={n.id} style={{ padding: 14, borderRadius: 12, border: '1px solid #e5ecf6', background: n.read ? '#fff' : '#f8fbff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 14 }}>
                  <span>{n.title}</span>
                  <span style={{ fontSize: 12, color: '#64748b' }}>{n.time}</span>
                </div>
                <div style={{ fontSize: 13.3, color: '#475569', marginTop: 4 }}>{n.message}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Send Push Broadcast</div></div>
          <form className="card-body" onSubmit={sendBroadcast} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-field">
              <label>Alert Title</label>
              <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Winter Holiday Sale Live!" />
            </div>
            <div className="form-field">
              <label>Message Body</label>
              <textarea className="form-control" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Use code BUSFEST for 25% OFF..." />
            </div>
            <button type="submit" className="btn btn-primary">
              <Send size={15} />
              <span>Send Broadcast</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function ContentManagementPage() {
  const { notify } = useAdminData();
  const [heroTitle, setHeroTitle] = useState('Travel Smart, Travel Better with LazyBus');
  const [terms, setTerms] = useState('Tickets booked on LazyBus are subject to operator boarding policies. Cancellations above 24 hours receive 90% refund.');

  return (
    <div>
      <div className="breadcrumb-row"><span>Content Management</span><span>&gt;</span><strong>CMS &amp; App Banners</strong></div>
      <div className="page-header">
        <div className="page-title-wrap">
          <div className="page-title-icon"><FileText size={22} /></div>
          <div>
            <h1 className="page-title">Content Management</h1>
            <p className="page-subtitle">Update app banners, FAQs, privacy policy, and terms of service.</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => notify('CMS content published to live apps!')}>
          <Save size={16} />
          <span>Publish Updates</span>
        </button>
      </div>

      <div className="card">
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-field">
            <label>Home Banner Headline</label>
            <input className="form-control" value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Cancellation &amp; Terms Policy Summary</label>
            <textarea className="form-control" rows={4} value={terms} onChange={(e) => setTerms(e.target.value)} />
          </div>
        </div>
      </div>
    </div>
  );
}
