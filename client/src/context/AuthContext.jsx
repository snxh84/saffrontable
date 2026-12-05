import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { get, post, put, setToken, getToken, getError } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setInitializing(false);
      return null;
    }
    try {
      const data = await get('/auth/me');
      setUser(data);
      return data;
    } catch {
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    try {
      const data = await post('/auth/login', { email, password });
      setToken(data.token);
      setUser(data.user);
      return { user: data.user };
    } catch (err) {
      const e = getError(err);
      return { error: e };
    }
  }, []);

  const register = useCallback(async (payload) => {
    try {
      const data = await post('/auth/register', payload);
      setToken(data.token);
      setUser(data.user);
      return { user: data.user, devToken: data.devToken };
    } catch (err) {
      const e = getError(err);
      return { error: e };
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    window.dispatchEvent(new Event('st:logout'));
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await put('/auth/profile', payload);
    setUser(data);
    return data;
  }, []);

  const value = {
    user,
    setUser,
    initializing,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    refresh,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
