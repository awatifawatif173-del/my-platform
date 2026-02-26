import { useLanguage } from "../../hooks/useLanguage";
import { PARTNERS } from "../../lib/constants";

export default function PartnersSection() {
  const { t } = useLanguage();

  return (
    <section
      id="partners-section"
      className="bg-black py-24 px-4 border-y border-dark-border overflow-hidden"
    >
      <div className="max-w-7xl mx-auto text-center mb-16">
        <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
          {t("nav.partners")}
        </h2>
      </div>

      <div className="relative flex overflow-x-hidden">
        <div className="animate-marquee whitespace-nowrap flex items-center gap-16 md:gap-32 py-8">
          {[...PARTNERS, ...PARTNERS].map((partner, index) => (
            <div key={index} className="flex-shrink-0 group">
              <img
                src={partner.logo}
                alt={partner.name}
                className="h-12 md:h-16 object-contain grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all duration-500"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = `https://picsum.photos/seed/${partner.id}/150/60`;
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
