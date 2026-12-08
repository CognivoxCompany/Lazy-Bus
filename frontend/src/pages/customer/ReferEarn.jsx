import React, { useEffect, useState } from 'react';
import { Check, Copy, Gift, Share2, Users, Loader2 } from 'lucide-react';
import { customerApi } from '../../api/public.api';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function ReferEarn() {
  usePageTitle('Refer & earn');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    customerApi.referral()
      .then((r) => { if (alive) setData(r.data); })
      .catch((e) => { if (alive) setError(e.message || 'Could not load referral details.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1800);
    } catch { /* ignore */ }
  };

  const share = async () => {
    if (!data) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'LazyBus Invite', text: data.shareText, url: data.link });
        return;
      } catch { /* user cancelled */ }
    }
    copy(data.shareText, 'share');
  };

  const applyCode = async (e) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const r = await customerApi.applyReferral(codeInput.trim().toUpperCase());
      setData(r.data);
      setCodeInput('');
      setMsg(r.message || 'Referral code applied!');
    } catch (e2) {
      setError(e2.message || 'Could not apply referral code.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '40px 20px' }}>
        <div className="skeleton" style={{ height: 340 }} />
      </div>
    );
  }

  return (
    <>
      <div className="page-hero" style={{ padding: '36px 0' }}>
        <div className="site-container">
          <h1>Refer &amp; earn {data ? inr(data.rewardPerReferral) : '₹100'}</h1>
          <p>Invite friends to LazyBus. You both earn {data ? inr(data.rewardPerReferral) : '₹100'} when they complete their first trip!</p>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 24, paddingBottom: 64 }}>
        {error && <div className="msg error" style={{ marginBottom: 14 }}>{error}</div>}
        {msg && <div className="msg info" style={{ marginBottom: 14 }}>{msg}</div>}

        {data && (
          <>
            <div className="profile-stats-grid">
              <div className="site-card stat-tile"><span>Friends invited</span><strong>{data.stats.invited}</strong></div>
              <div className="site-card stat-tile"><span>Completed trips</span><strong>{data.stats.completed}</strong></div>
              <div className="site-card stat-tile"><span>Total earned</span><strong style={{ color: 'var(--success)' }}>{inr(data.stats.totalEarned)}</strong></div>
              <div className="site-card stat-tile"><span>Pending rewards</span><strong>{inr(data.stats.pending)}</strong></div>
            </div>

            <div className="profile-two-col" style={{ marginTop: 20 }}>
              <div className="site-card" style={{ padding: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}><Gift size={18} style={{ verticalAlign: -3 }} /> Your invite code</h2>
                <p className="muted-p" style={{ marginTop: 4 }}>Share this code or invite link with friends.</p>

                <div className="referral-code-box">
                  <span>{data.code}</span>
                  <button type="button" className="btn-site primary" style={{ height: 38 }} onClick={() => copy(data.code, 'code')}>
                    {copied === 'code' ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy code</>}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  <button type="button" className="btn-site accent" onClick={share}>
                    <Share2 size={15} /> {copied === 'share' ? 'Invite text copied!' : 'Share invite'}
                  </button>
                  <button type="button" className="btn-site ghost" onClick={() => copy(data.link, 'link')}>
                    {copied === 'link' ? 'Link copied!' : 'Copy invite link'}
                  </button>
                </div>
              </div>

              <div className="site-card" style={{ padding: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}><Users size={18} style={{ verticalAlign: -3 }} /> Have a friend&apos;s code?</h2>
                {data.referredBy ? (
                  <div className="msg info" style={{ marginTop: 12 }}>
                    You joined with <strong>{data.referredBy.name}</strong>&apos;s code ({data.referredBy.code}) — Status: <strong>{data.referredBy.status}</strong>.
                  </div>
                ) : data.canApplyCode ? (
                  <form onSubmit={applyCode} style={{ marginTop: 12 }}>
                    <div className="auth-field" style={{ marginTop: 0 }}>
                      <label>Enter referral code</label>
                      <input
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                        placeholder="e.g. RAHUL4K2P"
                        maxLength={20}
                      />
                    </div>
                    <button type="submit" className="btn-site primary" style={{ marginTop: 12 }} disabled={busy || !codeInput.trim()}>
                      {busy ? <Loader2 size={15} className="spin" /> : null} Apply code
                    </button>
                  </form>
                ) : (
                  <p className="muted-p" style={{ marginTop: 10 }}>{data.applyBlockedReason}</p>
                )}
              </div>
            </div>

            <div className="site-card" style={{ padding: 24, marginTop: 20 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>Reward history</h2>
              {data.history?.length ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  {data.history.map((h) => (
                    <div key={h._id} className="saved-row">
                      <div>
                        <strong>{h.title}</strong>
                        <div className="muted-p" style={{ fontSize: 13 }}>{h.subtitle}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <strong style={{ color: h.status === 'rewarded' ? 'var(--success)' : 'var(--warning)' }}>
                          +{inr(h.amount)}
                        </strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {new Date(h.date).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-p">Invite your first friend to start earning rewards.</p>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
