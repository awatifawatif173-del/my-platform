import { useState } from "react";
import { useLanguage } from "../../hooks/useLanguage";
import { TESTIMONIALS } from "../../lib/constants";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

export default function TestimonialsSection() {
  const { t, language } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);

  const next = () => {
    setCurrentIndex((prev) => (prev + 1) % TESTIMONIALS.length);
  };

  const prev = () => {
    setCurrentIndex(
      (prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length,
    );
  };

  return (
    <section
      id="testimonials-section"
      className="bg-dark-elevated py-32 px-4 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto text-center mb-20">
        <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight">
          {language === "ar"
            ? "Shwiya mn clients dyalna f dash.ma"
            : "Some of our clients at dash.ma"}
        </h2>
      </div>

      <div className="max-w-6xl mx-auto relative">
        <div className="flex gap-8 overflow-hidden px-4 py-8">
          {TESTIMONIALS.map((testimonial, index) => (
            <div
              key={testimonial.id}
              className={`flex-none w-full md:w-[calc(33.333%-1.5rem)] transition-all duration-500 transform ${
                index === currentIndex
                  ? "scale-100 opacity-100"
                  : "scale-95 opacity-50 md:opacity-100 md:scale-100"
              }`}
              style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            >
              <div className="bg-dark-card border border-dark-border rounded-3xl p-8 h-full flex flex-col hover:border-primary/30 transition-colors group">
                <div className="flex items-center gap-4 mb-6">
                  <img
                    src={testimonial.avatar}
                    alt={testimonial.name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-dark-border group-hover:border-primary transition-colors"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `https://picsum.photos/seed/${testimonial.id}/100/100`;
                    }}
                  />
                  <div>
                    <p className="font-bold text-white text-lg">
                      {testimonial.name}
                    </p>
                    <p className="text-muted text-sm">{testimonial.role}</p>
                  </div>
                </div>
                <div className="flex gap-1 mb-6">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star
                      key={i}
                      size={18}
                      className="text-primary fill-primary"
                    />
                  ))}
                </div>
                <p className="text-gray-300 text-base leading-relaxed flex-grow italic">
                  "{testimonial.text}"
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-center gap-4 mt-12">
          <button
            onClick={prev}
            className="w-12 h-12 rounded-full border border-dark-border flex items-center justify-center text-primary hover:bg-primary hover:text-black transition-all"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={next}
            className="w-12 h-12 rounded-full border border-dark-border flex items-center justify-center text-primary hover:bg-primary hover:text-black transition-all"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
    </section>
  );
}
