import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../hooks/useLanguage";
import { VIDEO_FORMATS } from "../../lib/constants";
import { Smartphone, MonitorPlay } from "lucide-react";

export default function FormatsSection() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [selectedFormat, setSelectedFormat] = useState(null);

  const handleSelect = (format) => {
    setSelectedFormat(format);
  };

  const handleContinue = () => {
    if (selectedFormat) {
      navigate("/start", { state: { format: selectedFormat } });
    }
  };

  return (
    <section id="formats-section" className="bg-black py-32 px-4 relative overflow-hidden">
      <div className="max-w-5xl mx-auto text-center mb-20">
        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight">
          {t("formats.title")}
        </h2>
        <p className="text-xl text-muted max-w-2xl mx-auto">
          {t("formats.subtitle")}
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
        {/* Format 1: Short-Form */}
        <div
          onClick={() => handleSelect(VIDEO_FORMATS.INSTAGRAM_TIKTOK)}
          className={`relative p-8 md:p-12 rounded-3xl border-2 cursor-pointer transition-all duration-300 group overflow-hidden ${
            selectedFormat === VIDEO_FORMATS.INSTAGRAM_TIKTOK
              ? "border-primary bg-primary-muted shadow-[0_0_40px_rgba(181,254,83,0.15)]"
              : "border-dark-border bg-dark-card hover:border-primary/50 hover:bg-dark-elevated"
          }`}
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <Smartphone size={120} className="text-primary rotate-12" />
          </div>
          <div className="relative z-10 flex flex-col h-full">
            <div className="w-16 h-16 rounded-2xl bg-dark-elevated border border-dark-border flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
              <Smartphone size={32} className="text-primary" />
            </div>
            <span className="inline-block px-4 py-1.5 rounded-full bg-dark-elevated text-muted text-sm font-semibold mb-4 w-fit border border-dark-border">
              {t("formats.short_form")}
            </span>
            <h3 className="text-3xl font-bold text-white mb-4">
              {t("formats.instagram_tiktok")}
            </h3>
            <p className="text-muted text-lg mb-12 flex-grow">
              {t("formats.vertical_format")}
            </p>
            <button
              className={`w-full py-4 rounded-full font-bold text-lg transition-all ${
                selectedFormat === VIDEO_FORMATS.INSTAGRAM_TIKTOK
                  ? "bg-primary text-black scale-[1.02]"
                  : "bg-white text-black hover:bg-gray-200"
              }`}
            >
              {selectedFormat === VIDEO_FORMATS.INSTAGRAM_TIKTOK
                ? t("formats.selected") + " ✓"
                : t("formats.i_want_this")}
            </button>
          </div>
        </div>

        {/* Format 2: Long-Form */}
        <div
          onClick={() => handleSelect(VIDEO_FORMATS.YOUTUBE_WIDE)}
          className={`relative p-8 md:p-12 rounded-3xl border-2 cursor-pointer transition-all duration-300 group overflow-hidden ${
            selectedFormat === VIDEO_FORMATS.YOUTUBE_WIDE
              ? "border-primary bg-primary-muted shadow-[0_0_40px_rgba(181,254,83,0.15)]"
              : "border-dark-border bg-dark-card hover:border-primary/50 hover:bg-dark-elevated"
          }`}
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <MonitorPlay size={120} className="text-primary -rotate-12" />
          </div>
          <div className="relative z-10 flex flex-col h-full">
            <div className="w-16 h-16 rounded-2xl bg-dark-elevated border border-dark-border flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
              <MonitorPlay size={32} className="text-primary" />
            </div>
            <span className="inline-block px-4 py-1.5 rounded-full bg-dark-elevated text-muted text-sm font-semibold mb-4 w-fit border border-dark-border">
              {t("formats.long_form")}
            </span>
            <h3 className="text-3xl font-bold text-white mb-4">
              {t("formats.youtube_wide")}
            </h3>
            <p className="text-muted text-lg mb-12 flex-grow">
              {t("formats.horizontal_format")}
            </p>
            <button
              className={`w-full py-4 rounded-full font-bold text-lg transition-all ${
                selectedFormat === VIDEO_FORMATS.YOUTUBE_WIDE
                  ? "bg-primary text-black scale-[1.02]"
                  : "bg-white text-black hover:bg-gray-200"
              }`}
            >
              {selectedFormat === VIDEO_FORMATS.YOUTUBE_WIDE
                ? t("formats.selected") + " ✓"
                : t("formats.i_want_this")}
            </button>
          </div>
        </div>
      </div>

      {selectedFormat && (
        <div className="max-w-md mx-auto text-center animate-slide-up">
          <button
            onClick={handleContinue}
            className="w-full py-5 rounded-full bg-primary text-black font-bold text-xl hover:bg-primary-hover hover:scale-105 transition-all shadow-[0_0_30px_rgba(181,254,83,0.3)]"
          >
            {t("formats.continue_journey")} →
          </button>
        </div>
      )}
    </section>
  );
}
