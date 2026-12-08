import React, { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Search, Mail, Phone } from 'lucide-react';
import FaqList from '../../components/customer/FaqList';
import { usePageTitle } from '../../hooks/useSiteData';

const CATEGORY = {
  booking: 'Booking', payment: 'Payment', cancellation: 'Cancellation & refunds',
  travel: 'Travel', account: 'Account', general: 'General',
};

export default function HelpSupport() {
  usePageTitle('Help & support');
  const { faqs, settings, loading, error } = useOutletContext();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');

  const cats = useMemo(() => Object.keys(CATEGORY).filter((c) => faqs.some((f) => f.category === c)), [faqs]);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return faqs.filter((f) => (cat === 'all' || f.category === cat)
      && (!term || f.question.toLowerCase().includes(term) || f.answer.toLowerCase().includes(term)));
  }, [faqs, q, cat]);

  return (
    <>
      <div className="page-hero" style={{ paddingBottom: 64 }}>
        <div className="site-container">
          <h1>How can we help?</h1>
          <div className="search-input" style={{ maxWidth: 560, marginTop: 18, border: 'none' }}>
            <Search size={18} color="var(--text-muted)" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions, e.g. refund" aria-label="Search FAQs" />
          </div>
        </div>
      </div>
      <div className="site-container" style={{ paddingTop: 24 }}>
        {cats.length > 1 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {['all', ...cats].map((c) => (
              <button key={c} type="button" className={`btn-site ${cat === c ? 'primary' : 'ghost'}`} style={{ height: 36 }} onClick={() => setCat(c)}>
                {c === 'all' ? 'All' : CATEGORY[c]}
              </button>
            ))}
          </div>
        )}
        {shown.length ? <FaqList items={shown} /> : (
          <div className="site-card notice">
            {loading ? 'Loading…' : error || (faqs.length ? 'No question matches your search.' : 'FAQs will be added soon.')}
          </div>
        )}
        <div className="site-card" style={{ marginTop: 24, padding: 22, display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ fontSize: 17, fontWeight: 800 }}>Still need help?</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>Our team is happy to help with bookings, payments and refunds.</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {settings.supportPhone && <a className="btn-site ghost" href={`tel:${settings.supportPhone}`}><Phone size={16} /> {settings.supportPhone}</a>}
            {settings.supportEmail && <a className="btn-site primary" href={`mailto:${settings.supportEmail}`}><Mail size={16} /> Email us</a>}
            {!settings.supportPhone && !settings.supportEmail && <Link className="btn-site primary" to="/contact">Contact us</Link>}
          </div>
        </div>
      </div>
    </>
  );
}
