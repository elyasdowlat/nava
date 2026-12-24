/**
 * Auth context — React Native compatible با AsyncStorage.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  api,
  clearStoredAuth,
  getStoredAuth,
  setStoredAuth,
  type StoredAuth,
  type User,
} from "./api";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithPhone: (phoneNumber: string) => Promise<{ otpRequired: boolean }>;
  registerWithEmail: (email: string, password: string, username?: string, displayName?: string) => Promise<void>;
  registerWithPhone: (phoneNumber: string, username?: string, displayName?: string) => Promise<{ otpRequired: boolean }>;
  verifyOtp: (phoneNumber: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<StoredAuth | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const stored = await getStoredAuth();
      setAuth(stored);
      setIsLoading(false);
    })();
  }, []);

  const persistAuth = useCallback(async (data: Awaited<ReturnType<typeof api.loginByEmail>>) => {
    const stored: StoredAuth = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      expiresAt: data.expiresAt,
      user: data.user,
    };
    await setStoredAuth(stored);
    setAuth(stored);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const data = await api.loginByEmail(email, password);
    await persistAuth(data);
  }, [persistAuth]);

  const loginWithPhone = useCallback(async (phoneNumber: string) => {
    await api.loginByPhone(phoneNumber);
    return { otpRequired: true };
  }, []);

  const registerWithEmail = useCallback(async (
    email: string, password: string, username?: string, displayName?: string
  ) => {
    const data = await api.registerByEmail(email, password, username, displayName);
    await persistAuth(data);
  }, [persistAuth]);

  const registerWithPhone = useCallback(async (
    phoneNumber: string, username?: string, displayName?: string
  ) => {
    await api.registerByPhone(phoneNumber, username, displayName);
    return { otpRequired: true };
  }, []);

  const verifyOtp = useCallback(async (phoneNumber: string, code: string) => {
    const data = await api.verifyOtp(phoneNumber, code);
    await persistAuth(data);
  }, [persistAuth]);

  const logout = useCallback(async () => {
    if (auth?.refreshToken) {
      try { await api.logout(auth.refreshToken); } catch { /* ignore */ }
    }
    await clearStoredAuth();
    setAuth(null);
  }, [auth]);

  const value: AuthContextValue = {
    user: auth?.user ?? null,
    isLoading,
    isAuthenticated: !!auth,
    loginWithEmail,
    loginWithPhone,
    registerWithEmail,
    registerWithPhone,
    verifyOtp,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
