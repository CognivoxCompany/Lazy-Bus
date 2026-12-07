import React, { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AdminDataProvider } from './context/AdminDataContext';
import AppRouter from './routes/AppRouter';
import { initFirebaseAnalytics } from './utils/firebase';

export default function App() {
  useEffect(() => {
    initFirebaseAnalytics();
  }, []);

  return (
    <AuthProvider>
      <AdminDataProvider>
        <AppRouter />
      </AdminDataProvider>
    </AuthProvider>
  );
}
