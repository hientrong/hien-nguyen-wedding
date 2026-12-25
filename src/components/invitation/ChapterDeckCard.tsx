import { motion } from 'framer-motion';
import { ArrowUpRight, Images, MapPin } from 'lucide-react';
import { resolveAssetUrl } from '../../services/imagePreloadService';
import type { StoryMilestone } from '../../types/wedding';

interface ChapterDeckCardProps {
  milestone: StoryMilestone;
  index: number;
  onSelect: (milestone: StoryMilestone) => void;
}

/**
 * Thẻ Cột mốc / Chuyến đi với hiệu ứng Chồng 3 ảnh Polaroid xếp xòe:
 * - Ảnh chính ở giữa, 2 ảnh phụ nghiêng -6deg và +6deg phía sau (xòe rộng hơn khi hover/chạm)
 * - Dùng ảnh `thumb` với `loading="lazy"` và chuẩn hóa qua `import.meta.env.BASE_URL`
 */
export function ChapterDeckCard({
  milestone,
  index,
  onSelect,
}: ChapterDeckCardProps) {
  const thumbs = milestone.coverThumbs;
  const centerThumb = thumbs[0] ?? milestone.photos[0]?.thumb ?? '';
  const leftThumb = thumbs[1] ?? '';
  const rightThumb = thumbs[2] ?? '';

  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.48,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onSelect(milestone)}
      className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-mocha-border bg-white/90 p-5 text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-champagne/75 hover:shadow-luxury focus:outline-none focus:ring-2 focus:ring-champagne active:scale-[0.99]"
    >
      {/* Top Year + Photo Count Badge */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-champagne-dark">
          <span>{milestone.year}</span>
          <span className="text-mocha/45">•</span>
          <span className="inline-flex items-center gap-1 text-mocha">
            <MapPin className="h-3 w-3 text-champagne-dark/80" />
            {milestone.location}
          </span>
        </span>

        <span className="inline-flex items-center gap-1 rounded-full border border-champagne/40 bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-champagne-dark">
          <Images className="h-3 w-3" />
          <span>{milestone.photoCount} ảnh</span>
        </span>
      </div>

      {/* Fanned Polaroid Stack Stage */}
      <div className="relative mx-auto my-5 flex h-52 w-full max-w-[270px] items-center justify-center sm:h-56">
        {/* Back-Left Polaroid (-6deg -> fans to -12deg on hover) */}
        {leftThumb && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-1/2 h-44 w-36 -translate-x-[68%] -rotate-6 rounded-lg border border-mocha-border/80 bg-white p-1.5 pb-4 shadow-md transition-transform duration-500 ease-out group-hover:-translate-x-[82%] group-hover:-translate-y-1 group-hover:-rotate-12 sm:h-48 sm:w-40"
          >
            <div className="h-full w-full overflow-hidden rounded bg-paper">
              <img
                src={resolveAssetUrl(leftThumb)}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}

        {/* Back-Right Polaroid (+6deg -> fans to +12deg on hover) */}
        {rightThumb && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-1/2 h-44 w-36 -translate-x-[32%] rotate-6 rounded-lg border border-mocha-border/80 bg-white p-1.5 pb-4 shadow-md transition-transform duration-500 ease-out group-hover:-translate-x-[18%] group-hover:-translate-y-1 group-hover:rotate-12 sm:h-48 sm:w-40"
          >
            <div className="h-full w-full overflow-hidden rounded bg-paper">
              <img
                src={resolveAssetUrl(rightThumb)}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}

        {/* Center Main Polaroid */}
        <div className="relative z-10 h-48 w-40 rounded-lg border border-champagne/40 bg-white p-1.5 pb-5 shadow-luxury transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-[1.03] sm:h-52 sm:w-44">
          <div className="h-full w-full overflow-hidden rounded bg-paper">
            {centerThumb && (
              <img
                src={resolveAssetUrl(centerThumb)}
                alt={milestone.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Milestone Details */}
      <div className="mt-auto flex items-end justify-between gap-3 border-t border-mocha-border/60 pt-3.5">
        <div className="min-w-0">
          <h3 className="truncate font-serif text-lg font-medium text-charcoal transition-colors group-hover:text-champagne-dark sm:text-xl">
            {milestone.title}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-xs font-light text-mocha">
            {milestone.subtitle}
          </p>
        </div>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-mocha-border bg-ivory text-mocha transition-all duration-300 group-hover:border-champagne group-hover:bg-champagne group-hover:text-ivory">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </motion.button>
  );
}
