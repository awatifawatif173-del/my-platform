import { useState, useEffect } from 'react';
import { ShieldCheck, Truck, HeartHandshake } from 'lucide-react';

const messages = [
  { icon: ShieldCheck, text: "Paiement 100% à la livraison — Zéro Risque" },
  { icon: Truck, text: "Livraison rapide — Tu paies seulement quand tu reçois" },
  { icon: HeartHandshake, text: "Garantie 30 jours — Remboursement complet si pas satisfait" }
];

export function AnnouncementBar() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(c => (c + 1) % messages.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-primary text-white overflow-hidden relative">
      <div className="max-w-container mx-auto px-4 py-3">
        <div className="flex justify-center items-center h-5 sm:h-6 relative">
          {messages.map((msg, i) => {
            const Icon = msg.icon;
            const isActive = i === current;
            return (
              <div
                key={i}
                className={`absolute w-full flex items-center justify-center gap-2 text-[11px] sm:text-xs font-bold transition-all duration-500 ease-in-out text-center px-2 ${
                  isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
                }`}
                aria-hidden={!isActive}
              >
                <Icon className="w-4 h-4 sm:w-4 sm:h-4 shrink-0" />
                <span className="whitespace-nowrap sm:whitespace-normal">{msg.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
