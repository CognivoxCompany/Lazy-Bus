import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Wrench } from 'lucide-react';
import Navbar from '../components/customer/Navbar';
import Footer from '../components/customer/Footer';
import { useSiteData } from '../hooks/useSiteData';
import { publicApi } from '../api/public.api';
import '../styles/customer.css';

let popularCache = null;

export default function CustomerLayout() {
  const site = useSiteData();
  const [popular, setPopular] = useState(popularCache || []);
  const { pathname } = useLocation();

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (popularCache) return;
    publicApi.popularRoutes().then((r) => { popularCache = r.data.items; setPopular(popularCache); }).catch(() => {});
  }, []);

  return (
    <div className="site">
      <Navbar />
      {site.settings.maintenanceMode && (
        <div style={{ background: '#fff7ed', color: '#9a3412', padding: '10px 20px', fontSize: 13.5, fontWeight: 600, textAlign: 'center' }}>
          <Wrench size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
          We are doing some maintenance. Booking may be unavailable for a short while.
        </div>
      )}
      <main>
        <Outlet context={{ ...site, popular }} />
      </main>
      <Footer settings={site.settings} popular={popular} />
    </div>
  );
}
