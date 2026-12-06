'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getApiBaseUrl, setAuthToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [integrations, setIntegrations] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetch('/users/me');
      setUser(res.data.user);
      setProfile(res.data.profile);
      setUnreadNotifications(res.data.unreadNotifications || 0);
      setIntegrations(res.data.integrations || {});
      return res.data.user;
    } catch {
      setUser(null);
      setProfile(null);
      setUnreadNotifications(0);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signIn = useCallback(
    async ({ email, password }) => {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/auth/sign-in/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const tokenHeader = response.headers.get('set-auth-token');
      if (tokenHeader) setAuthToken(tokenHeader);

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Invalid email or password.');
      }
      if (data?.token) setAuthToken(data.token);

      const loadedUser = await refreshSession();
      return loadedUser;
    },
    [refreshSession]
  );

  const signUp = useCallback(
    async ({ name, email, password, role = 'patient', phone = '' }) => {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/auth/sign-up/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password, role, phone }),
      });

      const tokenHeader = response.headers.get('set-auth-token');
      if (tokenHeader) setAuthToken(tokenHeader);

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || 'Registration failed. Please verify your details.');
      }
      if (data?.token) setAuthToken(data.token);

      const loadedUser = await refreshSession();
      return loadedUser;
    },
    [refreshSession]
  );

  const signOut = useCallback(async () => {
    try {
      const baseUrl = getApiBaseUrl();
      await fetch(`${baseUrl}/auth/sign-out`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // ignore network error during logout
    } finally {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
      setUnreadNotifications(0);
    }
  }, []);

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    const baseUrl = getApiBaseUrl();
    const res = await apiFetch('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword, revokeOtherSessions: false }),
    });
    return res;
  }, []);

  const requestPasswordReset = useCallback(async ({ email, redirectTo }) => {
    const baseUrl = getApiBaseUrl();
    const response = await fetch(`${baseUrl}/auth/request-password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, redirectTo }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.message || 'Unable to process password reset request.');
    }
    return data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        unreadNotifications,
        setUnreadNotifications,
        integrations,
        isLoading,
        signIn,
        signUp,
        signOut,
        changePassword,
        requestPasswordReset,
        refreshSession,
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
