import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="site-container" style={{ padding: '72px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Checking your session…
      </div>
    );
  }

  if (!isAuthenticated) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }

  if (isAdmin) {
    return (
      <div className="site-container" style={{ padding: '72px 20px', maxWidth: 520 }}>
        <div className="site-card notice">
          <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>Customer account required</h2>
          <p style={{ marginTop: 8 }}>
            You are currently signed in with an Admin account. Please log out and sign in with a customer account to book tickets or access customer pages.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
