import { useState } from "react";
import { useLanguage } from "../../hooks/useLanguage";
import { PLANS, VIDEO_FORMATS } from "../../lib/constants";
import { Check } from "lucide-react";

export default function PricingSection() {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState(VIDEO_FORMATS.INSTAGRAM_TIKTOK);

  const currentPlans = PLANS[activeTab];

  return (
    <section
      id="pricing-section"
      className="bg-gray-light py-32 px-4 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto text-center mb-20">
        <h2 className="text-4xl md:text-5xl font-bold text-black mb-6 tracking-tight">
          {t("pricing.title")}
        </h2>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          {t("pricing.subtitle")}
        </p>
      </div>

      <div className="max-w-xl mx-auto mb-16">
        <div className="flex p-1.5 bg-white rounded-full border border-gray-200 shadow-sm">
          <button
            onClick={() => setActiveTab(VIDEO_FORMATS.INSTAGRAM_TIKTOK)}
            className={`flex-1 py-3 px-6 rounded-full font-semibold text-sm md:text-base transition-all ${
              activeTab === VIDEO_FORMATS.INSTAGRAM_TIKTOK
                ? "bg-primary text-black shadow-md"
                : "text-gray-500 hover:text-black"
            }`}
          >
            {t("formats.instagram_tiktok")}
          </button>
          <button
            onClick={() => setActiveTab(VIDEO_FORMATS.YOUTUBE_WIDE)}
            className={`flex-1 py-3 px-6 rounded-full font-semibold text-sm md:text-base transition-all ${
              activeTab === VIDEO_FORMATS.YOUTUBE_WIDE
                ? "bg-primary text-black shadow-md"
                : "text-gray-500 hover:text-black"
            }`}
          >
            {t("formats.youtube_wide")}
          </button>
        </div>
      </div>

      <div
        className={`max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-${currentPlans.length} gap-8`}
      >
        {currentPlans.map((plan) => (
          <div
            key={plan.id}
            className={`relative p-8 md:p-10 rounded-3xl border-2 transition-all duration-300 bg-white hover:border-primary/50 hover:shadow-xl group flex flex-col`}
          >
            {plan.isPopular && (
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <span className="bg-primary text-black text-xs font-bold px-4 py-1.5 rounded-full shadow-sm">
                  Most Popular
                </span>
              </div>
            )}

            <div className="mb-8">
              <h3 className="text-2xl font-bold text-black mb-2">
                {language === "ar" ? plan.nameAr : plan.name}
              </h3>
              <p className="text-gray-500 text-sm">{plan.description}</p>
            </div>

            <div className="mb-8 flex items-baseline gap-2">
              <span className="text-5xl font-black text-black">
                {plan.price}
              </span>
              <span className="text-gray-500 font-semibold">
                {plan.currency}
              </span>
              <span className="text-gray-400 text-sm">/ video</span>
            </div>

            <ul className="space-y-4 mb-12 flex-grow">
              {plan.features.map((feature, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 text-gray-700"
                >
                  <div className="mt-1 flex-shrink-0 w-5 h-5 rounded-full bg-primary-muted flex items-center justify-center">
                    <Check size={14} className="text-primary" strokeWidth={3} />
                  </div>
                  <span className="text-sm font-medium leading-relaxed">
                    {t(`pricing.${plan.id}_feature_${index + 1}`) || feature}
                  </span>
                </li>
              ))}
            </ul>

            <button
              className={`w-full py-4 rounded-full font-bold text-lg transition-all border-2 border-primary text-primary hover:bg-primary hover:text-black`}
            >
              {t("pricing.click_to_select")}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
