import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import type { PersonInfo } from '../../types/wedding';
import { SectionHeader } from '../ui/SectionHeader';
import { SectionStage } from '../ui/SectionStage';
import { WeddingImage } from '../ui/WeddingImage';

function PersonCard({ person, delay = 0 }: { person: PersonInfo; delay?: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
      className="group flex flex-col items-center overflow-hidden rounded-2xl border border-mocha-border bg-white/85 p-5 shadow-card backdrop-blur-sm sm:p-6"
    >
      {/* Compact Arched Portrait — fits comfortably inside 1 desktop/tablet viewport */}
      <div className="relative w-full max-w-[235px] overflow-hidden rounded-t-[6.5rem] rounded-b-xl border border-champagne/35 bg-paper sm:max-w-[245px]">
        <div className="aspect-[3/4] w-full overflow-hidden">
          <WeddingImage
            src={person.photo}
            alt={`${person.roleLabel} ${person.fullName}`}
            hint={person.photoHint}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        </div>
        <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-full border border-champagne/40 bg-ivory/90 px-3.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.22em] text-champagne-dark backdrop-blur-sm">
          {person.roleLabel}
        </span>
      </div>

      {/* Identity & Family Info */}
      <div className="mt-4 flex w-full flex-1 flex-col text-center">
        <h3 className="font-serif text-2xl font-medium text-charcoal">
          {person.fullName}
        </h3>

        <div className="mt-2.5 rounded-xl bg-ivory/90 px-4 py-2.5 text-xs leading-relaxed text-mocha">
          <p className="font-semibold uppercase tracking-[0.2em] text-champagne-dark">
            {person.familyLabel}
          </p>
          <p className="mt-0.5 text-charcoal/90">
            {person.fatherName}
          </p>
          <p className="mt-0.5 text-charcoal/90">
            &amp;
          </p>
          <p className="mt-0.5 text-charcoal/90">
            {person.motherName}
          </p>
          <p className="text-[11px] text-mocha/85">{person.familyAddress}</p>
        </div>

        <p className="mt-3 text-xs font-light leading-relaxed text-mocha sm:text-[13px]">
          {person.bio}
        </p>
      </div>
    </motion.article>
  );
}

export function CoupleSection() {
  const { couple } = weddingConfig;

  return (
    <SectionStage id="couple" className="bg-ivory">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <SectionHeader
          eyebrow={couple.sectionEyebrow}
          title={couple.sectionTitle}
          subtitle={couple.introQuote}
        />

        <div className="relative mt-8 grid grid-cols-1 gap-6 md:mt-10 md:grid-cols-2 md:gap-8">
          <PersonCard person={couple.groom} delay={0.05} />
          <PersonCard person={couple.bride} delay={0.14} />

          {/* Floating center heart emblem on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 hidden h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-champagne/45 bg-ivory text-champagne shadow-card md:flex"
          >
            <Heart className="h-[18px] w-[18px] fill-champagne/25 text-champagne" />
          </div>
        </div>
      </div>
    </SectionStage>
  );
}
