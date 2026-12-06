import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getCurrentUser, loginUser, registerUser } from '../api/auth.js';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../api/request.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionMessage, setSessionMessage] = useState('');

  const handleUnauthorized = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setSessionMessage('Your session has expired. Please sign in again.');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();

    getCurrentUser({ signal: controller.signal })
      .then((currentUser) => {
        setUser(currentUser);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        clearStoredToken();
        setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const { token, user: loggedInUser } = await loginUser({ email, password });
    setStoredToken(token);
    setUser(loggedInUser);
    setSessionMessage('');
    return loggedInUser;
  }, []);

  const register = useCallback(async ({ email, password }) => {
    return registerUser({ email, password });
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
    setSessionMessage('');
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage('');
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    loading,
    sessionMessage,
    clearSessionMessage,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}