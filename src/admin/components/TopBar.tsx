import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, ChevronDown, Menu, Bell, Search, LogOut, User, Globe } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useLocale, LOCALES } from '../contexts/LocaleContext';

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/admin': { title: 'Tableau de bord', subtitle: 'Vue d\'ensemble en temps réel.' },
  '/admin/statistics': { title: 'Statistiques', subtitle: 'Analyse profonde des performances.' },
  '/admin/products': { title: 'Produits', subtitle: 'Gérez votre catalogue.' },
  '/admin/orders': { title: 'Commandes', subtitle: 'Pipeline paiement à la livraison.' },
  '/admin/customers': { title: 'Clients', subtitle: 'Base clients & fidélisation.' },
  '/admin/apps': { title: 'Applications', subtitle: 'Intégrations & pixels.' },
  '/admin/settings': { title: 'Paramètres', subtitle: 'Compte & connexion.' },
};

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();
  const { locale, setLocale } = useLocale();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const meta = PAGE_TITLES[pathname] ?? { title: 'Admin', subtitle: '' };

  const [profileOpen, setProfileOpen] = useState(false);
  const [localeOpen, setLocaleOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const localeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (localeRef.current && !localeRef.current.contains(e.target as Node)) setLocaleOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  const currentLocale = LOCALES.find((l) => l.code === locale)!;

  return (
    <header className="sticky top-0 z-40 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-[var(--admin-border)] bg-[var(--admin-glass)] backdrop-blur-xl">
      {/* Left: Mobile menu + Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-extrabold text-[var(--admin-text)] tracking-tight leading-tight truncate">{meta.title}</h1>
          <p className="text-[11px] sm:text-xs font-medium text-[var(--admin-muted)] truncate">{meta.subtitle}</p>
        </div>
      </div>

      {/* Center: Search (desktop) */}
      <div className="hidden md:flex flex-1 max-w-md mx-4">
        <div className="w-full relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)]" />
          <input
            type="search"
            placeholder="Rechercher commandes, produits, clients…"
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-muted)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/10 transition"
          />
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Theme toggle */}
        <button
          onClick={toggle}
          className="relative w-9 h-9 rounded-xl flex items-center justify-center text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
          aria-label={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Locale */}
        <div ref={localeRef} className="relative">
          <button
            onClick={() => setLocaleOpen((o) => !o)}
            className="h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
            aria-haspopup="listbox"
            aria-expanded={localeOpen}
          >
            <Globe className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">{currentLocale.code}</span>
          </button>
          {localeOpen && (
            <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl overflow-hidden">
              <ul className="py-1.5">
                {LOCALES.map((l) => (
                  <li key={l.code}>
                    <button
                      onClick={() => { setLocale(l.code); setLocaleOpen(false); }}
                      className={[
                        'w-full px-3 py-2 flex items-center gap-2 text-sm font-semibold text-left transition-colors',
                        l.code === locale
                          ? 'bg-[#FF9800]/10 text-[#FF9800]'
                          : 'text-[var(--admin-text)] hover:bg-[var(--admin-hover)]',
                      ].join(' ')}
                    >
                      <span className="text-base leading-none">{l.flag}</span>
                      <span>{l.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Notifications */}
        <button className="relative w-9 h-9 rounded-xl flex items-center justify-center text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition" aria-label="Notifications">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF9800] ring-2 ring-[var(--admin-glass)] animate-pulse" />
        </button>

        {/* Profile */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setProfileOpen((o) => !o)}
            className="h-9 pl-1 pr-2 rounded-xl flex items-center gap-2 hover:bg-[var(--admin-hover)] active:scale-95 transition"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
          >
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-extrabold uppercase"
              style={{ backgroundColor: user?.avatarColor ?? '#FF9800' }}
            >
              {user?.displayName?.charAt(0) ?? 'A'}
            </span>
            <span className="hidden sm:block text-sm font-bold text-[var(--admin-text)] truncate max-w-[120px]">{user?.displayName}</span>
            <ChevronDown className={['w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform', profileOpen ? 'rotate-180' : ''].join(' ')} />
          </button>
          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--admin-border)]">
                <p className="text-sm font-extrabold text-[var(--admin-text)] truncate">{user?.displayName}</p>
                <p className="text-xs text-[var(--admin-muted)] truncate">{user?.email}</p>
              </div>
              <ul className="py-1.5">
                <li>
                  <Link
                    to="/admin/settings"
                    onClick={() => setProfileOpen(false)}
                    className="w-full px-4 py-2 flex items-center gap-2.5 text-sm font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition-colors"
                  >
                    <User className="w-4 h-4 text-[var(--admin-muted)]" />
                    Gérer mon compte
                  </Link>
                </li>
                <li>
                  <button
                    onClick={() => { setProfileOpen(false); logout(); navigate('/admin/login'); }}
                    className="w-full px-4 py-2 flex items-center gap-2.5 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Se déconnecter
                  </button>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
