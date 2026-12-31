import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarHeart, ChevronDown, MapPin } from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import { smoothScrollToSection } from '../../hooks/useSmoothScroll';
import { resolveAssetUrl } from '../../services/imagePreloadService';
import type { EventType } from '../../types/wedding';
import { WeddingImage } from '../ui/WeddingImage';

interface HeroSectionProps {
  guestName: string;
  eventType: EventType;
}

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function computeCountdown(targetIso: string): CountdownState {
  const targetMs = new Date(targetIso).getTime();
  const diff = targetMs - Date.now();

  if (Number.isNaN(targetMs) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isPast: false };
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function HeroSection({ guestName, eventType }: HeroSectionProps) {
  const heroMeta = weddingConfig.heroByEventType[eventType];
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    computeCountdown(heroMeta.weddingDateIso)
  );
  const [isCoverLoaded, setIsCoverLoaded] = useState(false);
  const [hasCoverError, setHasCoverError] = useState(false);

  const coverSrc = resolveAssetUrl(weddingConfig.hero.coverImage);
  const fallbackSrc = weddingConfig.hero.coverFallbackImage;
  const isGifCover = /\.gif(?:$|\?)/i.test(weddingConfig.hero.coverImage);

  useEffect(() => {
    setCountdown(computeCountdown(heroMeta.weddingDateIso));
    const intervalId = window.setInterval(() => {
      setCountdown(computeCountdown(heroMeta.weddingDateIso));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [heroMeta.weddingDateIso]);

  const countdownUnits = [
    { label: 'Ngày', value: String(countdown.days).padStart(2, '0') },
    { label: 'Giờ', value: padTwo(countdown.hours) },
    { label: 'Phút', value: padTwo(countdown.minutes) },
    { label: 'Giây', value: padTwo(countdown.seconds) },
  ];

  return (
    <section
      id="hero"
      data-snap-section
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-charcoal text-ivory"
    >
      {/* Full-bleed background: hiển thị tức thì ảnh tĩnh nền (hero.jpg) rồi fade mượt sang ảnh động GIF khi tải xong */}
      <div className="absolute inset-0 overflow-hidden">
        {fallbackSrc && (
          <WeddingImage
            src={fallbackSrc}
            alt={`Ảnh bìa cưới ${weddingConfig.couple.groom.shortName} và ${weddingConfig.couple.bride.shortName}`}
            hint={weddingConfig.hero.coverHint}
            loading="eager"
            className="h-full w-full object-cover object-center"
          />
        )}

        {!hasCoverError && (
          <motion.img
            src={coverSrc}
            alt={`Ảnh nền động cưới ${weddingConfig.couple.groom.shortName} và ${weddingConfig.couple.bride.shortName}`}
            loading="eager"
            decoding="async"
            onLoad={() => setIsCoverLoaded(true)}
            onError={() => setHasCoverError(true)}
            initial={isGifCover ? { opacity: 0 } : { scale: 1.06, opacity: 0 }}
            animate={
              isCoverLoaded
                ? isGifCover
                  ? { opacity: 1 }
                  : { scale: 1, opacity: 1 }
                : { opacity: 0 }
            }
            transition={{ duration: isGifCover ? 0.8 : 1.3, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}

        {/* Luxury layered gradient overlay for effortless text legibility over animated GIF */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-charcoal/70 via-charcoal/40 to-charcoal/85" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,160,89,0.12)_0%,transparent_65%)]" />
      </div>

      {/* Subtle architectural inset border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-2xl border border-champagne-light/25 sm:inset-6"
      />

      {/* Top Formal Ceremonial Guest Invitation Plaque */}
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex justify-center px-5 pt-7 sm:pt-10"
      >
        <div className="flex max-w-full items-center gap-3 sm:gap-4">
          {/* Left ceremonial gold flourish */}
          <svg
            viewBox="0 0 64 16"
            fill="none"
            aria-hidden="true"
            className="hidden h-3.5 w-14 shrink-0 text-champagne-light/75 sm:block"
          >
            <path
              d="M2 8 H46 M52 8 L58 3 L62 8 L58 13 Z"
              stroke="currentColor"
              strokeWidth="1"
              fill="currentColor"
              fillOpacity="0.25"
            />
          </svg>

          {/* Double-bordered royal invitation cartouche */}
          <div className="relative overflow-hidden rounded-xl border border-champagne-light/45 bg-charcoal/40 px-6 py-2.5 text-center shadow-[0_12px_36px_-12px_rgba(0,0,0,0.5)] backdrop-blur-md sm:px-9 sm:py-3">
            {/* Inner delicate gold hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-1 rounded-lg border border-champagne-light/20"
            />
            {/* Corner micro-ornaments */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 left-1.5 h-1.5 w-1.5 border-t border-l border-champagne-light/65"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 right-1.5 h-1.5 w-1.5 border-t border-r border-champagne-light/65"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 left-1.5 h-1.5 w-1.5 border-b border-l border-champagne-light/65"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-1.5 bottom-1.5 h-1.5 w-1.5 border-r border-b border-champagne-light/65"
            />

            <p className="relative z-10 flex items-center justify-center gap-2 text-[9.5px] font-medium uppercase tracking-[0.34em] text-champagne-light/90 sm:text-[10px]">
              <span className="h-px w-3 bg-champagne-light/55" />
              <span>Trân Trọng Kính Mời</span>
              <span className="h-px w-3 bg-champagne-light/55" />
            </p>

            <p className="relative z-10 mt-1 font-serif text-lg font-medium tracking-[0.06em] text-ivory drop-shadow-[0_1px_8px_rgba(223,197,140,0.3)] sm:text-[1.4rem]">
              {guestName}
            </p>
          </div>

          {/* Right ceremonial gold flourish */}
          <svg
            viewBox="0 0 64 16"
            fill="none"
            aria-hidden="true"
            className="hidden h-3.5 w-14 shrink-0 -scale-x-100 text-champagne-light/75 sm:block"
          >
            <path
              d="M2 8 H46 M52 8 L58 3 L62 8 L58 13 Z"
              stroke="currentColor"
              strokeWidth="1"
              fill="currentColor"
              fillOpacity="0.25"
            />
          </svg>
        </div>
      </motion.div>

      {/* Center Hero Title & Date */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-6 text-center sm:px-8 sm:py-8">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="text-[11px] font-medium uppercase tracking-[0.35em] text-champagne-light sm:text-xs"
        >
          {heroMeta.eyebrow}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-3 flex flex-wrap items-baseline justify-center gap-x-2.5 font-script text-[clamp(1.85rem,6.4vw,4.75rem)] leading-[1.3] text-ivory drop-shadow-sm sm:flex-nowrap sm:gap-x-5"
        >
          <span className="whitespace-nowrap">
            {weddingConfig.couple.groom.shortName}
          </span>
          <span className="font-serif text-[0.58em] font-light italic text-champagne-light">
            &amp;
          </span>
          <span className="whitespace-nowrap">
            {weddingConfig.couple.bride.shortName}
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.48 }}
          className="mt-3 max-w-md text-sm font-light italic text-ivory/85 sm:text-base"
        >
          “{weddingConfig.hero.tagline}”
        </motion.p>

        {/* Solar & Lunar Date Block */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.58 }}
          className="mt-6 flex flex-col items-center gap-1.5 border-y border-champagne-light/30 px-6 py-3.5"
        >
          <div className="flex items-center gap-2 font-serif text-lg tracking-[0.14em] text-ivory sm:text-xl">
            <CalendarHeart className="h-4 w-4 text-champagne-light" />
            <span>{heroMeta.dateDisplaySolar}</span>
          </div>
          <p className="text-xs font-light tracking-wider text-champagne-light/90 sm:text-sm">
            ({heroMeta.dateDisplayLunar})
          </p>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs font-light text-ivory/75">
            <MapPin className="h-3.5 w-3.5 text-champagne-light/85" />
            <span>{weddingConfig.hero.city}</span>
          </div>
        </motion.div>

        {/* Real-time Countdown Timer */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="mt-6 w-full max-w-md sm:mt-7"
        >
          {countdown.isPast ? (
            <div className="rounded-2xl border border-champagne-light/40 bg-charcoal/50 px-6 py-4 font-serif text-base text-champagne-light backdrop-blur-md">
              {heroMeta.pastNotice}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
              {countdownUnits.map((unit) => (
                <div
                  key={unit.label}
                  className="flex flex-col items-center justify-center rounded-xl border border-champagne-light/30 bg-ivory/10 px-2 py-3 backdrop-blur-md sm:py-3.5"
                >
                  <span className="font-serif text-2xl font-medium tabular-nums tracking-tight text-ivory sm:text-3xl">
                    {unit.value}
                  </span>
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-champagne-light/90 sm:text-[11px]">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom Scroll Down Cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.9 }}
        className="relative z-10 flex flex-col items-center pb-6 sm:pb-8"
      >
        <button
          type="button"
          onClick={() => smoothScrollToSection('couple')}
          className="group flex flex-col items-center gap-1.5 text-[11px] uppercase tracking-[0.25em] text-ivory/75 transition-colors hover:text-champagne-light focus:outline-none"
        >
          <span>Khám phá thiệp mời</span>
          <motion.span
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChevronDown className="h-4 w-4 text-champagne-light" />
          </motion.span>
        </button>
      </motion.div>
    </section>
  );
}
