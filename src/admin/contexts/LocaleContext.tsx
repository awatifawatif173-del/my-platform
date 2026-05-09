import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { getT, TKey } from '../i18n/translations';

export type Locale = 'fr' | 'en' | 'ar';

export const LOCALES: { code: Locale; label: string; flag: string }[] = [
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'ar', label: 'Arabic', flag: '🇲🇦' },
];

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  isRtl: boolean;
  t: (key: TKey) => string;
}

const STORAGE_KEY = 'cauri_admin_locale_v1';

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (stored && LOCALES.some((l) => l.code === stored)) return stored;
    } catch {}
    return 'fr';
  });

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, locale); } catch {}
    // Apply RTL direction to admin shell
    const dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('dir', dir);
    return () => { document.documentElement.setAttribute('dir', 'ltr'); };
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, isRtl: locale === 'ar', t: getT(locale) }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
