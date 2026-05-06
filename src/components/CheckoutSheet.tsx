import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Truck, ShieldCheck, Loader2, Lock } from 'lucide-react';
import { formatFcfa } from '../lib/format';
import { ThankYouOverlay } from './ThankYouOverlay';

export interface CheckoutLineItem {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  image?: string;
}

interface CheckoutSheetProps {
  open: boolean;
  onClose: () => void;
  items: CheckoutLineItem[];
  /** Currency suffix, defaults to FCFA */
  currency?: string;
}

interface FormState {
  fullName: string;
  phone: string;
  address: string;
  city: string;
}

const initialForm: FormState = {
  fullName: '',
  phone: '',
  address: '',
  city: '',
};

export function CheckoutSheet({ open, onClose, items, currency = 'FCFA' }: CheckoutSheetProps) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ orderRef: string; total: number } | null>(null);
  const [touched, setTouched] = useState<Record<keyof FormState, boolean>>({
    fullName: false, phone: false, address: false, city: false,
  });

  const titleId = useId();
  const firstFieldRef = useRef<HTMLInputElement>(null);

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const total = subtotal; // free shipping baked in

  /* ─── Body scroll lock + ESC + autofocus ─────────── */
  useEffect(() => {
    if (!open) return;
    const orig = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => firstFieldRef.current?.focus(), 250);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !success) onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = orig;
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, success]);

  /* ─── Reset state once the entire flow closes ─── */
  useEffect(() => {
    if (!open) {
      // small delay so close animation finishes before state wipe
      const t = setTimeout(() => {
        setForm(initialForm);
        setSuccess(null);
        setSubmitting(false);
        setTouched({ fullName: false, phone: false, address: false, city: false });
      }, 350);
      return () => clearTimeout(t);
    }
  }, [open]);

  const errors = validate(form);
  const isValid = Object.keys(errors).length === 0;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ fullName: true, phone: true, address: true, city: true });
    if (!isValid) return;

    setSubmitting(true);
    // Simulated submission. Wire to your real /api/orders POST when ready.
    await new Promise((r) => setTimeout(r, 1100));
    const orderRef = generateOrderRef();
    setSubmitting(false);
    setSuccess({ orderRef, total });
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="checkout-root"
          className="fixed inset-0 z-[200] flex items-end md:items-center md:justify-center"
          initial="closed"
          animate="open"
          exit="closed"
          aria-hidden={!open}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
            transition={{ duration: 0.2 }}
            onClick={() => !success && onClose()}
            aria-hidden="true"
          />

          {/* Sheet / Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={[
              'relative w-full md:max-w-lg bg-[#FDF8F2] shadow-2xl',
              'rounded-t-[28px] md:rounded-[24px]',
              'max-h-[92vh] md:max-h-[90vh] flex flex-col overflow-hidden',
              'pb-[max(env(safe-area-inset-bottom),0px)]',
            ].join(' ')}
            variants={{
              closed: { y: '100%', opacity: 0.6 },
              open: { y: 0, opacity: 1 },
            }}
            transition={{ type: 'spring', damping: 32, stiffness: 320, mass: 0.9 }}
          >
            {/* Drag handle (mobile) */}
            <div className="md:hidden pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-black/15" aria-hidden="true" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-3 md:pt-5 md:pb-4 border-b border-black/5">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF9800]">Finaliser</p>
                <h2 id={titleId} className="font-extrabold text-[#2C1A0E] text-lg md:text-xl leading-tight mt-0.5">
                  Votre commande
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Fermer"
                className="shrink-0 p-2 rounded-full text-[#3E2723] hover:bg-black/5 active:scale-95 transition"
                disabled={submitting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Free shipping badge — animated entry */}
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, duration: 0.35 }}
                className="relative overflow-hidden rounded-2xl border border-[#FF9800]/30 bg-gradient-to-br from-[#FFF7ED] to-[#FFE7C9] p-3.5 flex items-center gap-3"
              >
                <span
                  aria-hidden="true"
                  className="absolute -inset-x-12 -inset-y-8 bg-[radial-gradient(circle,rgba(255,152,0,0.15),transparent_60%)] cauri-shimmer pointer-events-none"
                />
                <span className="relative flex-shrink-0 w-10 h-10 rounded-xl bg-[#FF9800] text-white flex items-center justify-center shadow-md shadow-[#FF9800]/40">
                  <Truck className="w-5 h-5" />
                </span>
                <div className="relative min-w-0">
                  <p className="text-[#2C1A0E] font-extrabold text-sm leading-tight">Livraison Gratuite</p>
                  <p className="text-[#7A5C40] text-[11px] font-medium leading-snug mt-0.5">
                    Offerte sur cette commande · Paiement à la livraison
                  </p>
                </div>
              </motion.div>

              {/* Order summary */}
              <div className="rounded-2xl border border-black/5 bg-white">
                <ul className="divide-y divide-black/5">
                  {items.map((it) => (
                    <li key={it.id} className="flex items-center gap-3 p-3">
                      <div className="w-12 h-12 rounded-xl bg-[#F5E6D3] overflow-hidden flex items-center justify-center shrink-0">
                        {it.image ? (
                          <img src={it.image} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[#5C3317] text-base">🛍</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-[#2C1A0E] line-clamp-1">{it.name}</p>
                        <p className="text-[11px] text-[#7A5C40] font-medium">Qté · {it.quantity}</p>
                      </div>
                      <p className="text-sm font-extrabold text-[#2C1A0E] whitespace-nowrap">
                        {formatFcfa(it.unitPrice * it.quantity)} <span className="text-[10px] text-[#7A5C40] font-bold">{currency}</span>
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between px-3 py-3 border-t border-black/5 bg-[#FDF8F2]/60">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7A5C40]">Total à payer</span>
                  <motion.span
                    key={total}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-lg font-extrabold text-[#2C1A0E]"
                  >
                    {formatFcfa(total)} <span className="text-[11px] text-[#7A5C40]">{currency}</span>
                  </motion.span>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                <Field
                  label="Nom complet"
                  ref={firstFieldRef}
                  value={form.fullName}
                  onChange={(v) => update('fullName', v)}
                  error={touched.fullName ? errors.fullName : undefined}
                  onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
                  autoComplete="name"
                  placeholder="Aïcha Diallo"
                />
                <Field
                  label="Téléphone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(v) => update('phone', v)}
                  error={touched.phone ? errors.phone : undefined}
                  onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                  autoComplete="tel"
                  placeholder="+221 77 000 00 00"
                />
                <Field
                  label="Adresse de livraison"
                  value={form.address}
                  onChange={(v) => update('address', v)}
                  error={touched.address ? errors.address : undefined}
                  onBlur={() => setTouched((t) => ({ ...t, address: true }))}
                  autoComplete="street-address"
                  placeholder="123 Rue de la Liberté"
                />
                <Field
                  label="Ville"
                  value={form.city}
                  onChange={(v) => update('city', v)}
                  error={touched.city ? errors.city : undefined}
                  onBlur={() => setTouched((t) => ({ ...t, city: true }))}
                  autoComplete="address-level2"
                  placeholder="Dakar"
                />

                {/* Trust strip */}
                <div className="flex items-center justify-center gap-4 text-[11px] text-[#7A5C40] font-bold pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
                    Données sécurisées
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-green-600" />
                    Aucun paiement en ligne
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isValid}
                  className={[
                    'w-full mt-1 inline-flex items-center justify-center gap-2',
                    'bg-[#FF9800] text-white font-extrabold py-3.5 rounded-2xl text-base',
                    'shadow-lg shadow-[#FF9800]/30',
                    'transition-all duration-200',
                    'hover:bg-[#E68A00] active:scale-[0.99]',
                    'disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100',
                  ].join(' ')}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Confirmation…
                    </>
                  ) : (
                    <>
                      Confirmer la commande · {formatFcfa(total)} {currency}
                    </>
                  )}
                </button>
                <p className="text-center text-[11px] text-[#7A5C40] font-bold uppercase tracking-wider pb-1">
                  Vous payerez uniquement à la réception
                </p>
              </form>
            </div>
          </motion.div>

          {/* Thank-you overlay (renders above the sheet on success) */}
          <AnimatePresence>
            {success && (
              <ThankYouOverlay
                orderRef={success.orderRef}
                total={success.total}
                currency={currency}
                customerName={form.fullName}
                onClose={onClose}
              />
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ──────────────────────────────────────────────────
   Field primitive
   ────────────────────────────────────────────────── */

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
  placeholder?: string;
}

const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, value, onChange, onBlur, error, type = 'text', inputMode, autoComplete, placeholder },
  ref,
) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[11px] font-extrabold text-[#7A5C40] uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={!!error}
        className={[
          'w-full bg-white border rounded-xl px-3.5 py-3 text-[15px] text-[#2C1A0E] font-medium',
          'placeholder:text-[#7A5C40]/50 outline-none transition-all',
          'focus:ring-4 focus:ring-[#FF9800]/15',
          error
            ? 'border-red-400 focus:border-red-500'
            : 'border-black/10 focus:border-[#FF9800]',
        ].join(' ')}
      />
      {error && (
        <p role="alert" className="mt-1 text-[11px] text-red-600 font-bold">
          {error}
        </p>
      )}
    </div>
  );
});

/* ──────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────── */

function validate(f: FormState): Partial<Record<keyof FormState, string>> {
  const e: Partial<Record<keyof FormState, string>> = {};
  if (f.fullName.trim().length < 2) e.fullName = 'Indiquez votre nom complet.';
  const phoneDigits = f.phone.replace(/\D+/g, '');
  if (phoneDigits.length < 8) e.phone = 'Numéro de téléphone invalide.';
  if (f.address.trim().length < 5) e.address = 'Adresse trop courte.';
  if (f.city.trim().length < 2) e.city = 'Indiquez votre ville.';
  return e;
}

function generateOrderRef() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `CAURI-${stamp}${rand}`;
}
