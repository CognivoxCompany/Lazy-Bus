import React, { useState } from 'react';
import { Wallet, Bell, FileText, CheckCircle2, Send, CreditCard, Save } from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { useAdminData } from '../../context/AdminDataContext';
import { formatINR } from '../../utils/formatters';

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
