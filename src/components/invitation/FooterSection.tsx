import { motion } from 'framer-motion';
import { Heart, RotateCcw } from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';

interface FooterSectionProps {
  onReplayIntro: () => void;
}

export function FooterSection({ onReplayIntro }: FooterSectionProps) {
  return (
    <footer
      id="footer"
      data-snap-section
      className="relative overflow-hidden border-t border-mocha-border bg-charcoal px-5 py-16 text-center text-ivory sm:py-20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(197,160,89,0.16)_0%,transparent_60%)]"
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7 }}
        className="relative z-10 mx-auto flex max-w-lg flex-col items-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-champagne-light/45 bg-white/5 font-serif text-sm tracking-widest text-champagne-light">
          {weddingConfig.meta.monogramCompact}
        </div>

        <p className="mt-5 font-script text-5xl text-champagne-light sm:text-6xl">
          {weddingConfig.footer.thankYouScript}
        </p>

        <p className="mt-4 text-sm font-light leading-relaxed text-ivory/80">
          {weddingConfig.footer.message}
        </p>

        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2 font-serif text-base tracking-[0.14em] text-ivory">
          <span className="whitespace-nowrap">{weddingConfig.couple.groom.shortName}</span>
          <span className="text-champagne-light">&amp;</span>
          <span className="whitespace-nowrap">{weddingConfig.couple.bride.shortName}</span>
        </p>
        <p className="mt-1 text-xs tracking-[0.22em] text-champagne-light/80">
          {weddingConfig.meta.hashtag}
        </p>

        <button
          type="button"
          onClick={onReplayIntro}
          className="mt-8 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-champagne-light/40 bg-white/5 px-5 py-2 text-xs font-medium tracking-wider text-ivory/90 transition-all hover:border-champagne-light hover:bg-white/10 active:scale-[0.98]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-champagne-light" />
          <span>{weddingConfig.footer.replayButtonText}</span>
        </button>

        <div className="mt-10 flex items-center gap-1.5 text-[11px] font-light text-ivory/45">
          <span>Made with</span>
          <Heart className="h-3 w-3 fill-champagne-light text-champagne-light" />
          <span>{weddingConfig.hero.dateDisplaySolar}</span>
        </div>
      </motion.div>
    </footer>
  );
}
