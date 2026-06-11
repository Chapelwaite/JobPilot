import { createContext, useCallback, useEffect, useState } from 'react';
import * as authApi from '../api/authApi.js';

const TOKEN_KEY = 'jobpilot_token';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  // On mount: if we have a token, hydrate the user from /auth/me.
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const stored = localStorage.getItem(TOKEN_KEY);
      if (!stored) {
        setLoading(false);
        return;
      }
      try {
        const { user: me } = await authApi.getMe();
        if (active) {
          setUser(me);
          setToken(stored);
        }
      } catch {
        // Invalid/expired token — clear it.
        localStorage.removeItem(TOKEN_KEY);
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { token: newToken, user: loggedIn } = await authApi.login(credentials);
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(async (payload) => {
    const { token: newToken, user: created } = await authApi.register(payload);
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((partial) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  }, []);

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
