import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Search, Mail, Phone, MessageSquarePlus, Send, LifeBuoy, Loader2, Star } from 'lucide-react';
import FaqList from '../../components/customer/FaqList';
import { customerApi } from '../../api/public.api';
import { bookingApi } from '../../api/booking.api';
import { useAuth } from '../../context/AuthContext';
import { usePageTitle } from '../../hooks/useSiteData';

const CATEGORY = {
  booking: 'Booking', payment: 'Payment', cancellation: 'Cancellation & refunds',
  travel: 'Travel', account: 'Account', general: 'General',
};

const REQ_CATEGORIES = [
  { id: 'booking', label: 'Booking issue' },
  { id: 'payment', label: 'Payment' },
  { id: 'refund', label: 'Refund' },
  { id: 'cancellation', label: 'Cancellation' },
  { id: 'bus_service', label: 'Bus service' },
  { id: 'account', label: 'Account' },
  { id: 'app', label: 'Website / App' },
  { id: 'other', label: 'Other' },
];

export default function HelpSupport() {
  usePageTitle('Help & support');
  const { faqs, settings, loading, error } = useOutletContext();
  const { isAuthenticated, isAdmin } = useAuth();
  const canUseCustomerSupport = isAuthenticated && !isAdmin;

  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');

  // Support requests & feedback (for signed-in customers)
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [activeReq, setActiveReq] = useState(null);
  const [replyText, setReplyText] = useState('');

  const [reqForm, setReqForm] = useState({ category: 'booking', subject: '', message: '', bookingId: '' });
  const [fbForm, setFbForm] = useState({ appRating: 5, message: '' });
  const [busy, setBusy] = useState(false);
  const [supMsg, setSupMsg] = useState('');
  const [supErr, setSupErr] = useState('');

  const cats = useMemo(() => Object.keys(CATEGORY).filter((c) => faqs.some((f) => f.category === c)), [faqs]);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return faqs.filter((f) => (cat === 'all' || f.category === cat)
      && (!term || f.question.toLowerCase().includes(term) || f.answer.toLowerCase().includes(term)));
  }, [faqs, q, cat]);

  const loadSupport = useCallback(async () => {
    if (!canUseCustomerSupport) return;
    try {
      const [rRes, bRes] = await Promise.all([
        customerApi.supportRequests({ limit: 20 }),
        bookingApi.list({ limit: 15 }).catch(() => ({ data: { items: [] } })),
      ]);
      setRequests(rRes.data.items || []);
      setBookings(bRes.data.items || []);
    } catch { /* ignore */ }
  }, [canUseCustomerSupport]);

  useEffect(() => { loadSupport(); }, [loadSupport]);

  const openThread = async (id) => {
    if (activeId === id) { setActiveId(''); setActiveReq(null); return; }
    setActiveId(id);
    try {
      const r = await customerApi.supportRequest(id);
      setActiveReq(r.data.request);
    } catch (e) { setSupErr(e.message); }
  };

  const submitRequest = async (e) => {
    e.preventDefault();
    setBusy(true);
    setSupErr('');
    setSupMsg('');
    try {
      const r = await customerApi.createSupportRequest({
        category: reqForm.category,
        subject: reqForm.subject.trim(),
        message: reqForm.message.trim(),
        bookingId: reqForm.bookingId || undefined,
      });
      setReqForm({ category: 'booking', subject: '', message: '', bookingId: '' });
      setSupMsg(r.message || 'Support request raised.');
      await loadSupport();
    } catch (e2) {
      setSupErr(e2.message || 'Could not raise request.');
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !activeReq) return;
    setBusy(true);
    setSupErr('');
    try {
      const r = await customerApi.replySupportRequest(activeReq._id, replyText.trim());
      setActiveReq(r.data.request);
      setReplyText('');
      await loadSupport();
    } catch (e2) {
      setSupErr(e2.message || 'Could not send reply.');
    } finally {
      setBusy(false);
    }
  };

  const submitFeedback = async (e) => {
    e.preventDefault();
    setBusy(true);
    setSupErr('');
    setSupMsg('');
    try {
      const r = await customerApi.sendFeedback({ appRating: fbForm.appRating, message: fbForm.message.trim() });
      setFbForm({ appRating: 5, message: '' });
      setSupMsg(r.message || 'Thanks for your feedback!');
    } catch (e2) {
      setSupErr(e2.message || 'Could not send feedback.');
    } finally {
      setBusy(false);
    }
  };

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

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 64 }}>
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

        {supErr && <div className="msg error" style={{ marginTop: 16 }}>{supErr}</div>}
        {supMsg && <div className="msg info" style={{ marginTop: 16 }}>{supMsg}</div>}

        {canUseCustomerSupport ? (
          <div className="profile-two-col" style={{ marginTop: 24 }}>
            <div style={{ display: 'grid', gap: 20 }}>
              <form className="site-card" style={{ padding: 22 }} onSubmit={submitRequest}>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}><LifeBuoy size={17} style={{ verticalAlign: -3 }} /> Raise support request</h2>
                <div className="passenger-fields" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 12 }}>
                  <div className="auth-field" style={{ marginTop: 0 }}>
                    <label>Category</label>
                    <select className="form-control" style={{ height: 48 }} value={reqForm.category} onChange={(e) => setReqForm({ ...reqForm, category: e.target.value })}>
                      {REQ_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="auth-field" style={{ marginTop: 0 }}>
                    <label>Booking (optional)</label>
                    <select className="form-control" style={{ height: 48 }} value={reqForm.bookingId} onChange={(e) => setReqForm({ ...reqForm, bookingId: e.target.value })}>
                      <option value="">None</option>
                      {bookings.map((b) => (
                        <option key={b._id} value={b._id}>{b.bookingNo} ({b.fromCity} → {b.toCity})</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="auth-field">
                  <label>Subject</label>
                  <input value={reqForm.subject} onChange={(e) => setReqForm({ ...reqForm, subject: e.target.value })} placeholder="Brief summary of the issue" required minLength={5} />
                </div>
                <div className="auth-field">
                  <label>Details</label>
                  <textarea className="form-control" rows={3} value={reqForm.message} onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })} placeholder="Tell us what happened…" required minLength={10} />
                </div>
                <button type="submit" className="btn-site primary" style={{ marginTop: 14 }} disabled={busy}>
                  {busy ? <Loader2 size={15} className="spin" /> : <Send size={15} />} Submit request
                </button>
              </form>

              <form className="site-card" style={{ padding: 22 }} onSubmit={submitFeedback}>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}><MessageSquarePlus size={17} style={{ verticalAlign: -3 }} /> Send feedback</h2>
                <div className="star-picker" style={{ marginTop: 10 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setFbForm({ ...fbForm, appRating: n })}>
                      <Star size={20} fill={n <= fbForm.appRating ? '#f59e0b' : 'none'} color={n <= fbForm.appRating ? '#f59e0b' : '#94a3b8'} />
                    </button>
                  ))}
                </div>
                <div className="auth-field" style={{ marginTop: 10 }}>
                  <textarea className="form-control" rows={3} value={fbForm.message} onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })} placeholder="Share your experience with LazyBus…" required minLength={5} />
                </div>
                <button type="submit" className="btn-site ghost" style={{ marginTop: 12 }} disabled={busy}>
                  Send feedback
                </button>
              </form>
            </div>

            <div className="site-card" style={{ padding: 22 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>My support tickets ({requests.length})</h2>
              {requests.length ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  {requests.map((r) => (
                    <div key={r._id} className="ticket-thread-card">
                      <button type="button" className="thread-head" onClick={() => openThread(r._id)}>
                        <div>
                          <strong>{r.ticketNo} • {r.subject}</strong>
                          <div className="muted-p" style={{ fontSize: 12.5 }}>{r.category.replace(/_/g, ' ')} • {new Date(r.updatedAt).toLocaleDateString('en-IN')}</div>
                        </div>
                        <span className={`cust-badge ${r.status === 'resolved' ? 'green' : r.status === 'closed' ? 'muted' : 'amber'}`}>
                          {r.status.replace(/_/g, ' ')}
                        </span>
                      </button>

                      {activeId === r._id && activeReq && (
                        <div className="thread-body">
                          <div className="bubble user">
                            <strong>You</strong>
                            <p>{activeReq.message}</p>
                          </div>
                          {(activeReq.replies || []).map((rep, idx) => (
                            <div key={idx} className={`bubble ${rep.fromSupport ? 'support' : 'user'}`}>
                              <strong>{rep.fromSupport ? 'LazyBus Support' : 'You'}</strong>
                              <p>{rep.message}</p>
                            </div>
                          ))}
                          {activeReq.status !== 'closed' && (
                            <form onSubmit={sendReply} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                              <input
                                className="form-control"
                                style={{ flex: 1 }}
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Write a reply…"
                                minLength={2}
                                required
                              />
                              <button type="submit" className="btn-site primary" style={{ height: 39 }} disabled={busy}>Reply</button>
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-p">You haven&apos;t raised any support requests yet.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="site-card" style={{ marginTop: 24, padding: 22, textAlign: 'center' }}>
            <p className="muted-p">Want to track a support ticket or raise a refund request?</p>
            <Link to="/login?next=%2Fhelp" className="btn-site primary" style={{ marginTop: 12 }}>Login to raise a request</Link>
          </div>
        )}
      </div>
    </>
  );
}
