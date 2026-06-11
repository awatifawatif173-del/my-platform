/**
 * Smart-duplicate modal.
 *
 * Asks "Duplicate to which seller?" with 3 branded option cards. Confirming
 * clones the product (keeping the full layout intact) and reassigns its
 * `owner` to the chosen seller, so it appears natively in that seller's
 * product list. The current seller is pre-selected; clicking another seller
 * smoothly highlights it with a brand ring + check.
 */
import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, X, Copy, Loader2 } from 'lucide-react';
import { SELLER_ACCOUNTS } from '../contexts/AuthContext';

export interface DuplicateToSellerModalProps {
  productName: string;
  /** Username of the currently-logged-in workspace (pre-selected). */
  defaultOwner: string;
  /** True while the duplicate is being created — disables the action button. */
  busy?: boolean;
  onClose: () => void;
  onConfirm: (ownerUsername: string) => void | Promise<void>;
}

export function DuplicateToSellerModal({
  productName, defaultOwner, busy, onClose, onConfirm,
}: DuplicateToSellerModalProps) {
  const [selected, setSelected] = useState<string>(() => defaultOwner.toLowerCase());

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,10,5,0.7)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
    >
      <motion.div
        className="relative w-full max-w-md rounded-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden"
        style={{ boxShadow: '0 30px 80px -20px rgba(0,0,0,0.6)' }}
        initial={{ opacity: 0, scale: 0.94, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 24 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      >
        {/* Header — branded gradient */}
        <div className="relative px-5 py-4 border-b border-[var(--admin-border)] overflow-hidden">
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#FF9800]/12 via-transparent to-violet-500/10 pointer-events-none" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#FF9800] to-[#E07B25] flex items-center justify-center shadow-lg shadow-[#FF9800]/30 shrink-0">
                <Copy className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-[var(--admin-text)] leading-tight">Dupliquer le produit</h3>
                <p className="text-xs text-[var(--admin-muted)] truncate">{productName}</p>
              </div>
            </div>
            <button onClick={() => !busy && onClose()} className="p-1.5 rounded-xl text-[var(--admin-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-hover)] transition disabled:opacity-50" disabled={busy}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Seller cards */}
        <div className="px-5 py-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[var(--admin-muted)] mb-3">
            Vers quel vendeur ?
          </p>
          <div className="grid grid-cols-3 gap-2">
            {SELLER_ACCOUNTS.map((s, i) => {
              const active = s.username === selected;
              return (
                <motion.button
                  key={s.username}
                  type="button"
                  onClick={() => setSelected(s.username)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={[
                    'relative rounded-2xl border-2 p-3 transition-all',
                    active
                      ? 'border-[#FF9800] bg-[#FF9800]/8 shadow-md shadow-[#FF9800]/20'
                      : 'border-[var(--admin-border)] hover:border-[#FF9800]/40 hover:bg-[var(--admin-hover)]',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'block mx-auto w-12 h-12 rounded-xl flex items-center justify-center text-white text-base font-extrabold uppercase mb-2 transition-all',
                      active ? 'scale-110' : '',
                    ].join(' ')}
                    style={{ backgroundColor: s.avatarColor }}
                  >
                    {s.displayName.charAt(0)}
                  </span>
                  <span className="block text-xs font-extrabold text-[var(--admin-text)] text-center">{s.displayName}</span>
                  {active && (
                    <motion.span
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#FF9800] text-white flex items-center justify-center shadow-md"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>
          <p className="text-[11px] text-[var(--admin-muted)] mt-3 leading-relaxed">
            Le produit complet (images, description, variantes…) sera cloné en <span className="font-bold text-[var(--admin-text)]">brouillon</span> dans l'espace du vendeur sélectionné.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[var(--admin-border)] flex items-center gap-3">
          <button
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2.5 rounded-xl text-sm font-bold text-[var(--admin-text)] bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:bg-[var(--admin-hover)] disabled:opacity-60 transition"
          >
            Annuler
          </button>
          <button
            onClick={() => void onConfirm(selected)}
            disabled={busy}
            className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold text-white bg-gradient-to-br from-[#FF9800] to-[#E07B25] shadow-md shadow-[#FF9800]/30 hover:from-[#E68A00] disabled:opacity-60 active:scale-95 transition"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
            {busy ? 'Duplication…' : 'Dupliquer'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
