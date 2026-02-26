import { Link } from "react-router-dom";
import { useLanguage } from "../../hooks/useLanguage";

export default function HeroSection() {
  const { t } = useLanguage();

  return (
    <section className="relative min-h-screen bg-black flex flex-col items-center justify-center pt-20 overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] mix-blend-screen animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[100px] mix-blend-screen"></div>
        <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/noise/100/100')] opacity-5 mix-blend-overlay"></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 text-center flex flex-col items-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-muted border border-primary-border mb-8 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span className="text-primary text-sm font-medium tracking-wide">
            {t("hero.delivery")}
          </span>
        </div>

        {/* Title */}
        <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight mb-6 tracking-tight animate-slide-up">
          {t("hero.title")}{" "}
          <span className="text-primary relative inline-block">
            Moroccan
            <svg
              className="absolute w-full h-3 -bottom-1 left-0 text-primary opacity-50"
              viewBox="0 0 100 10"
              preserveAspectRatio="none"
            >
              <path
                d="M0 5 Q 50 10 100 5"
                stroke="currentColor"
                strokeWidth="2"
                fill="transparent"
              />
            </svg>
          </span>{" "}
          platform for video editing,
        </h1>

        {/* Subtitle */}
        <p
          className="text-lg md:text-xl text-muted max-w-2xl mx-auto mb-12 animate-slide-up"
          style={{ animationDelay: "0.1s" }}
        >
          {t("hero.subtitle")}
        </p>

        {/* CTAs */}
        <div
          className="flex flex-col sm:flex-row items-center gap-4 mb-16 animate-slide-up"
          style={{ animationDelay: "0.2s" }}
        >
          <Link
            to="/start"
            className="w-full sm:w-auto px-8 py-4 rounded-full bg-primary text-black font-bold text-lg hover:bg-primary-hover hover:scale-105 transition-all shadow-[0_0_30px_rgba(181,254,83,0.3)]"
          >
            {t("hero.start_editing")} →
          </Link>
          <Link
            to="/team"
            className="w-full sm:w-auto px-8 py-4 rounded-full bg-transparent border-2 border-white/30 text-white font-semibold text-lg hover:border-primary hover:text-primary transition-all"
          >
            {t("hero.become_editor")}
          </Link>
        </div>

        {/* Trusted By */}
        <div
          className="flex items-center justify-center gap-4 animate-slide-up"
          style={{ animationDelay: "0.3s" }}
        >
          <div className="flex -space-x-3">
            <img
              src="https://picsum.photos/seed/user1/40/40"
              alt="User"
              className="w-10 h-10 rounded-full border-2 border-black object-cover"
              referrerPolicy="no-referrer"
            />
            <img
              src="https://picsum.photos/seed/user2/40/40"
              alt="User"
              className="w-10 h-10 rounded-full border-2 border-black object-cover"
              referrerPolicy="no-referrer"
            />
            <img
              src="https://picsum.photos/seed/user3/40/40"
              alt="User"
              className="w-10 h-10 rounded-full border-2 border-black object-cover"
              referrerPolicy="no-referrer"
            />
            <img
              src="https://picsum.photos/seed/user4/40/40"
              alt="User"
              className="w-10 h-10 rounded-full border-2 border-black object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <p className="text-muted text-sm font-medium">
            <span className="text-white font-bold">500+</span>{" "}
            {t("hero.trusted")}
          </p>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce text-muted hover:text-primary transition-colors cursor-pointer">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 5v14M19 12l-7 7-7-7" />
        </svg>
      </div>
    </section>
  );
}
