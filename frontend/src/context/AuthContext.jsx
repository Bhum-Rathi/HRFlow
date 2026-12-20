import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService.js';
import { getStoredToken, setStoredToken } from '../services/api.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setEmployee(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      clearSession();
      setLoading(false);
      return;
    }

    try {
      const data = await authService.me();
      setUser(data.user);
      setEmployee(data.employee || null);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshProfile();

    const handleUnauthorized = () => clearSession();
    window.addEventListener('hrflow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('hrflow:unauthorized', handleUnauthorized);
  }, [refreshProfile, clearSession]);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    setEmployee(data.employee || null);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    setStoredToken(data.token);
    setUser(data.user);
    setEmployee(data.employee || null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await authService.logout();
      }
    } catch {
      // Ignore network errors on logout and always clear local session
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        setEmployee,
        loading,
        isAuthenticated: Boolean(user),
        isHR: user?.role === 'hr',
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
