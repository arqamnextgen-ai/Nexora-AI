'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  language_preference: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string) => Promise<AuthUser>;
  logout: () => void;
  getRole: () => string | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * Fetch the authoritative user profile from the backend.
   * Role comes from the DATABASE — never from localStorage alone.
   */
  const fetchUserFromBackend = useCallback(async (authToken: string): Promise<AuthUser> => {
    const res = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` }
    });
    return res.data as AuthUser;
  }, []);

  // On mount: restore session from localStorage and re-validate with backend
  useEffect(() => {
    const storedToken = typeof window !== 'undefined'
      ? localStorage.getItem('nexora_token')
      : null;

    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    setToken(storedToken);
    fetchUserFromBackend(storedToken)
      .then((userData) => {
        setUser(userData);
        // Keep localStorage in sync with backend truth
        localStorage.setItem('nexora_user_role', userData.role);
        localStorage.setItem('nexora_user_name', userData.full_name);
      })
      .catch(() => {
        // Token invalid/expired — clear everything
        localStorage.removeItem('nexora_token');
        localStorage.removeItem('nexora_user_role');
        localStorage.removeItem('nexora_user_name');
        setToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, [fetchUserFromBackend]);

  /**
   * Login: store token then fetch user profile from backend.
   * Returns the verified AuthUser for immediate role-based routing.
   */
  const login = async (authToken: string): Promise<AuthUser> => {
    localStorage.setItem('nexora_token', authToken);
    setToken(authToken);
    const userData = await fetchUserFromBackend(authToken);
    setUser(userData);
    localStorage.setItem('nexora_user_role', userData.role);
    localStorage.setItem('nexora_user_name', userData.full_name);
    return userData;
  };

  /**
   * Logout: clear all auth state and storage.
   */
  const logout = () => {
    localStorage.removeItem('nexora_token');
    localStorage.removeItem('nexora_user_role');
    localStorage.removeItem('nexora_user_name');
    localStorage.removeItem('nexora_user_lang');
    setToken(null);
    setUser(null);
    // Hard navigate to login to prevent back-button access
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  const getRole = (): string | null => user?.role ?? null;

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isAuthenticated: !!user && !!token,
      isLoading,
      login,
      logout,
      getRole,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider');
  return ctx;
}
