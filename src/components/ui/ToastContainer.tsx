import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info } from 'lucide-react';
import type { ToastMessage } from '../../types/wedding';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-safe z-[100] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-full border border-champagne/35 bg-charcoal/95 px-4 py-2.5 text-xs font-medium text-ivory shadow-luxury backdrop-blur-md sm:text-sm"
          >
            {toast.variant === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-champagne-light" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-champagne-light" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
