import { useMemo } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, PhoneCall, Truck, PackageCheck, Sparkles } from 'lucide-react';
import { formatFcfa } from '../lib/format';

interface ThankYouOverlayProps {
  orderRef: string;
  total: number;
  currency?: string;
  customerName?: string;
  onClose: () => void;
}

const STEPS = [
  {
    icon: PackageCheck,
    title: 'Commande reçue',
    desc: 'Votre commande a bien été enregistrée. Vous allez recevoir un SMS de confirmation.',
    accent: '#16A34A',
  },
  {
    icon: PhoneCall,
    title: 'Appel de confirmation',
    desc: 'Notre équipe vous appellera sous 24h pour valider l’adresse de livraison.',
    accent: '#FF9800',
  },
  {
    icon: Truck,
    title: 'Livraison à votre porte',
    desc: 'Le livreur vous remet le colis. Vous payez en main propre. Zéro risque.',
    accent: '#5C3317',
  },
];

const CONFETTI_COLORS = ['#FF9800', '#F97316', '#E07B25', '#5C3317', '#FFD54F', '#FFFFFF', '#FCB852'];

export function ThankYouOverlay({ orderRef, total, currency = 'FCFA', customerName, onClose }: ThankYouOverlayProps) {
  // Build confetti once, then forget — pure CSS animation does the rest.
  const confetti = useMemo(
    () =>
      Array.from({ length: 90 }).map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.6;
        const duration = 2.6 + Math.random() * 2.2;
        const drift = (Math.random() - 0.5) * 30; // horizontal drift in vw
        const size = 6 + Math.random() * 7;
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const rotate = Math.floor(Math.random() * 720);
        const isCircle = i % 4 === 0;
        return { id: i, left, delay, duration, drift, size, color, rotate, isCircle };
      }),
    [],
  );

  const firstName = (customerName || '').trim().split(/\s+/)[0];

  return (
    <motion.div
      key="thank-you"
      className="fixed inset-0 z-[210] flex items-center justify-center p-4 bg-[#FDF8F2]/98 backdrop-blur-md overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="thank-you-title"
    >
      {/* Confetti layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {confetti.map((p) => (
          <span
            key={p.id}
            className="absolute top-[-10vh] cauri-confetti"
            style={{
              left: `${p.left}vw`,
              width: `${p.size}px`,
              height: `${p.size * (p.isCircle ? 1 : 1.6)}px`,
              borderRadius: p.isCircle ? '50%' : '2px',
              backgroundColor: p.color,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              // CSS variables consumed by the @keyframes (see index.css)
              ['--drift' as string]: `${p.drift}vw`,
              ['--rot' as string]: `${p.rotate}deg`,
            }}
          />
        ))}
      </div>

      {/* Soft warm vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(255,152,0,0.18),transparent_60%)]"
      />

      {/* Card */}
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ delay: 0.1, type: 'spring', damping: 22, stiffness: 280 }}
        className="relative w-full max-w-md md:max-w-lg bg-white rounded-3xl shadow-2xl border border-black/5 overflow-hidden"
      >
        {/* Top accent strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FF9800] via-[#F97316] to-[#E07B25]" />

        <div className="px-6 pt-7 pb-5 text-center">
          {/* Animated check */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', damping: 14, stiffness: 200 }}
            className="relative mx-auto mb-4 w-20 h-20 rounded-full bg-gradient-to-br from-[#FF9800] to-[#F97316] flex items-center justify-center shadow-xl shadow-[#FF9800]/30"
          >
            <span className="absolute inset-0 rounded-full bg-[#FF9800]/40 animate-ping" />
            <CheckCircle2 className="relative w-11 h-11 text-white" strokeWidth={2.5} />
            <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-yellow-300 animate-pulse" />
          </motion.div>

          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#FF9800] mb-1">Commande validée</p>
          <h2 id="thank-you-title" className="font-extrabold text-2xl md:text-3xl text-[#2C1A0E] leading-tight">
            Merci{firstName ? `, ${firstName}` : ''} !
          </h2>
          <p className="text-[#7A5C40] text-sm font-medium mt-1.5 leading-relaxed">
            Votre commande est entre de bonnes mains. Nous vous appelons sous 24h.
          </p>

          {/* Order summary chip */}
          <div className="mt-4 inline-flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl bg-[#FDF8F2] border border-black/5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A5C40]">Référence</span>
            <span className="font-extrabold text-sm text-[#2C1A0E] tracking-wider">{orderRef}</span>
            <span className="text-[11px] text-[#7A5C40] font-bold mt-0.5">
              Total à payer : <span className="text-[#2C1A0E]">{formatFcfa(total)} {currency}</span>
            </span>
          </div>
        </div>

        {/* 3 next steps */}
        <div className="px-5 pb-5">
          <ol className="space-y-2.5">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.li
                  key={s.title}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.45 + i * 0.12, duration: 0.4 }}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-[#FDF8F2] border border-black/5"
                >
                  <div className="relative shrink-0">
                    <span
                      className="flex items-center justify-center w-10 h-10 rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: s.accent }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span
                      className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white border border-black/10 flex items-center justify-center text-[10px] font-extrabold text-[#2C1A0E]"
                    >
                      {i + 1}
                    </span>
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <p className="font-extrabold text-sm text-[#2C1A0E] leading-tight">{s.title}</p>
                    <p className="text-[12px] text-[#7A5C40] font-medium leading-snug mt-0.5">{s.desc}</p>
                  </div>
                </motion.li>
              );
            })}
          </ol>

          <button
            onClick={onClose}
            className="mt-4 w-full bg-[#2C1A0E] text-white font-extrabold py-3.5 rounded-2xl text-base hover:bg-[#3E2723] active:scale-[0.99] transition-all shadow-md"
          >
            Continuer mes achats
          </button>

          <p className="mt-3 text-center text-[11px] text-[#7A5C40] font-bold uppercase tracking-wider">
            Une question ? Écrivez-nous sur WhatsApp
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
