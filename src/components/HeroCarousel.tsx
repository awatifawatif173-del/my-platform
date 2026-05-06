import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Performant hero carousel.
 *
 * Why this is fast:
 *  • Touch swipes are handled 100% by native CSS scroll-snap — no JS in the
 *    swipe path. This is the single biggest win on mobile.
 *  • Active slide tracking uses IntersectionObserver instead of measuring
 *    `scrollLeft` on every scroll event (which forces layout reads).
 *  • Autoplay uses a single `scrollIntoView` call — never a width-multiplied
 *    `scrollTo`, which is jittery on mobile when the viewport resizes.
 *  • Images get `loading="eager"` on the first slide and `lazy` on the rest,
 *    plus `decoding="async"` and `fetchPriority="high"` on the LCP image.
 *  • The track is HW-accelerated via `transform: translateZ(0)` only on the
 *    container, not per-slide, so the GPU layer count stays minimal.
 */

interface HeroCarouselProps {
  images: string[];
  intervalMs?: number;
  resumeAfterMs?: number;
  alt?: (i: number) => string;
}

export function HeroCarousel({
  images,
  intervalMs = 4500,
  resumeAfterMs = 4000,
  alt = (i) => `Cauri Shop slide ${i + 1}`,
}: HeroCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userInteracting = useRef(false);

  /* ─── User-pause helpers ───────────────────────── */
  const pause = useCallback(() => {
    userInteracting.current = true;
    setIsPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  }, []);

  const scheduleResume = useCallback(() => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      userInteracting.current = false;
      setIsPaused(false);
    }, resumeAfterMs);
  }, [resumeAfterMs]);

  /* ─── IntersectionObserver: cheap active-slide tracking ─── */
  useEffect(() => {
    const root = trackRef.current;
    if (!root) return;

    const io = new IntersectionObserver(
      (entries) => {
        // Pick the most-visible slide. In practice with snap, exactly one
        // entry will report intersectionRatio > 0.5.
        let bestIdx = -1;
        let bestRatio = 0;
        for (const e of entries) {
          if (e.intersectionRatio > bestRatio) {
            bestRatio = e.intersectionRatio;
            bestIdx = Number((e.target as HTMLElement).dataset.idx);
          }
        }
        if (bestIdx !== -1 && bestIdx !== active) setActive(bestIdx);
      },
      { root, threshold: [0.5, 0.75] },
    );

    slideRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
    // We intentionally only re-run when images length changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images.length]);

  /* ─── Autoplay: scroll active slide into view ──── */
  useEffect(() => {
    if (isPaused || images.length < 2) return;
    const id = setInterval(() => {
      const next = (active + 1) % images.length;
      const target = slideRefs.current[next];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      }
    }, intervalMs);
    return () => clearInterval(id);
  }, [active, images.length, intervalMs, isPaused]);

  /* ─── Click-to-go on dots ──────────────────────── */
  const goTo = (i: number) => {
    pause();
    const target = slideRefs.current[i];
    if (target) target.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    scheduleResume();
  };

  return (
    <section
      className="w-full h-auto bg-[#2A1610] relative overflow-hidden"
      onPointerDown={pause}
      onPointerUp={scheduleResume}
      onMouseEnter={pause}
      onMouseLeave={scheduleResume}
      aria-roledescription="carousel"
      aria-label="Présentation des produits"
    >
      <div className="w-full h-auto max-w-[1920px] mx-auto relative flex items-center">
        <div
          ref={trackRef}
          className="hero-snap-track flex w-full h-auto overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, idx) => (
            <div
              key={`${src}-${idx}`}
              ref={(el) => { slideRefs.current[idx] = el; }}
              data-idx={idx}
              className="w-full flex-shrink-0 min-w-full snap-center flex items-center justify-center"
              aria-roledescription="slide"
              aria-label={`${idx + 1} sur ${images.length}`}
            >
              <img
                src={src}
                alt={alt(idx)}
                className="w-full h-auto object-contain block select-none"
                draggable={false}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                {...(idx === 0 ? { fetchPriority: 'high' as const } : {})}
              />
            </div>
          ))}
        </div>

        {/* Pagination dots */}
        <div
          className="absolute bottom-3 sm:bottom-4 md:bottom-6 left-0 right-0 flex justify-center items-center gap-2 sm:gap-3 z-20"
          role="tablist"
          aria-label="Sélection de la diapositive"
        >
          {images.map((_, i) => {
            const isActive = i === active;
            return (
              <button
                key={i}
                role="tab"
                aria-selected={isActive}
                aria-label={`Aller à la diapositive ${i + 1}`}
                onClick={() => goTo(i)}
                className={[
                  'h-1 cursor-pointer rounded-full transition-all duration-500 ease-out',
                  isActive
                    ? 'w-8 sm:w-10 bg-[#FF9800]'
                    : 'w-4 sm:w-6 bg-[#F9F6F0]/40 hover:bg-[#F9F6F0]/80',
                ].join(' ')}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
