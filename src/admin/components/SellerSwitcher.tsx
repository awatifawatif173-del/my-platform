/**
 * Top-bar workspace switcher (Ismail / Simo / Younes).
 *
 * Sits next to the profile button. The currently selected seller drives the
 * server-side scope of the Products and Orders pages — everything else
 * (Dashboard, Customers, Apps, Storefront editor) stays shared.
 *
 * The dropdown is a smooth motion.div with staggered chip entries, the
 * active row gets a brand-colored ring + check mark, and each seller chip
 * carries their personal avatar color.
 */
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Users, ChevronDown } from 'lucide-react';
import { SELLER_ACCOUNTS, useAuth } from '../contexts/AuthContext';

export function SellerSwitcher() {
  const { user, switchTo } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  if (!user) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="h-9 pl-1 pr-2 rounded-xl flex items-center gap-2 border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-hover)] active:scale-95 transition"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span
          className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-extrabold uppercase shadow-sm"
          style={{ backgroundColor: user.avatarColor }}
        >
          {user.displayName.charAt(0)}
        </span>
        <span className="hidden sm:flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-[var(--admin-muted)]" />
          <span className="text-xs font-extrabold text-[var(--admin-text)]">{user.displayName}</span>
        </span>
        <ChevronDown className={['w-3.5 h-3.5 text-[var(--admin-muted)] transition-transform', open ? 'rotate-180' : ''].join(' ')} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="absolute right-0 mt-2 w-64 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl overflow-hidden z-50"
          >
            <div className="px-4 py-3 border-b border-[var(--admin-border)] bg-gradient-to-br from-[#FF9800]/8 to-transparent">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FF9800]">Espace de travail</p>
              <p className="text-xs text-[var(--admin-muted)] font-medium mt-0.5">Choisis le vendeur actif</p>
            </div>
            <ul className="py-1.5">
              {SELLER_ACCOUNTS.map((s, i) => {
                const active = s.username === user.username;
                return (
                  <motion.li
                    key={s.username}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <button
                      onClick={() => { if (!active) switchTo(s.username); setOpen(false); }}
                      className={[
                        'w-full px-3 py-2 flex items-center gap-3 text-left transition-colors',
                        active ? 'bg-[#FF9800]/8' : 'hover:bg-[var(--admin-hover)]',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'relative w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-extrabold uppercase shrink-0 transition-all',
                          active ? 'ring-2 ring-offset-2 ring-offset-[var(--admin-surface)] ring-[#FF9800]' : '',
                        ].join(' ')}
                        style={{ backgroundColor: s.avatarColor }}
                      >
                        {s.displayName.charAt(0)}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-extrabold text-[var(--admin-text)] truncate">{s.displayName}</span>
                        <span className="block text-[11px] text-[var(--admin-muted)] truncate">{s.email}</span>
                      </span>
                      {active && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="w-6 h-6 rounded-full bg-[#FF9800] text-white flex items-center justify-center shadow-sm shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </motion.span>
                      )}
                    </button>
                  </motion.li>
                );
              })}
            </ul>
            <div className="px-4 py-2.5 border-t border-[var(--admin-border)] bg-[var(--admin-hover)]/40">
              <p className="text-[10px] text-[var(--admin-muted)] font-medium leading-snug">
                Les produits et commandes sont scopés au vendeur actif. Le dashboard et les clients restent partagés.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
