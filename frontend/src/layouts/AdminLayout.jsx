import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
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
  const { toast, notify } = useAdminData();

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
        subtitle="24x7 Priority Technical & Operations Desk"
        maxWidth={500}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setSupportOpen(false)}>
              Close
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                setSupportOpen(false);
                notify('Support ticket #SUP-4091 submitted successfully');
              }}
            >
              Submit Support Ticket
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ padding: 14, borderRadius: 12, background: '#f0f6ff', border: '1px solid #dbeafe' }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Cognivox Operations Desk</div>
            <div style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>
              Helpline: +91 1800 120 4545 | Email: support@lazybus.in
            </div>
          </div>
          <div className="form-field">
            <label>Subject</label>
            <input className="form-control" defaultValue="Operator Payout & Settlement Assistance" />
          </div>
          <div className="form-field">
            <label>Message</label>
            <textarea className="form-control" rows={3} placeholder="Describe your issue..." />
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
