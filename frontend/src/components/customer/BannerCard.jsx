import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check } from 'lucide-react';

/** A CMS banner. Internal links ("/...") stay in the app; https links open in a new tab. */
export default function BannerCard({ banner: b, tall }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(b.couponCode); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };
  const cta = b.ctaLink && b.ctaLabel && (b.ctaLink.startsWith('/')
    ? <Link to={b.ctaLink} className="btn-site accent" style={{ height: 36 }}>{b.ctaLabel}</Link>
    : <a href={b.ctaLink} target="_blank" rel="noopener noreferrer" className="btn-site accent" style={{ height: 36 }}>{b.ctaLabel}</a>);
  return (
    <div
      className={`banner-card${b.imageUrl ? ' has-img' : ''}`}
      style={{ ...(b.imageUrl && { backgroundImage: `url("${b.imageUrl}")` }), ...(tall && { minHeight: 220 }) }}
    >
      <h3>{b.title}</h3>
      {b.subtitle && <p>{b.subtitle}</p>}
      {(b.couponCode || cta) && (
        <div className="row">
          {b.couponCode && (
            <button type="button" className="code-chip" onClick={copy} title="Copy code">
              {b.couponCode} {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
          )}
          {cta}
        </div>
      )}
    </div>
  );
}
