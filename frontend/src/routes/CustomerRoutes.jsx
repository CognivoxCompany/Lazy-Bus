import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import CustomerLayout from '../layouts/CustomerLayout';
import GetApp from '../pages/customer/GetApp';
import HelpSupport from '../pages/customer/HelpSupport';
import AboutUs from '../pages/static/AboutUs';
import ContactUs from '../pages/static/ContactUs';
import PrivacyPolicy from '../pages/static/PrivacyPolicy';
import Terms from '../pages/static/Terms';
import CancellationPolicy from '../pages/static/CancellationPolicy';

function NotFound() {
  return (
    <div className="site-container" style={{ padding: '80px 20px', textAlign: 'center' }}>
      <h1 style={{ fontSize: 30, fontWeight: 800 }}>Page not found</h1>
      <p style={{ color: 'var(--text-muted)', margin: '8px 0 20px' }}>The page you opened does not exist.</p>
      <Link to="/" className="btn-site primary">Go to home</Link>
    </div>
  );
}

export default function CustomerRoutes() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        {/* Booking happens in the app: these customer pages ask to download it. */}
        <Route index element={<GetApp />} />
        {['login', 'search', 'bus/:scheduleId', 'booking/*', 'bookings', 'bookings/:id', 'profile', 'settings', 'refer-earn', 'offers', 'download', 'app'].map((p) => (
          <Route key={p} path={p} element={<GetApp />} />
        ))}
        <Route path="help" element={<HelpSupport />} />
        <Route path="about" element={<AboutUs />} />
        <Route path="contact" element={<ContactUs />} />
        <Route path="privacy" element={<PrivacyPolicy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="cancellation-policy" element={<CancellationPolicy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
