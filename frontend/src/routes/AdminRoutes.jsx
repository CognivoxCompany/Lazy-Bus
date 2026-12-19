import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import AdminLogin from '../pages/admin/Login';
import Dashboard from '../pages/admin/Dashboard';
import Bookings from '../pages/admin/Bookings';
import CancelRequests from '../pages/admin/CancelRequests';
import Buses from '../pages/admin/Buses';
import RoutesPage from '../pages/admin/Routes';
import Schedules from '../pages/admin/Schedules';
import Trips from '../pages/admin/Trips';
import Operators from '../pages/admin/Operators';
import Drivers from '../pages/admin/Drivers';
import Conductors from '../pages/admin/Conductors';
import Pricing from '../pages/admin/Pricing';
import UsersPage from '../pages/admin/Users';
import Coupons from '../pages/admin/Coupons';
import ReferEarn from '../pages/admin/ReferEarn';
import Analytics from '../pages/admin/Analytics';
import SettingsPage from '../pages/admin/Settings';
import ProfilePage from '../pages/admin/Profile';
import ContentManagementPage from '../pages/admin/Content';
import PaymentsPage from '../pages/admin/Payments';
import NotificationsPage from '../pages/admin/Notifications';
import SupportPage from '../pages/admin/Support';
import RatingsPage from '../pages/admin/Ratings';
import { useAuth } from '../context/AuthContext';

function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Checking session…</div>;
  if (!isAuthenticated || !isAdmin) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AdminLogin />} />
      <Route
        path="/*"
        element={
          <RequireAdmin>
            <AdminLayout>
              <Routes>
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="bookings" element={<Bookings mode="list" />} />
                <Route path="bookings/new" element={<Bookings mode="new" />} />
                <Route path="bookings/trips" element={<Trips />} />
                <Route path="bookings/cancel-requests" element={<CancelRequests />} />
                <Route path="bookings/cancellations" element={<Bookings mode="cancellations" />} />
                <Route path="bookings/refunds" element={<Bookings mode="refunds" />} />
                <Route path="bookings/reschedules" element={<Bookings mode="reschedules" />} />

                <Route path="buses" element={<Buses mode="list" />} />
                <Route path="buses/editor" element={<Buses mode="editor" />} />
                <Route path="buses/types" element={<Buses mode="types" />} />
                <Route path="buses/amenities" element={<Buses mode="amenities" />} />

                <Route path="routes" element={<RoutesPage mode="list" />} />
                <Route path="routes/stations" element={<RoutesPage mode="stations" />} />
                <Route path="routes/points" element={<RoutesPage mode="points" />} />
                <Route path="schedules" element={<Schedules />} />

                <Route path="operators" element={<Operators />} />
                <Route path="drivers" element={<Drivers />} />
                <Route path="conductors" element={<Conductors />} />

                <Route path="pricing" element={<Pricing mode="pricing" />} />
                <Route path="pricing/rules" element={<Pricing mode="rules" />} />
                <Route path="pricing/history" element={<Pricing mode="history" />} />

                <Route path="users" element={<UsersPage />} />
                <Route path="coupons" element={<Coupons mode="list" />} />
                <Route path="coupons/reports" element={<Coupons mode="reports" />} />

                <Route path="referral" element={<ReferEarn mode="settings" />} />
                <Route path="referral/codes" element={<ReferEarn mode="codes" />} />
                <Route path="referral/list" element={<ReferEarn mode="list" />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="support" element={<SupportPage />} />
                <Route path="support/ratings" element={<RatingsPage />} />
                <Route path="content" element={<ContentManagementPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="profile" element={<ProfilePage />} />

                <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
              </Routes>
            </AdminLayout>
          </RequireAdmin>
        }
      />
    </Routes>
  );
}
