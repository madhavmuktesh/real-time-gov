import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { tokenStore } from '../services/api';

const USER_KEY = 'gc_user';

const AuthContext = createContext(null);

/** Where each role lands after logging in. */
// eslint-disable-next-line react-refresh/only-export-components
export const homeFor = (role) =>
  ({ citizen: '/dashboard', officer: '/officer', super_admin: '/admin', office_admin: '/admin' })[role] || '/';

/** Decode a JWT payload (no verification — the server does that) to read its expiry. */
const tokenExpiry = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

const readStoredSession = () => {
  const token = tokenStore.get();
  if (!token) return null;
  const exp = tokenExpiry(token);
  if (!exp || exp <= Date.now()) {
    tokenStore.clear();
    return null;
  }
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY));
    return user?.role ? user : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredSession);
  const [expiredMessage, setExpiredMessage] = useState(null);

  const logout = useCallback(() => {
    tokenStore.clear();
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
    setUser(null);
  }, []);

  const login = useCallback((userData, token) => {
    tokenStore.set(token);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(userData));
    } catch {
      /* ignore */
    }
    setExpiredMessage(null);
    setUser(userData);
  }, []);

  // Server rejected our token (expired / account removed)
  useEffect(() => {
    const onExpired = (e) => {
      logout();
      setExpiredMessage(e.detail || 'Your session has expired. Please log in again.');
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [logout]);

  // Proactively sign out the moment the token expires
  useEffect(() => {
    if (!user) return undefined;
    const exp = tokenExpiry(tokenStore.get());
    if (!exp) return undefined;
    const timer = setTimeout(() => {
      logout();
      setExpiredMessage('Your session has expired. Please log in again.');
    }, Math.min(exp - Date.now(), 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [user, logout]);

  // Keep multiple tabs in sync (logout in one tab logs out all)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === USER_KEY || e.key === 'gc_token') setUser(readStoredSession());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo(
    () => ({ user, login, logout, expiredMessage, clearExpiredMessage: () => setExpiredMessage(null) }),
    [user, login, logout, expiredMessage]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
