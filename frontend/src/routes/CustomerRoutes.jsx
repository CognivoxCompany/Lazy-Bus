import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import CustomerLayout from '../layouts/CustomerLayout';
import ProtectedRoute from './ProtectedRoute';
import Home from '../pages/customer/Home';
import Login from '../pages/customer/Login';
import SearchResults from '../pages/customer/SearchResults';
import SeatSelection from '../pages/customer/SeatSelection';
import PassengerDetails from '../pages/customer/PassengerDetails';
import Payment from '../pages/customer/Payment';
import BookingSuccess from '../pages/customer/BookingSuccess';
import MyBookings from '../pages/customer/MyBookings';
import TicketDetails from '../pages/customer/TicketDetails';
import Profile from '../pages/customer/Profile';
import Settings from '../pages/customer/Settings';
import ReferEarn from '../pages/customer/ReferEarn';
import Offers from '../pages/customer/Offers';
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
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="search" element={<SearchResults />} />
        <Route path="bus/:scheduleId" element={<SeatSelection />} />
        <Route path="booking/passengers" element={<ProtectedRoute><PassengerDetails /></ProtectedRoute>} />
        <Route path="booking/payment/:checkoutId" element={<ProtectedRoute><Payment /></ProtectedRoute>} />
        <Route path="booking/success/:bookingId" element={<ProtectedRoute><BookingSuccess /></ProtectedRoute>} />
        <Route path="bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />
        <Route path="bookings/:id" element={<ProtectedRoute><TicketDetails /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="refer-earn" element={<ProtectedRoute><ReferEarn /></ProtectedRoute>} />
        <Route path="offers" element={<Offers />} />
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
