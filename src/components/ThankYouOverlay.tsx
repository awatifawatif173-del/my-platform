import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
    desc: "Notre équipe vous appellera sous 24h pour valider l'adresse de livraison.",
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

function playVictorySound() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    // Rising arpeggio: C5 E5 G5 C6
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      const t = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.25, t + 0.04);
      gain.gain.linearRampToValueAtTime(0, t + 0.32);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  } catch {
    // AudioContext not available — silent fallback
  }
}

export function ThankYouOverlay({ orderRef, total, currency = 'FCFA', customerName, onClose }: ThankYouOverlayProps) {
  const navigate = useNavigate();

  const confetti = useMemo(
    () =>
      Array.from({ length: 90 }).map((_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.6;
        const duration = 2.6 + Math.random() * 2.2;
        const drift = (Math.random() - 0.5) * 30;
        const size = 6 + Math.random() * 7;
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const rotate = Math.floor(Math.random() * 720);
        const isCircle = i % 4 === 0;
        return { id: i, left, delay, duration, drift, size, color, rotate, isCircle };
      }),
    [],
  );

  // Greet with the customer's full name — but cap very long names to the first
  // two words so the card title never wraps awkwardly.
  const greetName = (customerName || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join(' ');

  /* Play sound + trigger confetti on mount */
  useEffect(() => {
    const t = setTimeout(playVictorySound, 150);
    return () => clearTimeout(t);
  }, []);

  function handleContinue() {
    onClose();
    navigate('/collections');
  }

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
              ['--drift' as string]: `${p.drift}vw`,
              ['--rot' as string]: `${p.rotate}deg`,
            }}
          />
        ))}
      </div>

      {/* Hands celebration animation */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-between" aria-hidden="true">
        <motion.div
          className="text-[72px] sm:text-[96px] leading-none select-none"
          initial={{ x: '-120%', rotate: -25, opacity: 0 }}
          animate={{
            x: ['-120%', '-10%', '-15%', '-120%'],
            rotate: [-25, 15, 10, -25],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ duration: 2.4, times: [0, 0.3, 0.6, 1], ease: 'easeInOut', delay: 0.1 }}
        >
          🤲
        </motion.div>
        <motion.div
          className="text-[72px] sm:text-[96px] leading-none select-none scale-x-[-1]"
          initial={{ x: '120%', rotate: 25, opacity: 0 }}
          animate={{
            x: ['120%', '10%', '15%', '120%'],
            rotate: [25, -15, -10, 25],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ duration: 2.4, times: [0, 0.3, 0.6, 1], ease: 'easeInOut', delay: 0.1 }}
        >
          🤲
        </motion.div>
      </div>

      {/* Soft warm vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(255,152,0,0.18),transparent_60%)]"
      />

      {/* Card */}
      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ delay: 0.12, type: 'spring', damping: 22, stiffness: 280 }}
        className="relative w-full max-w-xs bg-white rounded-3xl shadow-2xl border border-black/5 overflow-hidden"
      >
        {/* Top accent strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FF9800] via-[#F97316] to-[#E07B25]" />

        <div className="px-4 pt-4 pb-3 text-center">
          {/* Animated check */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.25, type: 'spring', damping: 14, stiffness: 200 }}
            className="relative mx-auto mb-3 w-16 h-16 rounded-full bg-gradient-to-br from-[#FF9800] to-[#F97316] flex items-center justify-center shadow-xl shadow-[#FF9800]/30"
          >
            <span className="absolute inset-0 rounded-full bg-[#FF9800]/40 animate-ping" />
            <CheckCircle2 className="relative w-9 h-9 text-white" strokeWidth={2.5} />
            <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-yellow-300 animate-pulse" />
          </motion.div>

          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#FF9800] mb-0.5">Commande validée</p>
          <h2 id="thank-you-title" className="font-extrabold text-xl text-[#2C1A0E] leading-tight">
            Merci{greetName ? `, ${greetName}` : ''} !
          </h2>
          <p className="text-[#7A5C40] text-xs font-medium mt-1 leading-relaxed">
            Votre commande est entre de bonnes mains. Nous vous appelons sous 24h.
          </p>

          {/* Order summary chip */}
          <div className="mt-3 inline-flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl bg-[#FDF8F2] border border-black/5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A5C40]">Référence</span>
            <span className="font-extrabold text-sm text-[#2C1A0E] tracking-wider">{orderRef}</span>
            <span className="text-[11px] text-[#7A5C40] font-bold mt-0.5">
              Total à payer : <span className="text-[#2C1A0E]">{formatFcfa(total)} {currency}</span>
            </span>
          </div>
        </div>

        {/* 3 next steps */}
        <div className="px-4 pb-4">
          <ol className="space-y-2">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <motion.li
                  key={s.title}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.1, duration: 0.35 }}
                  className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-[#FDF8F2] border border-black/5"
                >
                  <div className="relative shrink-0">
                    <span
                      className="flex items-center justify-center w-9 h-9 rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: s.accent }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white border border-black/10 flex items-center justify-center text-[10px] font-extrabold text-[#2C1A0E]">
                      {i + 1}
                    </span>
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <p className="font-extrabold text-[13px] text-[#2C1A0E] leading-tight">{s.title}</p>
                    <p className="text-[11px] text-[#7A5C40] font-medium leading-snug mt-0.5">{s.desc}</p>
                  </div>
                </motion.li>
              );
            })}
          </ol>

          <button
            onClick={handleContinue}
            className="mt-3 w-full bg-[#2C1A0E] text-white font-extrabold py-3.5 rounded-2xl text-base hover:bg-[#3E2723] active:scale-[0.99] transition-all shadow-md"
          >
            Continuer mes achats
          </button>

          <p className="mt-2 text-center text-[11px] text-[#7A5C40] font-bold uppercase tracking-wider">
            Une question ? Écrivez-nous sur WhatsApp
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
