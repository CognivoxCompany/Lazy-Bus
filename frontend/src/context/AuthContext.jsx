import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.api';
import { tokenStore } from '../api/axios';
import { firebaseSignOut } from '../utils/firebase';

const AuthContext = createContext(null);

// Shape expected by existing UI (Topbar): { name, role, email, phone }
function toAdminUser(u) {
  if (!u) return null;
  const name = [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || u.phone || 'User';
  return { ...u, name, roleLabel: u.role === 'admin' ? 'Admin' : 'Customer' };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  // Restore session: the token is validated by the backend, never trusted locally.
  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then((r) => setUser(r.data.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  /** Called with the backend login response `data` ({ user, token }). */
  const completeLogin = useCallback((data) => {
    tokenStore.set(data.token);
    setUser(data.user);
    firebaseSignOut();
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* token may already be invalid */ }
    tokenStore.clear();
    setUser(null);
    firebaseSignOut();
  }, []);

  const adminUser = toAdminUser(user);
  const value = {
    user,
    adminUser: adminUser && { ...adminUser, role: adminUser.roleLabel },
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    loading,
    completeLogin,
    logout,
    /** Replace the cached user after a profile change (backend response `data.user`). */
    updateUser: setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
