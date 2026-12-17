import { type ReactNode } from 'react';
import { motion } from 'framer-motion';

interface SectionStageProps {
  id: string;
  children: ReactNode;
  className?: string;
}

/**
 * Khung bao section chuẩn chiều cao viewport (min-h-dvh) với chuyển động
 * xuất hiện mượt (GPU-only transform + opacity) khi cuộn qua giữa các phần.
 */
export function SectionStage({ id, children, className = '' }: SectionStageProps) {
  return (
    <section
      id={id}
      data-snap-section
      className={`relative flex min-h-dvh w-full flex-col justify-center overflow-x-clip py-14 sm:py-16 lg:py-12 ${className}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.99 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        className="w-full"
      >
        {children}
      </motion.div>
    </section>
  );
}
