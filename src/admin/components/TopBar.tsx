import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, ChevronDown, Menu, Bell, Search, LogOut, User, Globe, X, ShoppingCart, Package, Users } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useLocale, LOCALES } from '../contexts/LocaleContext';
import { SellerSwitcher } from './SellerSwitcher';
import type { AdminOrder } from '../data/mock';
import { fetchProducts, fetchOrders, type Product } from '../data/db';

interface SearchResult {
  type: 'product' | 'order' | 'customer';
  key: string;
  title: string;
  subtitle: string;
  term: string;
  to: string;
  image?: string;
}

interface Notification {
  id: string;
  title: string;
  body: string;
  time: Date;
  read: boolean;
  type: 'order' | 'info';
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const PAGE_META: Record<string, [string, string]> = {
    '/admin': ['page.dashboard.title', 'page.dashboard.subtitle'],
    '/admin/statistics': ['page.statistics.title', 'page.statistics.subtitle'],
    '/admin/products': ['page.products.title', 'page.products.subtitle'],
    '/admin/orders': ['page.orders.title', 'page.orders.subtitle'],
    '/admin/customers': ['page.customers.title', 'page.customers.subtitle'],
    '/admin/apps': ['page.apps.title', 'page.apps.subtitle'],
    '/admin/apps/markets': ['markets.title', 'markets.subtitle'],
    '/admin/settings': ['page.settings.title', 'page.settings.subtitle'],
    '/admin/apps/store': ['store.title', 'store.subtitle'],
  };
  const pageMeta = PAGE_META[pathname] ?? ['page.dashboard.title', 'page.dashboard.subtitle'];
  const meta = { title: t(pageMeta[0] as import('../i18n/translations').TKey), subtitle: t(pageMeta[1] as import('../i18n/translations').TKey) };

  const [profileOpen, setProfileOpen] = useState(false);
  const [localeOpen, setLocaleOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: 'n0',
      title: 'Bienvenue dans le dashboard !',
      body: 'Toutes vos nouvelles commandes apparaîtront ici.',
      time: new Date(Date.now() - 300000),
      read: false,
      type: 'info',
    },
  ]);

  // Global search
  const [searchQ, setSearchQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);

  const profileRef = useRef<HTMLDivElement>(null);
  const localeRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Load products + orders once (cached) to power the global search.
  useEffect(() => {
    void fetchProducts().then(setProducts);
    void fetchOrders().then(setOrders);
  }, []);

  const results = useMemo<SearchResult[]>(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return [];
    const out: SearchResult[] = [];
    let pc = 0;
    for (const p of products) {
      if (pc >= 5) break;
      if (p.name.toLowerCase().includes(q) || (p.sku ?? '').toLowerCase().includes(q)) {
        out.push({ type: 'product', key: `p-${p.id}`, title: p.name, subtitle: p.sku ? `SKU · ${p.sku}` : 'Produit', term: p.name, to: '/admin/products', image: p.image });
        pc++;
      }
    }
    let oc = 0;
    for (const o of orders) {
      if (oc >= 5) break;
      if (o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.customerPhone.includes(q)) {
        out.push({ type: 'order', key: `o-${o.id}`, title: o.id, subtitle: `${o.customerName} · ${o.total.toLocaleString('fr-FR')} FCFA`, term: o.id, to: '/admin/orders' });
        oc++;
      }
    }
    const seen = new Set<string>();
    let cc = 0;
    for (const o of orders) {
      if (cc >= 5) break;
      if (seen.has(o.customerPhone)) continue;
      if (o.customerName.toLowerCase().includes(q) || o.customerPhone.includes(q)) {
        seen.add(o.customerPhone);
        out.push({ type: 'customer', key: `c-${o.customerPhone}`, title: o.customerName, subtitle: o.customerPhone, term: o.customerPhone, to: '/admin/customers' });
        cc++;
      }
    }
    return out;
  }, [searchQ, products, orders]);

  function goToResult(r: SearchResult) {
    setSearchOpen(false);
    setSearchQ('');
    navigate(`${r.to}?q=${encodeURIComponent(r.term)}`);
  }

  // Listen for new orders
  useEffect(() => {
    const handler = (e: Event) => {
      const order = (e as CustomEvent<AdminOrder>).detail;
      const notif: Notification = {
        id: `notif-${order.id}`,
        title: `${t('topbar.newOrder')} · ${order.id}`,
        body: `${t('topbar.orderFrom')} ${order.customerName} — ${order.total.toLocaleString('fr-FR')} FCFA`,
        time: new Date(),
        read: false,
        type: 'order',
      };
      setNotifications((prev) => [notif, ...prev].slice(0, 20));
    };
    window.addEventListener('cauri:new-order', handler);
    return () => window.removeEventListener('cauri:new-order', handler);
  }, [t]);

  // Close dropdowns on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (localeRef.current && !localeRef.current.contains(e.target as Node)) setLocaleOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  const currentLocale = LOCALES.find((l) => l.code === locale)!;
  const unread = notifications.filter((n) => !n.read).length;

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }
  function dismissNotif(id: string) {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }

  return (
    <header className="sticky top-0 z-40 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-[var(--admin-border)] bg-[var(--admin-glass)] backdrop-blur-xl">
      {/* Left */}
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

      {/* Center: Global search */}
      <div ref={searchRef} className="hidden md:flex flex-1 max-w-md mx-4">
        <div className="w-full relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--admin-muted)] z-10" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => { setSearchQ(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length > 0) goToResult(results[0]);
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            placeholder={t('topbar.search')}
            className="w-full h-9 pl-9 pr-8 rounded-xl bg-[var(--admin-input)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-muted)] outline-none focus:border-[#FF9800]/50 focus:ring-4 focus:ring-[#FF9800]/10 transition"
          />
          {searchQ && (
            <button
              onClick={() => { setSearchQ(''); setSearchOpen(false); }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
              aria-label="Effacer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {searchOpen && searchQ.trim() && (
            <div className="absolute top-full mt-2 left-0 right-0 z-50 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden">
              {results.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-[var(--admin-muted)] font-medium">
                  Aucun résultat pour « {searchQ} »
                </p>
              ) : (
                <ul className="max-h-[70vh] overflow-y-auto py-1.5">
                  {results.map((r) => (
                    <li key={r.key}>
                      <button
                        onClick={() => goToResult(r)}
                        className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-[var(--admin-hover)] transition-colors"
                      >
                        <span className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-[var(--admin-hover)] overflow-hidden">
                          {r.type === 'product' && r.image ? <img src={r.image} alt="" className="w-full h-full object-cover" />
                            : r.type === 'product' ? <Package className="w-4 h-4 text-violet-500" />
                            : r.type === 'order' ? <ShoppingCart className="w-4 h-4 text-emerald-500" />
                            : <Users className="w-4 h-4 text-cyan-500" />}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm font-bold text-[var(--admin-text)] truncate">{r.title}</span>
                          <span className="block text-[11px] text-[var(--admin-muted)] truncate">{r.subtitle}</span>
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--admin-muted)] shrink-0">
                          {r.type === 'product' ? 'Produit' : r.type === 'order' ? 'Commande' : 'Client'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Theme */}
        <button
          onClick={toggle}
          className="relative w-9 h-9 rounded-xl flex items-center justify-center text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
          aria-label={theme === 'dark' ? t('topbar.lightMode') : t('topbar.darkMode')}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Locale */}
        <div ref={localeRef} className="relative">
          <button
            onClick={() => setLocaleOpen((o) => !o)}
            className="h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
          >
            <Globe className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">{currentLocale.code}</span>
          </button>
          {localeOpen && (
            <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl overflow-hidden z-50">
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
                      {l.code === locale && <span className="ml-auto text-[10px]">✓</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((o) => !o)}
            className="relative w-9 h-9 rounded-xl flex items-center justify-center text-[var(--admin-text)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
            aria-label={t('topbar.notifications')}
          >
            <Bell className="w-4 h-4" />
            {unread > 0 && (
              <span className="absolute top-1 right-1 min-w-[14px] h-3.5 px-0.5 rounded-full bg-[#FF9800] text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-[var(--admin-glass)] animate-pulse">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--admin-border)]">
                <p className="font-extrabold text-[var(--admin-text)] text-sm">{t('topbar.notifications')}</p>
                {unread > 0 && (
                  <button onClick={markAllRead} className="text-[10px] font-bold text-[#FF9800] hover:underline">
                    {t('topbar.markAllRead')}
                  </button>
                )}
              </div>
              <ul className="max-h-80 overflow-y-auto divide-y divide-[var(--admin-border)]">
                {notifications.length === 0 ? (
                  <li className="px-4 py-8 text-center text-sm text-[var(--admin-muted)]">{t('topbar.noNotifications')}</li>
                ) : (
                  notifications.map((n) => (
                    <li key={n.id} className={['flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[var(--admin-hover)]', !n.read ? 'bg-[#FF9800]/5' : ''].join(' ')}>
                      <div className={['w-8 h-8 rounded-xl flex items-center justify-center shrink-0', n.type === 'order' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-[#FF9800]/15 text-[#FF9800]'].join(' ')}>
                        {n.type === 'order' ? <ShoppingCart className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[var(--admin-text)] truncate">{n.title}</p>
                        <p className="text-[11px] text-[var(--admin-muted)] font-medium leading-snug">{n.body}</p>
                        <p className="text-[10px] text-[var(--admin-muted)] mt-1">{n.time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                      <button onClick={() => dismissNotif(n.id)} className="shrink-0 p-1 rounded-lg text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition">
                        <X className="w-3 h-3" />
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        {/* Workspace seller switcher (Ismail / Simo / Younes) */}
        <SellerSwitcher />

        {/* Profile */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setProfileOpen((o) => !o)}
            className="h-9 pl-1 pr-2 rounded-xl flex items-center gap-2 hover:bg-[var(--admin-hover)] active:scale-95 transition"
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
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl overflow-hidden z-50">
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
                    {t('topbar.manageAccount')}
                  </Link>
                </li>
                <li>
                  <button
                    onClick={() => { setProfileOpen(false); logout(); navigate('/admin/login'); }}
                    className="w-full px-4 py-2 flex items-center gap-2.5 text-sm font-semibold text-red-600 hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    {t('topbar.logout')}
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
