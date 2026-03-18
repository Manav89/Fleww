import { createContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import {
  getToken,
  setToken,
  removeToken,
} from '../utils/authStorage';

export const AuthContext = createContext();

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const logoutTimerRef = useRef(null);

  // Set the default Authorization header for Axios
  const setAuthHeader = useCallback((token) => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common['Authorization'];
    }
  }, []);

  const clearLogoutTimer = useCallback(() => {
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
  }, []);

  const parseJwt = useCallback((token) => {
    if (!token) return null;
    try {
      const payload = token.split('.')[1];
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
      return JSON.parse(atob(padded));
    } catch (err) {
      return null;
    }
  }, []);

  const scheduleAutoLogout = useCallback((expSeconds) => {
    clearLogoutTimer();
    if (!expSeconds) return;
    const msUntilExpiry = expSeconds * 1000 - Date.now();
    if (msUntilExpiry <= 0) return;
    logoutTimerRef.current = setTimeout(() => {
      // Auto-logout on token expiry
      removeToken();
      setAuthHeader(null);
      setUser(null);
      window.location.href = '/login';
    }, msUntilExpiry);
  }, [clearLogoutTimer, setAuthHeader]);

  const clearSession = useCallback((redirect = false) => {
    removeToken();
    setAuthHeader(null);
    setUser(null);
    clearLogoutTimer();
    if (redirect) {
      window.location.href = '/login';
    }
  }, [clearLogoutTimer, setAuthHeader]);

  const fetchUser = useCallback(async () => {
    const token = getToken();
    if (token) {
      const payload = parseJwt(token);
      const exp = payload?.exp;
      if (exp && exp * 1000 <= Date.now()) {
        clearSession(false);
        setLoading(false);
        return;
      }
      setAuthHeader(token);
      if (exp) {
        scheduleAutoLogout(exp);
      }
      try {
        const res = await api.get('/auth/me');
        setUser(res.data);
      } catch (err) {
        console.error("Session expired or invalid token");
        clearSession(false);
      }
    }
    setLoading(false);
  }, [clearSession, parseJwt, scheduleAutoLogout, setAuthHeader]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  /**
   * Login helper
   * Expects an object containing both { user, token }
   */
  const login = (userData, token) => {
    if (token) {
      setToken(token);
      setAuthHeader(token);
      const payload = parseJwt(token);
      if (payload?.exp) {
        scheduleAutoLogout(payload.exp);
      }
    }
    setUser(userData);
  };

  /**
   * Logout helper
   * Clears storage, headers, and state
   */
  const logout = () => {
    clearSession(true);
  };

  // Shared state and methods
  const value = {
    user,
    setUser,
    login,
    logout,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin' || user?.role === 'superadmin',
    isHost: user?.role === 'host' && user?.isHostApproved
  };

  return (
    <AuthContext.Provider value={value}>
      {/* Only render children once we've attempted to verify 
        the user from the token in localStorage 
      */}
      {!loading ? children : (
        <div className="h-screen w-screen flex items-center justify-center bg-white dark:bg-neutral-950">
           <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
    </AuthContext.Provider>
  );
}
