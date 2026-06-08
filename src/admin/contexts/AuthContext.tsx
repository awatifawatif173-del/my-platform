import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';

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
}

const STORAGE_KEY = 'cauri_admin_auth_v1';

// Hardcoded prototype credentials. Replace with real auth later.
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
};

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

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, logout }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
