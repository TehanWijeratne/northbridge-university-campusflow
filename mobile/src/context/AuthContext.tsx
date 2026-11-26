import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setAuthToken, setUnauthorizedHandler } from '@/api/client';
import { authApi, type AuthResult } from '@/api/services';
import type { User } from '@/api/types';
import { tokenStorage } from '@/lib/storage';

const TOKEN_KEY = 'campusflow.token';

interface AuthState {
  user: User | null;
  initialising: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (body: Parameters<typeof authApi.register>[0]) => Promise<User>;
  signOut: () => Promise<void>;
  setUser: (u: User) => void;
  applyAuth: (r: AuthResult) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initialising, setInitialising] = useState(true);

  const clear = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    await tokenStorage.remove(TOKEN_KEY);
  }, []);

  // Restore a saved session on launch and verify it with the server.
  useEffect(() => {
    setUnauthorizedHandler(() => void clear());
    (async () => {
      try {
        const token = await tokenStorage.get(TOKEN_KEY);
        if (token) {
          setAuthToken(token);
          setUser(await authApi.me());
        }
      } catch (e) {
        // Only discard the token if the server rejected it; keep it on network errors.
        if ((e as { status?: number }).status === 401) await clear();
      } finally {
        setInitialising(false);
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  const applyAuth = useCallback(async ({ token, user: u }: AuthResult) => {
    setAuthToken(token);
    await tokenStorage.set(TOKEN_KEY, token);
    setUser(u);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const r = await authApi.login(email, password);
    await applyAuth(r);
    return r.user;
  }, [applyAuth]);

  const signUp = useCallback(async (body: Parameters<typeof authApi.register>[0]) => {
    const r = await authApi.register(body);
    await applyAuth(r);
    return r.user;
  }, [applyAuth]);

  const signOut = useCallback(async () => {
    try { await authApi.logout(); } catch { /* still sign out locally */ }
    await clear();
  }, [clear]);

  const value = useMemo(
    () => ({ user, initialising, signIn, signUp, signOut, setUser, applyAuth }),
    [user, initialising, signIn, signUp, signOut, applyAuth],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
