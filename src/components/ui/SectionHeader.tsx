import { motion } from 'framer-motion';

interface SectionHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  light?: boolean;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  light = false,
  className = '',
}: SectionHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`mx-auto max-w-2xl text-center ${className}`}
    >
      <p
        className={`text-[11px] font-medium uppercase tracking-[0.28em] sm:text-xs ${
          light ? 'text-champagne-light' : 'text-champagne-dark'
        }`}
      >
        {eyebrow}
      </p>

      <h2
        className={`mt-3 font-serif text-3xl font-medium leading-tight tracking-tight sm:text-4xl ${
          light ? 'text-ivory' : 'text-charcoal'
        }`}
      >
        {title}
      </h2>

      {/* Subtle gold hairline ornament */}
      <div className="mt-4 flex items-center justify-center gap-3" aria-hidden="true">
        <span
          className={`h-px w-10 sm:w-14 ${
            light ? 'bg-champagne-light/40' : 'bg-champagne/45'
          }`}
        />
        <span className="h-1.5 w-1.5 rotate-45 bg-champagne" />
        <span
          className={`h-px w-10 sm:w-14 ${
            light ? 'bg-champagne-light/40' : 'bg-champagne/45'
          }`}
        />
      </div>

      {subtitle && (
        <p
          className={`mt-4 text-sm font-light leading-relaxed sm:text-[15px] ${
            light ? 'text-ivory/80' : 'text-mocha'
          }`}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
