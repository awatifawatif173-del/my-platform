import { useLanguage } from "../../hooks/useLanguage";
import { STATS } from "../../lib/constants";

export default function StatsSection() {
  const { t } = useLanguage();

  return (
    <section className="bg-dark-elevated py-24 border-y border-dark-border relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12 text-center relative z-10">
        {STATS.map((stat, index) => (
          <div
            key={index}
            className="flex flex-col items-center justify-center p-8 rounded-3xl bg-dark-card border border-dark-border hover:border-primary/30 transition-colors group"
          >
            <span className="text-5xl md:text-6xl font-black text-primary mb-4 group-hover:scale-110 transition-transform duration-500">
              {stat.number}
            </span>
            <p className="text-muted text-lg font-medium max-w-[200px]">
              {t(stat.label_key)}
            </p>
          </div>
        ))}
      </div>
      {/* Decorative background lines */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-10">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id="grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>
    </section>
  );
}
