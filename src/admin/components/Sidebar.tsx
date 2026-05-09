import { NavLink, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  LayoutDashboard, BarChart3, Package, ShoppingCart, Users, Boxes, Settings, LifeBuoy, Store,
} from 'lucide-react';
import { useLocale } from '../contexts/LocaleContext';
import type { TKey } from '../i18n/translations';

const NAV_ITEMS: { to: string; end?: boolean; icon: typeof LayoutDashboard; labelKey: TKey }[] = [
  { to: '/admin', end: true, icon: LayoutDashboard, labelKey: 'nav.dashboard' },
  { to: '/admin/statistics', icon: BarChart3, labelKey: 'nav.statistics' },
  { to: '/admin/products', icon: Package, labelKey: 'nav.products' },
  { to: '/admin/orders', icon: ShoppingCart, labelKey: 'nav.orders' },
  { to: '/admin/customers', icon: Users, labelKey: 'nav.customers' },
  { to: '/admin/apps', end: true, icon: Boxes, labelKey: 'nav.apps' },
  { to: '/admin/apps/store', icon: Store, labelKey: 'store.title' },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useLocale();

  return (
    <aside className="h-full w-[240px] shrink-0 flex flex-col bg-[var(--admin-sidebar)] border-r border-[var(--admin-border)]">
      {/* Brand */}
      <Link
        to="/admin"
        onClick={onNavigate}
        className="flex items-center gap-2.5 px-5 h-16 border-b border-[var(--admin-border)] group"
      >
        <span className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF9800] to-[#E07B25] flex items-center justify-center shadow-md shadow-[#FF9800]/30 overflow-hidden">
          <span className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
          <span className="text-white text-xl leading-none">🐚</span>
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF9800]">Admin</p>
          <p className="text-[15px] font-extrabold text-[var(--admin-text)] -mt-0.5">CAURI Shop</p>
        </div>
      </Link>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        <p className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--admin-muted)]">Pilotage</p>
        {NAV_ITEMS.map((item) => (
          <SidebarLink key={item.to} to={item.to} end={item.end} icon={item.icon} label={t(item.labelKey)} onClick={onNavigate} />
        ))}
      </nav>

      {/* Footer nav */}
      <div className="p-3 border-t border-[var(--admin-border)] space-y-0.5">
        <SidebarLink to="/admin/settings" icon={Settings} label={t('nav.settings')} onClick={onNavigate} />
        <a
          href="https://wa.me/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-[var(--admin-muted)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)] transition-colors"
        >
          <LifeBuoy className="w-4 h-4" />
          {t('nav.support')}
        </a>
      </div>
    </aside>
  );
}

function SidebarLink({
  to, end, icon: Icon, label, onClick,
}: { to: string; end?: boolean; icon: typeof LayoutDashboard; label: string; onClick?: () => void }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        [
          'group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors',
          isActive
            ? 'text-[#FF9800] bg-[#FF9800]/10'
            : 'text-[var(--admin-text-soft)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)]',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="sidebar-active-bar"
              className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-[#FF9800]"
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
          )}
          <Icon className={['w-4 h-4 shrink-0 transition-transform group-hover:scale-110', isActive ? 'text-[#FF9800]' : ''].join(' ')} />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}
