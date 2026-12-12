import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { authApi } from '@/src/api/auth';
import { registerUnauthorizedHandler } from '@/src/api/client';
import { tokenStorage } from '@/src/auth/storage';
import type {
  AuthGuard,
  AuthUser,
  LoginRequest,
  UserRole,
} from '@/src/types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  role: UserRole | null;
  guard: AuthGuard | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (payload: LoginRequest) => Promise<UserRole>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [guard, setGuard] = useState<AuthGuard | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearLocalSession = useCallback(async () => {
    await tokenStorage.clearSession();
    setUser(null);
    setRole(null);
    setGuard(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      void clearLocalSession();
    });
  }, [clearLocalSession]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const token = await tokenStorage.getToken();
        if (!token) {
          return;
        }
        const me = await authApi.me();
        if (!active) return;
        setUser(me.user);
        setRole(me.role);
        setGuard(me.guard);
      } catch {
        if (active) {
          await clearLocalSession();
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [clearLocalSession]);

  const signIn = useCallback(async (payload: LoginRequest): Promise<UserRole> => {
    const res = await authApi.login(payload);
    await tokenStorage.saveSession(res.access_token, res.role, res.guard);
    setUser(res.user);
    setRole(res.role);
    setGuard(res.guard);
    return res.role;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if token was already expired
    } finally {
      await clearLocalSession();
    }
  }, [clearLocalSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role,
      guard,
      isLoading,
      isAuthenticated: Boolean(user && role),
      signIn,
      signOut,
    }),
    [user, role, guard, isLoading, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
