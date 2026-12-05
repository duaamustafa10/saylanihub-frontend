import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, setAccessToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adminBootstrap, setAdminBootstrap] = useState({
    hasAdmin: true,
    canClaimInitialAdmin: false,
    requiresPasscode: false,
  });

  const refreshBootstrapStatus = useCallback(async () => {
    try {
      const { data } = await authApi.getAdminBootstrapStatus();
      setAdminBootstrap(data);
    } catch {
      // Ignore network failure during initial check
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      try {
        const [{ data }] = await Promise.all([
          authApi.refresh(),
          refreshBootstrapStatus(),
        ]);
        if (active && data?.accessToken && data?.user) {
          setAccessToken(data.accessToken);
          setToken(data.accessToken);
          setUser(data.user);
        }
      } catch {
        setAccessToken(null);
        setToken(null);
        setUser(null);
        await refreshBootstrapStatus();
      } finally {
        if (active) setLoading(false);
      }
    };
    initAuth();
    return () => {
      active = false;
    };
  }, [refreshBootstrapStatus]);

  const applySession = useCallback((userData, accessToken) => {
    setAccessToken(accessToken);
    setToken(accessToken);
    setUser(userData);
  }, []);

  const login = async (credentials) => {
    const { data } = await authApi.login(credentials);
    applySession(data.user, data.accessToken);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    applySession(data.user, data.accessToken);
    return data.user;
  };

  const claimInitialAdmin = async (payload) => {
    const { data } = await authApi.claimAdminBootstrap(payload);
    applySession(data.user, data.accessToken);
    await refreshBootstrapStatus();
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setToken(null);
      setUser(null);
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        adminBootstrap,
        login,
        register,
        claimInitialAdmin,
        logout,
        updateUser,
        refreshBootstrapStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
