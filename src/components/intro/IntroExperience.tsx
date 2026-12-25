import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Heart,
  Loader2,
  LockKeyhole,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import type {
  AccessGateStatus,
  IntroStage,
  VerifiedGuest,
} from '../../types/wedding';
import { DotMatrixRippleCanvas } from './DotMatrixRippleCanvas';
import { OrnamentalLineArt } from './OrnamentalLineArt';

interface IntroExperienceProps {
  accessStatus: AccessGateStatus;
  guest: VerifiedGuest | null;
  stage: Exclude<IntroStage, 'INVITATION'>;
  canRetry: boolean;
  onRetryVerify: () => void;
  onOpenInvitation: () => void;
}

export function IntroExperience({
  accessStatus,
  guest,
  stage,
  canRetry,
  onRetryVerify,
  onOpenInvitation,
}: IntroExperienceProps) {
  const [verifyingChecked, setVerifyingChecked] = useState(false);

  useEffect(() => {
    if (stage !== 'VERIFYING') {
      setVerifyingChecked(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setVerifyingChecked(true);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [stage]);

  const isCardStage =
    accessStatus === 'VALID' &&
    guest !== null &&
    (stage === 'INPUT' || stage === 'VERIFYING' || stage === 'RIPPLE');
  const isRipple = accessStatus === 'VALID' && stage === 'RIPPLE';
  const isGreeting = accessStatus === 'VALID' && guest !== null && stage === 'GREETING';

  const sideBadgeLabel =
    guest?.side === 'NhaTrai'
      ? 'Khách mời Nhà Trai'
      : guest?.side === 'NhaGai'
        ? 'Khách mời Nhà Gái'
        : null;

  return (
    <motion.div
      key="intro-shell"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } }}
      className="bg-paper-texture relative flex min-h-dvh w-full items-center justify-center overflow-hidden px-4 py-8"
    >
      {/* Symmetrical champagne line-art framing the entry screen */}
      <OrnamentalLineArt fading={isRipple || isGreeting} />

      {/* Pure HTML5 Canvas Dot-Matrix Ripple triggered during RIPPLE stage */}
      <DotMatrixRippleCanvas active={isRipple} durationMs={1200} />

      <AnimatePresence mode="wait">
        {/* ACCESS STATE A: VERIFYING GUEST CODE (?c=...) — MINIMAL MONOGRAM LOADER */}
        {accessStatus === 'LOADING' && (
          <motion.div
            key="gate-loading"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 flex flex-col items-center text-center"
          >
            <div className="relative flex h-24 w-24 items-center justify-center">
              {/* Rotating champagne ring */}
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-spin rounded-full border border-champagne/25 border-t-champagne"
                style={{ animationDuration: '1.6s' }}
              />
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-champagne/45 bg-ivory/95 shadow-card">
                <span className="font-serif text-xl font-medium tracking-wider text-charcoal">
                  {weddingConfig.meta.monogram}
                </span>
              </div>
            </div>

            <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.28em] text-champagne-dark">
              Đang xác thực thiệp mời...
            </p>
          </motion.div>
        )}

        {/* ACCESS STATE B: INVALID / MISSING CODE — DIGNIFIED ACCESS DENIED CARD */}
        {accessStatus === 'INVALID' && (
          <motion.div
            key="gate-invalid"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 w-[min(92vw,450px)] overflow-hidden rounded-2xl border border-mocha-border bg-ivory/95 px-6 py-10 text-center shadow-luxury backdrop-blur-md sm:px-10 sm:py-12"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 rounded-xl border border-champagne/25"
            />

            <div className="relative z-10 flex flex-col items-center">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-champagne/55 bg-gradient-to-b from-white to-paper shadow-sm">
                <span className="absolute inset-1.5 rounded-full border border-champagne/25" />
                <LockKeyhole className="h-6 w-6 text-champagne-dark" />
              </div>

              <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.3em] text-champagne-dark">
                Thiệp Mời Riêng Tư
              </p>

              <h1 className="mt-2 font-serif text-2xl font-medium text-charcoal">
                Không thể mở thiệp mời
              </h1>

              <div className="my-5 flex w-full items-center justify-center gap-2.5" aria-hidden="true">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent to-mocha-border" />
                <span className="h-1.5 w-1.5 rotate-45 bg-champagne/80" />
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-mocha-border" />
              </div>

              <p className="text-sm font-light leading-relaxed text-charcoal/90">
                Liên kết thiệp mời không hợp lệ hoặc đã hết hạn. Vui lòng mở lại đúng đường link được gửi từ Gia đình.
              </p>

              {canRetry && (
                <button
                  type="button"
                  onClick={onRetryVerify}
                  className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-full border border-champagne/60 bg-white px-5 text-xs font-medium uppercase tracking-[0.14em] text-charcoal shadow-sm transition-colors hover:bg-champagne/10 active:scale-95"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-champagne-dark" />
                  <span>Thử kết nối lại</span>
                </button>
              )}

              <p className="mt-7 font-script text-2xl text-champagne-dark">
                {weddingConfig.couple.groom.shortName} &amp;{' '}
                {weddingConfig.couple.bride.shortName}
              </p>
              <p className="mt-1 text-[11px] tracking-[0.2em] text-mocha/80">
                {weddingConfig.hero.dateDisplaySolar}
              </p>
            </div>
          </motion.div>
        )}

        {/* ACCESS STATE C — STAGES 1, 2, 3: READ-ONLY CARD -> VERIFYING -> RIPPLE */}
        {isCardStage && guest && (
          <motion.div
            key="intro-card-wrapper"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={
              isRipple
                ? {
                    opacity: [1, 1, 0],
                    scale: [1, 1, 0.84],
                  }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={{ opacity: 0 }}
            transition={
              isRipple
                ? {
                    duration: 1.05,
                    times: [0, 0.52, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }
                : { duration: 0.75, ease: [0.22, 1, 0.36, 1] }
            }
            className="relative z-20 flex items-center justify-center"
          >
            <motion.div
              layout
              transition={{
                layout: {
                  duration: 0.56,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
              className={`relative overflow-hidden border bg-ivory/95 shadow-luxury backdrop-blur-md ${
                isRipple
                  ? 'flex h-28 w-28 items-center justify-center rounded-2xl border-champagne/65 bg-gradient-to-br from-[#FCF9F2] to-[#F2E9D8]'
                  : 'w-[min(92vw,450px)] rounded-2xl border-mocha-border px-6 py-9 sm:px-9 sm:py-11'
              }`}
            >
              {/* Delicate inner double frame */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute border border-champagne/25 ${
                  isRipple ? 'inset-2 rounded-xl border-champagne/45' : 'inset-3 rounded-xl'
                }`}
              />

              {/* Subtle wax-seal crest revealed as the card contracts into a square */}
              <AnimatePresence>
                {isRipple && (
                  <motion.div
                    key="wax-seal-crest"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.32, delay: 0.14 }}
                    className="relative z-10 flex flex-col items-center justify-center"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/70 bg-ivory/90 shadow-gold">
                      <span className="font-serif text-lg tracking-wider text-champagne-dark">
                        {weddingConfig.meta.monogramCompact}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Card Content — Read-only Verified Guest Name + Open Button */}
              <AnimatePresence mode="popLayout" initial={false}>
                {!isRipple && (
                  <motion.div
                    key="card-form-content"
                    initial={{ opacity: 1 }}
                    animate={{ opacity: 1 }}
                    exit={{
                      opacity: 0,
                      scale: 0.94,
                      transition: { duration: 0.18, ease: 'easeOut' },
                    }}
                    className="relative z-10 w-full"
                  >
                    {/* Couple Monogram Crest */}
                    <div className="flex flex-col items-center text-center">
                      <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-champagne/55 bg-gradient-to-b from-white to-paper shadow-sm">
                        <span className="absolute inset-1.5 rounded-full border border-champagne/25" />
                        <span className="font-serif text-lg font-medium tracking-wider text-charcoal">
                          {weddingConfig.meta.monogram}
                        </span>
                      </div>

                      <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.3em] text-champagne-dark">
                        {weddingConfig.intro.eyebrow}
                      </p>

                      <h1 className="mt-2.5 flex flex-wrap items-baseline justify-center gap-x-2 font-script text-[clamp(1.6rem,6.2vw,2.15rem)] leading-[1.35] text-charcoal">
                        <span className="whitespace-nowrap">
                          {weddingConfig.couple.groom.shortName}
                        </span>
                        <span className="font-serif text-[0.72em] font-light italic text-champagne-dark">
                          &amp;
                        </span>
                        <span className="whitespace-nowrap">
                          {weddingConfig.couple.bride.shortName}
                        </span>
                      </h1>

                      <p className="mt-2 text-xs tracking-[0.2em] text-mocha">
                        {weddingConfig.hero.dateDisplaySolar}
                      </p>
                    </div>

                    {/* Minimal gold divider */}
                    <div className="my-6 flex items-center justify-center gap-2.5" aria-hidden="true">
                      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-mocha-border" />
                      <span className="h-1.5 w-1.5 rotate-45 bg-champagne/80" />
                      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-mocha-border" />
                    </div>

                    {/* Read-only Verified Guest Name Plaque (No editable input) */}
                    <div className="space-y-4">
                      <div className="relative rounded-xl border border-champagne/40 bg-gradient-to-b from-white/95 to-paper/70 px-4 py-4 text-center shadow-sm">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-1 rounded-lg border border-champagne/20"
                        />
                        <p className="relative z-10 text-[10px] font-medium uppercase tracking-[0.26em] text-champagne-dark">
                          Trân trọng kính mời
                        </p>
                        <p className="relative z-10 mt-1.5 font-serif text-xl font-medium tracking-wide text-charcoal sm:text-2xl">
                          {guest.name}
                        </p>
                        {sideBadgeLabel && (
                          <span className="relative z-10 mt-2 inline-block rounded-full border border-champagne/35 bg-ivory px-3 py-0.5 text-[10px] font-medium tracking-wider text-mocha">
                            {sideBadgeLabel}
                          </span>
                        )}
                      </div>

                      <motion.button
                        type="button"
                        onClick={onOpenInvitation}
                        disabled={stage !== 'INPUT'}
                        whileTap={stage === 'INPUT' ? { scale: 0.98 } : undefined}
                        className="group relative flex h-12 w-full items-center justify-center overflow-hidden rounded-xl bg-charcoal px-6 text-sm font-medium tracking-[0.14em] text-ivory shadow-card transition-all duration-300 hover:bg-charcoal-soft focus:outline-none focus:ring-2 focus:ring-champagne/50 focus:ring-offset-2 focus:ring-offset-ivory disabled:cursor-default"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl border border-champagne/40"
                        />

                        <AnimatePresence mode="wait" initial={false}>
                          {stage === 'INPUT' && (
                            <motion.span
                              key="btn-open"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.18 }}
                              className="flex items-center gap-2 uppercase"
                            >
                              <Sparkles className="h-4 w-4 text-champagne-light transition-transform duration-300 group-hover:rotate-12" />
                              <span>{weddingConfig.intro.openButtonText}</span>
                            </motion.span>
                          )}

                          {stage === 'VERIFYING' && !verifyingChecked && (
                            <motion.span
                              key="btn-loading"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.16 }}
                              className="flex items-center gap-2 text-champagne-light"
                            >
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>{weddingConfig.intro.verifyingText}</span>
                            </motion.span>
                          )}

                          {stage === 'VERIFYING' && verifyingChecked && (
                            <motion.span
                              key="btn-verified"
                              initial={{ opacity: 0, scale: 0.65 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className="flex items-center gap-2 text-champagne-light"
                            >
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-champagne/20">
                                <Check className="h-4 w-4 text-champagne-light" strokeWidth={2.5} />
                              </span>
                              <Heart className="h-4 w-4 fill-champagne-light text-champagne-light" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>
                    </div>

                    <p className="mt-4 text-center text-[11px] font-light text-mocha/80">
                      Chạm nút để mở thiệp cùng giai điệu ngày cưới
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}

        {/* STAGE 4: GREETING (2.2s) */}
        {isGreeting && guest && (
          <motion.div
            key="greeting-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -10, transition: { duration: 0.5 } }}
            transition={{ duration: 0.45 }}
            className="relative z-20 mx-auto flex max-w-xl flex-col items-center px-4 text-center"
          >
            {/* Handwritten Script Mask Reveal (clip-path left -> right + blur removal) */}
            <motion.p
              initial={{
                clipPath: 'inset(0 100% 0 0)',
                filter: 'blur(8px)',
                opacity: 0.25,
              }}
              animate={{
                clipPath: 'inset(0 0% 0 0)',
                filter: 'blur(0px)',
                opacity: 1,
              }}
              transition={{
                duration: 0.78,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="px-2 font-script text-5xl leading-[1.35] text-champagne-dark sm:text-6xl"
            >
              {weddingConfig.intro.greetingScript}
            </motion.p>

            {/* Delicate undulating SVG wave path (pathLength 0 -> 1) + golden central light orb */}
            <div className="relative my-5 flex h-10 w-64 items-center justify-center sm:w-80">
              <svg
                viewBox="0 0 320 36"
                fill="none"
                className="h-full w-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="greeting-wave-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#C5A059" stopOpacity="0.15" />
                    <stop offset="50%" stopColor="#C5A059" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#C5A059" stopOpacity="0.15" />
                  </linearGradient>
                  <radialGradient id="greeting-orb-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FFF5DC" stopOpacity="1" />
                    <stop offset="45%" stopColor="#DFC58C" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#C5A059" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <motion.path
                  d="M 10 18 C 56 6, 102 30, 160 18 C 218 6, 264 30, 310 18"
                  stroke="url(#greeting-wave-grad)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    duration: 0.75,
                    delay: 0.22,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />

                <motion.g
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.55, ease: 'easeOut' }}
                  style={{ transformOrigin: '160px 18px' }}
                >
                  <circle
                    cx="160"
                    cy="18"
                    r="11"
                    fill="url(#greeting-orb-glow)"
                    className="animate-soft-pulse"
                  />
                  <circle cx="160" cy="18" r="3" fill="#C5A059" />
                  <circle cx="160" cy="18" r="1.4" fill="#FFF9EA" />
                </motion.g>
              </svg>
            </div>

            {/* Verified Guest Name gliding smoothly upward */}
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: 0.58,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="font-serif text-3xl font-medium tracking-wide text-charcoal sm:text-4xl"
            >
              {guest.name}
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.82, ease: 'easeOut' }}
              className="mt-3 max-w-sm text-xs font-light tracking-wide text-mocha sm:text-sm"
            >
              {weddingConfig.intro.greetingSubline}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
