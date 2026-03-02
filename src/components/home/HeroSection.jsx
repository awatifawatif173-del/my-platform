import { Link } from "react-router-dom";
import { useLanguage } from "../../hooks/useLanguage";

export default function HeroSection() {
  const { t } = useLanguage();

  return (
    <section className="relative min-h-screen bg-black flex flex-col items-center justify-center pt-20 overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-black">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-primary/20 rounded-full blur-[150px] mix-blend-screen animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] bg-primary/10 rounded-full blur-[150px] mix-blend-screen"></div>
        <div className="absolute top-[40%] left-[30%] w-[40vw] h-[40vw] bg-primary/15 rounded-full blur-[180px] mix-blend-screen animate-pulse" style={{ animationDelay: "2s", animationDuration: "8s" }}></div>
        <div className="absolute inset-0 bg-[url('https://picsum.photos/seed/noise/100/100')] opacity-10 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/50 to-black"></div>
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 text-center flex flex-col items-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-muted border border-primary-border mb-8 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span className="text-primary text-sm font-medium tracking-wide">
            {t("hero.delivery")}
          </span>
        </div>

        {/* Title */}
        <div className="relative inline-block mb-6 animate-slide-up">
          <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight tracking-tight relative z-10">
            The first AI Moroccan<br />platform for video editing
          </h1>
        </div>

        {/* Subtitle */}
        <p
          className="text-lg md:text-xl text-muted max-w-2xl mx-auto mb-12 animate-slide-up"
          style={{ animationDelay: "0.1s" }}
        >
          {t("hero.subtitle")}
        </p>

        {/* Service Cards Grid */}
        <div
          className="w-full max-w-6xl mx-auto mb-16 animate-slide-up"
          style={{ animationDelay: "0.15s" }}
        >
          <div className="p-1 rounded-3xl border border-dashed border-primary/40 bg-white/5 backdrop-blur-sm shadow-[0_0_30px_rgba(181,254,83,0.05)]">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Card 1 */}
              <Link to="/image-gen" className="group relative p-8 rounded-2xl bg-black/60 border border-white/10 hover:border-primary/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden block">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="relative z-10 text-left">
                  <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary transition-colors">Product Image</h3>
                  <p className="text-sm text-gray-400 leading-relaxed">Generate professional product images using AI</p>
                </div>
              </Link>
              
              {/* Card 2 */}
              <Link to="/video-gen" className="group relative p-8 rounded-2xl bg-black/60 border border-white/10 hover:border-primary/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden block">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="relative z-10 text-left">
                  <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary transition-colors">Generate Video</h3>
                  <p className="text-sm text-gray-400 leading-relaxed">Convert text to stunning videos with AI</p>
                </div>
              </Link>

              {/* Card 3 */}
              <a href="#formats-section" className="group relative p-8 rounded-2xl bg-black/60 border border-white/10 hover:border-primary/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden block">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="relative z-10 text-left">
                  <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary transition-colors">Video Editing</h3>
                  <p className="text-sm text-gray-400 leading-relaxed">Professional, human-led video post-production</p>
                </div>
              </a>
            </div>
          </div>
        </div>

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
