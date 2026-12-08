import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Check, Copy, Tag, ArrowRight } from 'lucide-react';
import BannerCard from '../../components/customer/BannerCard';
import { couponApi } from '../../api/coupon.api';
import { usePageTitle } from '../../hooks/useSiteData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Offers() {
  usePageTitle('Offers');
  const { banners, loading: siteLoading, error: siteError } = useOutletContext();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState('');

  const offerBanners = banners.filter((b) => b.placement === 'offers' || b.couponCode);

  useEffect(() => {
    let alive = true;
    couponApi.offers()
      .then((r) => { if (alive) setCoupons(r.data?.items || []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(''), 1500);
    } catch { /* ignore */ }
  };

  return (
    <>
      <div className="page-hero">
        <div className="site-container">
          <h1>Offers &amp; coupons</h1>
          <p>Copy a code and apply it when you book your bus ticket.</p>
        </div>
      </div>

      <div className="site-container" style={{ paddingTop: 28, paddingBottom: 60 }}>
        {offerBanners.length > 0 && (
          <div className="grid-cards" style={{ marginBottom: 28 }}>
            {offerBanners.map((b) => <BannerCard key={b._id} banner={b} />)}
          </div>
        )}

        <div className="section-head">
          <div>
            <h2>Live promo codes</h2>
            <p>Active discounts valid on eligible bookings.</p>
          </div>
          <Link to="/search" className="btn-site primary">Book now <ArrowRight size={15} /></Link>
        </div>

        {loading && siteLoading ? (
          <div className="grid-cards">
            {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 180 }} />)}
          </div>
        ) : coupons.length ? (
          <div className="grid-cards">
            {coupons.map((c) => (
              <div key={c.code} className="site-card coupon-offer-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="cust-badge blue"><Tag size={12} /> {c.category || 'Offer'}</span>
                  {c.newUsersOnly && <span className="cust-badge amber">New users</span>}
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 800, marginTop: 10 }}>{c.title}</h3>
                <p style={{ color: 'var(--primary)', fontWeight: 700, fontSize: 14, marginTop: 4 }}>{c.offerText}</p>
                {c.description && <p className="muted-p" style={{ marginTop: 6 }}>{c.description}</p>}
                <div className="coupon-meta-tags">
                  {c.minBookingAmount > 0 && <span>Min {inr(c.minBookingAmount)}</span>}
                  {c.validTo && <span>Valid till {c.validTo}</span>}
                  {c.paymentMethods?.length > 0 && <span>{c.paymentMethods.join(', ').toUpperCase()}</span>}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTop: '1px dashed var(--border-strong)' }}>
                  <code className="promo-code-pill">{c.code}</code>
                  <button type="button" className="btn-site ghost" style={{ height: 34, fontSize: 12.5 }} onClick={() => copyCode(c.code)}>
                    {copied === c.code ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : !offerBanners.length ? (
          <div className="site-card notice">
            {siteError || 'No offers running right now. Check back soon!'}
          </div>
        ) : null}
      </div>
    </>
  );
}
