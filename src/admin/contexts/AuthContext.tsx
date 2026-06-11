import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { setActiveOwner } from '../data/activeOwner';

interface AuthUser {
  username: string;
  displayName: string;
  email: string;
  avatarColor: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  /** Instant workspace switch — no password prompt; already authed. */
  switchTo: (username: string) => boolean;
}

const STORAGE_KEY = 'cauri_admin_auth_v1';

// Hardcoded prototype credentials. Replace with real auth later.
// Three seller accounts: each one logs in with their own password and only
// sees their own Products + Orders. Shared screens (Dashboard, Customers,
// Apps, Storefront editor) aggregate across all three.
const VALID_USERS: Record<string, { password: string; user: AuthUser }> = {
  ismail: {
    password: 'ismail2003',
    user: {
      username: 'ismail',
      displayName: 'Ismail',
      email: 'ismail@cauri.shop',
      avatarColor: '#FF9800',
    },
  },
  simo: {
    password: 'simo2003',
    user: {
      username: 'simo',
      displayName: 'Simo',
      email: 'simo@cauri.shop',
      avatarColor: '#10B981',
    },
  },
  younes: {
    password: 'younes2003',
    user: {
      username: 'younes',
      displayName: 'Younes',
      email: 'younes@cauri.shop',
      avatarColor: '#6366F1',
    },
  },
};

/** Public catalog of all sellers — read by the top-bar switcher and the
 *  "Duplicate to seller" modal. Order matches dashboard column order. */
export const SELLER_ACCOUNTS: AuthUser[] = Object.values(VALID_USERS).map((v) => v.user);

/** Switch the active workspace WITHOUT a password prompt (already authed
 *  as one of the sellers). Intended as a workspace switcher, not auth. */
export function rawSwitchUser(username: string): AuthUser | null {
  const entry = VALID_USERS[username.trim().toLowerCase()];
  return entry?.user ?? null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
    // Publish the active workspace to the data layer (filters products & orders).
    setActiveOwner(user?.username ?? null);
  }, [user]);

  const login = useCallback<AuthContextValue['login']>(async (username, password) => {
    await new Promise((r) => setTimeout(r, 450));
    const entry = VALID_USERS[username.trim().toLowerCase()];
    if (!entry || entry.password !== password) {
      return { ok: false, error: 'Identifiants incorrects.' };
    }
    setUser(entry.user);
    return { ok: true };
  }, []);

  const logout = useCallback(() => setUser(null), []);

  const switchTo = useCallback((username: string) => {
    const next = rawSwitchUser(username);
    if (!next) return false;
    setUser(next);
    return true;
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, logout, switchTo }),
    [user, login, logout, switchTo],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
