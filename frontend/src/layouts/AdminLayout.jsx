import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, Mail, Phone, MessageCircle } from 'lucide-react';

const SUPPORT = { email: 'ritiksingh4989@gmail.com', phone: '+919608960568', phoneLabel: '+91 96089 60568' };
import { Sidebar } from '../components/admin/Sidebar';
import { Topbar } from '../components/admin/Topbar';
import { Modal } from '../components/common/Modal';
import { useAdminData } from '../context/AdminDataContext';

export function AdminLayout({ children }) {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  const [globalQuery, setGlobalQuery] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMsg, setSupportMsg] = useState('');
  const { toast } = useAdminData();

  return (
    <div className="admin-shell">
      <Sidebar collapsed={collapsed} onSupportClick={() => setSupportOpen(true)} />
      <div className="admin-main">
        <Topbar
          onToggleSidebar={() => setCollapsed((v) => !v)}
          globalQuery={globalQuery}
          onGlobalQueryChange={setGlobalQuery}
        />
        <main className="page-container">
          {typeof children === 'function' ? children({ globalQuery }) : children}
        </main>
      </div>

      <Modal
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        title="LazyBus Admin Support"
        subtitle="Technical & operations help"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setSupportOpen(false)}>
              Close
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                // Opens the admin's mail app with the ticket ready to send.
                const body = `${supportMsg.trim()}

— Sent from LazyBus admin panel`;
                window.location.href = `mailto:${SUPPORT.email}?subject=${encodeURIComponent(supportSubject.trim() || 'LazyBus admin support')}&body=${encodeURIComponent(body)}`;
                setSupportOpen(false);
              }}
            >
              <Mail size={16} /> Send by Email
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ padding: 14, borderRadius: 12, background: '#f0f6ff', border: '1px solid #dbeafe' }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>LazyBus Support Desk</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px', fontSize: 13.5, marginTop: 8 }}>
              <a href={`tel:${SUPPORT.phone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#1458e8', fontWeight: 600 }}>
                <Phone size={15} /> {SUPPORT.phoneLabel}
              </a>
              <a href={`mailto:${SUPPORT.email}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#1458e8', fontWeight: 600 }}>
                <Mail size={15} /> {SUPPORT.email}
              </a>
              <a href={`https://wa.me/${SUPPORT.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#16a34a', fontWeight: 600 }}>
                <MessageCircle size={15} /> WhatsApp
              </a>
            </div>
          </div>
          <div className="form-field">
            <label>Subject</label>
            <input className="form-control" value={supportSubject} onChange={(e) => setSupportSubject(e.target.value)} placeholder="e.g. Payment not showing" />
          </div>
          <div className="form-field">
            <label>Message</label>
            <textarea className="form-control" rows={3} value={supportMsg} onChange={(e) => setSupportMsg(e.target.value)} placeholder="Describe your issue..." />
          </div>
        </div>
      </Modal>

      {toast && (
        <div className="toast-banner">
          <CheckCircle2 size={18} color="#4ade80" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
