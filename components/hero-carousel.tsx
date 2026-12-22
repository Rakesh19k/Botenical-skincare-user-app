'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { ProductImage } from '@/components/product-image';

interface HeroBanner {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  image: string;
  alt: string;
}

const HERO_BANNERS: HeroBanner[] = [
  {
    id: 'routine',
    eyebrow: 'Botanical Skincare',
    title: "Good skin isn't a dream. It's a routine.",
    description:
      'Thoughtfully formulated botanical actives for daily barrier repair, calm hydration, and lasting clarity—crafted without synthetic fragrance.',
    primaryLabel: 'Shop bestsellers',
    primaryHref: '#catalog',
    secondaryLabel: 'Explore categories',
    secondaryHref: '#categories',
    image: '/images/hero_botanical_serum.jpg',
    alt: 'VERDÉA botanical dropper serum on travertine stone with olive leaves',
  },
  {
    id: 'hydration',
    eyebrow: 'Barrier Hydration',
    title: 'Deep calm moisture, sealed in glass.',
    description:
      'Ceramide-rich oat lipids and botanical squalane replenish depleted skin barriers for supple, dewy comfort all day long.',
    primaryLabel: 'Shop moisturizers',
    primaryHref: '#catalog',
    secondaryLabel: 'View routine',
    secondaryHref: '#categories',
    image: '/images/hero_barrier_hydration_v2.jpg',
    alt: 'VERDÉA Barrier Hydration Cream frosted sage-green glass jar beside oat sprigs on travertine stone',
  },
  {
    id: 'sun-care',
    eyebrow: 'Daily Mineral SPF',
    title: 'Sheer sun protection without the cast.',
    description:
      'Invisible zinc shield enriched with green tea antioxidants guards against UV stress while leaving a soft, breathable finish.',
    primaryLabel: 'Explore sun care',
    primaryHref: '#catalog',
    secondaryLabel: 'All essentials',
    secondaryHref: '#categories',
    image: '/images/hero_mineral_sun_v2.jpg',
    alt: 'VERDÉA Daily Mineral SPF 50 warm-ivory sunscreen tube on sun-dappled limestone with eucalyptus',
  },
  {
    id: 'cleanse',
    eyebrow: 'Botanical Cleanse',
    title: 'Pure morning resets for sensitive skin.',
    description:
      'pH-balanced chamomile and centella gel lift away impurities while keeping your natural moisture barrier calm and intact.',
    primaryLabel: 'Shop cleansers',
    primaryHref: '#catalog',
    secondaryLabel: 'Explore categories',
    secondaryHref: '#categories',
    image: '/images/hero_gentle_cleanse_v2.jpg',
    alt: 'VERDÉA Gentle Botanical Cleanser amber apothecary bottle on pale river stone with chamomile and centella leaves',
  },
];

const AUTO_SLIDE_MS = 5000;

export function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = HERO_BANNERS.length;
  const activeSlide = HERO_BANNERS[activeIndex];
  const autoplayActive = !isPaused && !isHovered && !isFocusWithin && !isTabHidden;

  const goTo = useCallback(
    (nextIndex: number) => {
      setActiveIndex(((nextIndex % count) + count) % count);
    },
    [count]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    if (!autoplayActive) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [autoplayActive, activeIndex, count]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta > 0) goNext();
      else goPrev();
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      aria-roledescription="carousel"
      aria-label="Featured VERDÉA skincare collections"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocusWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocusWithin(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="glass-panel rounded-3xl p-5 md:p-8 flex flex-col gap-5 md:gap-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-8 items-center">
        {/* Animated Copy Column */}
        <div className="lg:col-span-6 flex flex-col justify-center min-h-[210px] md:min-h-[268px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-4 md:gap-6"
            >
              <div className="flex flex-col gap-2.5">
                <span className="font-label text-xs font-bold text-light-primary uppercase tracking-[0.12em]">
                  {activeSlide.eyebrow}
                </span>
                <h1 className="font-display text-[34px] leading-[40px] md:text-[50px] md:leading-[56px] font-semibold tracking-[-0.02em] text-light-on-surface text-balance">
                  {activeSlide.title}
                </h1>
                <p className="font-body text-sm md:text-base leading-relaxed text-light-on-surface-variant max-w-prose text-pretty">
                  {activeSlide.description}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 md:gap-4">
                <a
                  href={activeSlide.primaryHref}
                  className="glass-button-primary w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-full font-label text-sm font-bold hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  {activeSlide.primaryLabel}
                </a>
                <a
                  href={activeSlide.secondaryHref}
                  className="glass-subtle hidden sm:inline-flex items-center justify-center px-6 py-3 rounded-full text-light-on-surface font-label text-sm font-bold hover:bg-light-surface-container-lowest transition-colors whitespace-nowrap"
                >
                  {activeSlide.secondaryLabel}
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Stacked Cross-Fading Photography Column */}
        <div className="lg:col-span-6">
          <div className="relative rounded-2xl md:rounded-3xl overflow-hidden bg-light-surface-container border border-light-outline-variant aspect-[4/3] shadow-lg">
            {HERO_BANNERS.map((banner, idx) => {
              const isActive = idx === activeIndex;
              return (
                <motion.div
                  key={banner.id}
                  initial={false}
                  animate={{
                    opacity: isActive ? 1 : 0,
                    scale: isActive ? 1 : 1.03,
                  }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 ${isActive ? 'z-10' : 'z-0 pointer-events-none'}`}
                >
                  <ProductImage
                    src={banner.image}
                    alt={banner.alt}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    priority={idx === 0}
                    className="object-cover"
                  />
                </motion.div>
              );
            })}

            {/* Subtle Prev/Next Glass Arrows */}
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner"
              className="glass-nav absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-light-on-surface hover:text-light-primary transition-colors"
            >
              <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner"
              className="glass-nav absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-light-on-surface hover:text-light-primary transition-colors"
            >
              <ChevronRight className="w-4 h-4 md:w-5 md:h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Indicator Dots & Autoplay Control */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div
          className="flex items-center gap-2"
          role="tablist"
          aria-label="Choose featured banner"
        >
          {HERO_BANNERS.map((banner, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={banner.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${idx + 1}: ${banner.eyebrow}`}
                onClick={() => goTo(idx)}
                className={`relative h-2 rounded-full overflow-hidden transition-all duration-300 ${
                  isActive
                    ? 'w-10 bg-light-outline-variant/60'
                    : 'w-2 bg-light-outline-variant hover:bg-light-primary/50'
                }`}
              >
                {isActive && (
                  <motion.span
                    key={`${activeIndex}-${autoplayActive ? 'play' : 'pause'}`}
                    initial={{ width: autoplayActive ? '0%' : '100%' }}
                    animate={{ width: '100%' }}
                    transition={
                      autoplayActive
                        ? { duration: AUTO_SLIDE_MS / 1000, ease: 'linear' }
                        : { duration: 0 }
                    }
                    className="block h-full rounded-full bg-light-primary"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] font-medium text-light-on-surface-variant tabular-nums">
            0{activeIndex + 1} / 0{count}
          </span>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume auto-slide' : 'Pause auto-slide'}
            className="glass-subtle w-7 h-7 rounded-full flex items-center justify-center text-light-on-surface-variant hover:text-light-primary transition-colors"
          >
            {isPaused ? (
              <Play className="w-3 h-3 fill-current" aria-hidden="true" />
            ) : (
              <Pause className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </motion.section>
  );
}
