import { CircleCheckBig, Truck, HeartHandshake, ShieldCheck } from 'lucide-react';

export function TrustStrip() {
  const trustItems = [
    { icon: CircleCheckBig, title: "Paiement à la livraison", desc: "Zéro avance" },
    { icon: Truck, title: "Livraison en 24h", desc: "Dans toute la ville" },
    { icon: HeartHandshake, title: "Garantie 30 jours", desc: "Satisfait ou remboursé" },
    { icon: ShieldCheck, title: "Certifiés", desc: "100% Authentiques" }
  ];

  const repeatedItems = [...trustItems, ...trustItems, ...trustItems, ...trustItems, ...trustItems];

  return (
    <div className="bg-[#1A1A1A] text-white py-1.5 sm:py-2 relative z-10 border-b border-white/5 overflow-hidden flex">
      {/* 2 lists to loop seamlessly */}
      <div className="flex shrink-0 animate-marquee items-center" style={{ animationDuration: '60s' }}>
        {repeatedItems.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="flex items-center gap-2 sm:gap-3 shrink-0 px-5 sm:px-8">
              <div className="shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#f97316]/10 flex items-center justify-center">
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f97316]" />
              </div>
              <div className="flex flex-col justify-center">
                <p className="text-[10px] sm:text-[11px] font-bold tracking-wide uppercase whitespace-nowrap text-white/90">
                  {item.title}
                </p>
                <p className="text-[9px] sm:text-[10px] text-white/50 leading-none whitespace-nowrap mt-0.5">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex shrink-0 animate-marquee items-center" aria-hidden="true" style={{ animationDuration: '60s' }}>
        {repeatedItems.map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={`dup-${i}`} className="flex items-center gap-2 sm:gap-3 shrink-0 px-5 sm:px-8">
              <div className="shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#f97316]/10 flex items-center justify-center">
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f97316]" />
              </div>
              <div className="flex flex-col justify-center">
                <p className="text-[10px] sm:text-[11px] font-bold tracking-wide uppercase whitespace-nowrap text-white/90">
                  {item.title}
                </p>
                <p className="text-[9px] sm:text-[10px] text-white/50 leading-none whitespace-nowrap mt-0.5">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

