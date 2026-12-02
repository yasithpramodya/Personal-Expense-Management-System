import { createContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('pem_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('pem_token'));
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem('pem_token');
    localStorage.removeItem('pem_user');
    setToken(null);
    setUser(null);
  }, []);

  // Verify token on initial load
  useEffect(() => {
    async function verifySession() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authAPI.getProfile();
        setUser(res.data.data);
        localStorage.setItem('pem_user', JSON.stringify(res.data.data));
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    }
    verifySession();
  }, [token, logout]);

  const login = async (credentials) => {
    const res = await authAPI.login(credentials);
    const { token: newToken, user: userData } = res.data.data;
    localStorage.setItem('pem_token', newToken);
    localStorage.setItem('pem_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (payload) => {
    const res = await authAPI.register(payload);
    const { token: newToken, user: userData } = res.data.data;
    localStorage.setItem('pem_token', newToken);
    localStorage.setItem('pem_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const updateUser = (updated) => {
    setUser(updated);
    localStorage.setItem('pem_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
