import React, { createContext, useContext, useState } from 'react';
import { ADMIN_USER } from '../utils/constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const saved = localStorage.getItem('lazybus_admin_user');
      return saved ? JSON.parse(saved) : ADMIN_USER;
    } catch {
      return ADMIN_USER;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('lazybus_admin_auth') !== 'false';
  });

  const login = (email) => {
    const user = { ...ADMIN_USER, email: email || ADMIN_USER.email };
    setAdminUser(user);
    setIsAuthenticated(true);
    localStorage.setItem('lazybus_admin_user', JSON.stringify(user));
    localStorage.setItem('lazybus_admin_auth', 'true');
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.setItem('lazybus_admin_auth', 'false');
  };

  return (
    <AuthContext.Provider value={{ adminUser, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
