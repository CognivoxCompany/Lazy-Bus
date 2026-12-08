import React from 'react';
import { useOutletContext } from 'react-router-dom';
import BannerCard from '../../components/customer/BannerCard';
import { usePageTitle } from '../../hooks/useSiteData';

export default function Offers() {
  usePageTitle('Offers');
  const { banners, loading, error } = useOutletContext();
  const offers = banners.filter((b) => b.placement === 'offers' || b.couponCode);
  return (
    <>
      <div className="page-hero"><div className="site-container"><h1>Offers &amp; coupons</h1><p>Copy a code and apply it when you pay.</p></div></div>
      <div className="site-container" style={{ paddingTop: 28 }}>
        {offers.length ? (
          <div className="grid-cards">{offers.map((b) => <BannerCard key={b._id} banner={b} />)}</div>
        ) : (
          <div className="site-card notice">{loading ? 'Loading offers…' : error || 'No offers running right now. Check back soon!'}</div>
        )}
      </div>
    </>
  );
}
