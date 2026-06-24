import { forwardRef, type FormEvent, type HTMLAttributes, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Truck, ShieldCheck, Loader2, Lock } from 'lucide-react';
import { priceParts } from '../lib/currency';
import { ThankYouOverlay } from './ThankYouOverlay';
import { insertOrder, insertLead } from '../admin/data/db';
import { syncOrderToSheet } from '../lib/sheetSync';
import { fireEvent } from '../lib/pixels';
import { recordConversion } from '../lib/views';

export interface CheckoutLineItem {
  id: string;
  /** Raw product id — used to attribute the conversion to its product page. */
  productId?: string;
  /** Product SKU = carrier/COD PRODUCT ID — used only for the Google Sheet sync. */
  sku?: string;
  /** ISO country code set on the product → order COUNTRY CODE. */
  country?: string;
  /** Seller account set on the product → forwarded in the Google Sheet sync. */
  seller?: string;
  /** Carrier slug that fulfils this product → drives the direct COD sync. */
  carrier?: string;
  /** Admin workspace owner — written on the order so it lands in the right
   *  seller's dashboard. */
  owner?: string;
  name: string;
  unitPrice: number;
  quantity: number;
  /**
   * Number of physical units bundled in a single offer/pack. When the user picks
   * an upsell like "2 Unités — 50,000 FCFA", `quantity` stays at 1 (one pack)
   * for total math, while `packQuantity = 2` is multiplied with quantity to
   * produce the actual shipping qty written to the order.
   */
  packQuantity?: number;
  image?: string;
  color?: string;
  size?: string;
  offer?: string;
}

interface CheckoutSheetProps {
  open: boolean;
  onClose: () => void;
  items: CheckoutLineItem[];
  /** Display symbol ("FCFA", "FG", "MAD"…). */
  currency?: string;
  /** ISO 4217 code used for decimals + pixel/event reporting (e.g. "XOF"). */
  currencyCode?: string;
}

interface FormState {
  fullName: string;
  phone: string;
  addressCity: string;
}

const initialForm: FormState = {
  fullName: '',
  phone: '',
  addressCity: '',
};

export function CheckoutSheet({ open, onClose, items, currency = 'FCFA', currencyCode = 'XOF' }: CheckoutSheetProps) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ orderRef: string; total: number } | null>(null);
  const [touched, setTouched] = useState<Record<keyof FormState, boolean>>({
    fullName: false, phone: false, addressCity: false,
  });

  const titleId = useId();
  const firstFieldRef = useRef<HTMLInputElement>(null);
  // Synchronous re-entry guard: `submitting` state has a render gap during which
  // a fast double-tap could place the order — and fire Purchase — twice.
  const submitLockRef = useRef(false);

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const total = subtotal;
  // Number only (no symbol) — `currency` (the symbol) is rendered separately, so
  // the formatter must not append it too (that doubled it to "FC FC" / "$ $").
  const fmtAmount = (n: number) => priceParts(n, currencyCode).value;

  const errors = validate(form);
  const isValid = Object.keys(errors).length === 0;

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
      const t = setTimeout(() => {
        setForm(initialForm);
        setSuccess(null);
        setSubmitting(false);
        submitLockRef.current = false;
        setTouched({ fullName: false, phone: false, addressCity: false });
      }, 350);
      return () => clearTimeout(t);
    }
  }, [open]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({ fullName: true, phone: true, addressCity: true });
    if (!isValid) return;
    if (submitLockRef.current) return; // already placing this order
    submitLockRef.current = true;

    setSubmitting(true);
    const orderRef = generateOrderRef();
    const city = form.addressCity.split(',').pop()?.trim() ?? form.addressCity;
    const fullAddress = form.addressCity.trim();
    // Persist order + lead to Supabase (fire-and-forget; UX not blocked)
    // Resolve the workspace owner from the first item (all items in one cart
    // belong to the same seller in this UX). Defaults to ismail so legacy
    // products without an explicit owner don't end up orphaned.
    const orderOwner = items.find((it) => it.owner)?.owner ?? 'ismail';
    void insertOrder({
      id: orderRef,
      date: new Date().toISOString(),
      status: 'pending',
      paymentStatus: 'unpaid',
      customerName: form.fullName,
      customerPhone: form.phone,
      customerEmail: '',
      market: city,
      total,
      owner: orderOwner,
      items: items.map((it) => {
        const units = it.quantity * (it.packQuantity ?? 1);
        // Per-single-unit price so UNIT PRICE × QUANTITY == the line total even
        // for pack offers (e.g. "2 pcs — 50,000" → 25,000 × 2 = 50,000).
        const perUnit = Math.round(it.unitPrice / (it.packQuantity ?? 1));
        return {
          name: it.name,
          image: it.image ?? '',
          qty: units,
          ...(it.color ? { color: it.color } : {}),
          ...(it.size ? { size: it.size } : {}),
          ...(it.offer ? { offer: it.offer } : {}),
          // Full order data carried on every line so exports are complete and
          // the Orders page can filter by service. The address mirrors the
          // order's delivery address (rides through the search RPC via items).
          ...(it.carrier ? { carrier: it.carrier } : {}),
          ...(it.sku ? { sku: it.sku } : {}),
          ...(it.productId ? { productId: it.productId } : {}),
          unitPrice: perUnit,
          ...(it.seller ? { seller: it.seller } : {}),
          ...(fullAddress ? { address: fullAddress } : {}),
        };
      }),
    });
    void insertLead({ name: form.fullName, phone: form.phone, city, source: 'checkout' });
    // Forward the order through the Google Apps Script relay (writes to the Sheet
    // AND forwards to the right carrier from Google's IP — the method that the
    // carriers accept). Single forwarder, so no double-send. Decoupled, never
    // blocks checkout, no-op until VITE_SHEET_WEBHOOK_URL is set.
    syncOrderToSheet({ orderRef, fullName: form.fullName, phone: form.phone, addressCity: form.addressCity, items, currency: currencyCode });
    // Attribute this purchase to its product page(s) for the conversion rate.
    recordConversion(items.map((it) => it.productId));
    // Fire pixel events (Lead on submit, Purchase on confirm)
    // Pixel events report `currency` as the ISO code (Meta/TikTok expect that),
    // not the display symbol — keeps Ads Manager value/CPL accurate per market.
    const contents = items.map((i) => ({ id: i.productId ?? i.id, quantity: i.quantity * (i.packQuantity ?? 1) }));
    const contentIds = items.map((i) => i.productId ?? i.id);
    // eventId = the order reference, so each order is counted exactly once on
    // Meta/TikTok even if this handler somehow runs twice. Lead and Purchase get
    // distinct ids (same order, two funnel events).
    fireEvent('Lead', { value: total, currency: currencyCode, content_ids: contentIds, content_type: 'product' }, { eventId: `${orderRef}-lead` });
    fireEvent('Purchase', {
      value: total,
      currency: currencyCode,
      content_ids: contentIds,
      content_type: 'product',
      contents,
      num_items: items.reduce((n, i) => n + i.quantity * (i.packQuantity ?? 1), 0),
    }, { eventId: orderRef });
    await new Promise((r) => setTimeout(r, 700));
    setSubmitting(false);
    setSuccess({ orderRef, total });
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="checkout-root"
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          initial="closed"
          animate="open"
          exit="closed"
          aria-hidden={!open}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            variants={{ closed: { opacity: 0 }, open: { opacity: 1 } }}
            transition={{ duration: 0.2 }}
            onClick={() => !success && onClose()}
            aria-hidden="true"
          />

          {/* Modal — centered, phone-screen shaped */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={[
              'relative w-full max-w-sm bg-[#FDF8F2] shadow-2xl',
              'rounded-[28px]',
              'max-h-[88vh] flex flex-col overflow-hidden',
              'pb-[max(env(safe-area-inset-bottom),0px)]',
            ].join(' ')}
            variants={{
              closed: { scale: 0.88, opacity: 0, y: 20 },
              open: { scale: 1, opacity: 1, y: 0 },
            }}
            transition={{ type: 'spring', damping: 28, stiffness: 340, mass: 0.85 }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 border-b border-black/5">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF9800]">Finaliser</p>
                <h2 id={titleId} className="font-extrabold text-[#2C1A0E] text-lg leading-tight mt-0.5">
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
              {/* Free shipping badge */}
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
                        <p className="text-[11px] text-[#7A5C40] font-medium">Qté · {it.quantity * (it.packQuantity ?? 1)}</p>
                      </div>
                      <p className="text-sm font-extrabold text-[#2C1A0E] whitespace-nowrap">
                        {fmtAmount(it.unitPrice * it.quantity)} <span className="text-[10px] text-[#7A5C40] font-bold">{currency}</span>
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
                    {fmtAmount(total)} <span className="text-[11px] text-[#7A5C40]">{currency}</span>
                  </motion.span>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
                <Field
                  label="Nom complet"
                  ref={firstFieldRef}
                  value={form.fullName}
                  onChange={(v) => update('fullName', v)}
                  error={touched.fullName ? errors.fullName : undefined}
                  onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
                  autoComplete="off"
                  placeholder="Votre nom complet"
                />
                <Field
                  label="Téléphone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(v) => update('phone', v)}
                  error={touched.phone ? errors.phone : undefined}
                  onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                  autoComplete="off"
                  placeholder="Votre numéro de téléphone"
                />
                <Field
                  label="Adresse & Ville"
                  value={form.addressCity}
                  onChange={(v) => update('addressCity', v)}
                  error={touched.addressCity ? errors.addressCity : undefined}
                  onBlur={() => setTouched((t) => ({ ...t, addressCity: true }))}
                  autoComplete="off"
                  placeholder="Votre adresse et ville"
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
                  disabled={submitting}
                  className={[
                    'w-full mt-1 inline-flex flex-col items-center justify-center gap-0.5 leading-tight',
                    'text-white font-extrabold py-2.5 rounded-2xl',
                    'transition-all duration-300 cauri-confirm-pulse',
                    'active:scale-[0.99]',
                    'disabled:cursor-not-allowed disabled:active:scale-100',
                    isValid
                      ? 'bg-[#FF9800] shadow-lg shadow-[#FF9800]/30 hover:bg-[#E68A00]'
                      : 'bg-[#2C1A0E] shadow-md opacity-90 hover:opacity-100',
                  ].join(' ')}
                >
                  {submitting ? (
                    <span className="inline-flex items-center gap-2 text-base py-1">
                      <Loader2 className="w-5 h-5 animate-spin" /> Confirmation…
                    </span>
                  ) : (
                    <>
                      <span className="text-[15px]">Confirmer la commande</span>
                      <span className="text-lg tabular-nums">{fmtAmount(total)} {currency}</span>
                    </>
                  )}
                </button>
                <style>{`
                  @keyframes cauriConfirmPulse {
                    0%, 100% { box-shadow: 0 6px 18px rgba(255,152,0,0.30); }
                    50%      { box-shadow: 0 8px 26px rgba(255,152,0,0.55); }
                  }
                  .cauri-confirm-pulse { animation: cauriConfirmPulse 2s ease-in-out infinite; }
                  @media (prefers-reduced-motion: reduce) { .cauri-confirm-pulse { animation: none; } }
                `}</style>
                <p className="text-center text-[11px] text-[#7A5C40] font-bold uppercase tracking-wider pb-1">
                  Vous payerez uniquement à la réception
                </p>
              </form>
            </div>
          </motion.div>

          {/* Thank-you overlay */}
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
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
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
      <label htmlFor={id} className="block text-[10px] font-extrabold text-[#7A5C40] uppercase tracking-wider mb-1">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        // No `name` + a randomised non-semantic id + autoComplete off so the
        // browser/Google never pops saved-info suggestions over the field.
        name={`f_${id}`}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete || 'off'}
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-lpignore="true"
        data-form-type="other"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={!!error}
        // Compact field sizing so the form stays tidy and controllable on
        // phones (the browser's autofill suggestions no longer overflow).
        className={[
          'w-full bg-white border rounded-lg px-3 py-2 text-[13.5px] text-[#2C1A0E] font-medium',
          'placeholder:text-[#7A5C40]/50 outline-none transition-all',
          'focus:ring-2 focus:ring-[#FF9800]/20',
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
  if (f.addressCity.trim().length < 5) e.addressCity = 'Indiquez votre adresse et ville.';
  return e;
}

function generateOrderRef() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `CAURI-${stamp}${rand}`;
}
