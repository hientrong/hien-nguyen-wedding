import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { emitModalLock } from '../../hooks/useSmoothScroll';
import { resolveAssetUrl } from '../../services/imagePreloadService';
import type { StoryMilestone } from '../../types/wedding';

interface StoryLightboxProps {
  milestone: StoryMilestone | null;
  onClose: () => void;
}

const slideVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 48 : -48,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -48 : 48,
    opacity: 0,
    scale: 0.98,
  }),
};

/**
 * Story Lightbox Toàn Màn Hình kiểu Instagram Story:
 * - Thanh tiến trình phân đoạn ở trên cùng + bộ đếm + tên chuyến đi + nút đóng X
 * - Vuốt trái/phải mượt bằng Framer Motion drag, bấm nửa trái/phải màn hình, hoặc phím mũi tên / Esc
 * - Tự động preload ảnh kế tiếp & ảnh trước đó để chuyển ảnh tức thì
 * - Dải thumbnail phía dưới cho phép nhảy nhanh đến bất kỳ ảnh nào
 */
export function StoryLightbox({ milestone, onClose }: StoryLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);

  const photos = milestone?.photos ?? [];
  const total = photos.length;
  const activePhoto = total > 0 ? photos[Math.min(currentIndex, total - 1)] : null;

  useEffect(() => {
    setCurrentIndex(0);
    setDirection(1);
  }, [milestone?.id]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (total <= 0) return;
      const clamped = Math.max(0, Math.min(nextIndex, total - 1));
      if (clamped === currentIndex) return;
      setDirection(clamped > currentIndex ? 1 : -1);
      setCurrentIndex(clamped);
    },
    [currentIndex, total]
  );

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Khóa cuộn nền & hỗ trợ phím mũi tên / Esc
  useEffect(() => {
    if (!milestone) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    emitModalLock(true);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') goNext();
      if (event.key === 'ArrowLeft') goPrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      emitModalLock(false);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [milestone, onClose, goNext, goPrev]);

  // Preload sẵn ảnh kế tiếp & ảnh trước đó để chuyển ảnh không bị khựng
  useEffect(() => {
    if (!milestone || total <= 1) return;

    const neighborIndices = [
      (currentIndex + 1) % total,
      (currentIndex - 1 + total) % total,
    ];

    neighborIndices.forEach((idx) => {
      const target = photos[idx];
      if (!target) return;
      const img = new Image();
      img.src = resolveAssetUrl(target.src);
    });
  }, [milestone, currentIndex, photos, total]);

  // Tự cuộn dải thumbnail đưa ảnh hiện tại về giữa
  useEffect(() => {
    if (!milestone) return;
    activeThumbRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [milestone, currentIndex]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const swipeThreshold = 52;
    const velocityThreshold = 320;

    if (info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold) {
      goNext();
    } else if (info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold) {
      goPrev();
    }
  };

  return (
    <AnimatePresence>
      {milestone && activePhoto && (
        <motion.div
          key="story-lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Album hành trình: ${milestone.title}`}
          className="fixed inset-0 z-50 flex flex-col bg-charcoal/95 text-ivory backdrop-blur-md"
        >
          {/* TOP BAR: Segmented Story Progress + Milestone Title + Close */}
          <div className="mx-auto w-full max-w-5xl shrink-0 px-4 pt-3.5 pb-2 sm:px-6 sm:pt-5">
            {/* Segmented Instagram-Story Progress Bar */}
            <div className="flex items-center gap-1">
              {photos.map((photo, idx) => {
                const isCompleted = idx < currentIndex;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    aria-label={`Xem ảnh ${idx + 1}`}
                    className="group relative flex h-3 flex-1 items-center focus:outline-none"
                  >
                    <span
                      className={`h-[3px] w-full rounded-full transition-all duration-300 ${
                        isCurrent
                          ? 'bg-champagne-light shadow-[0_0_8px_rgba(223,197,140,0.75)]'
                          : isCompleted
                            ? 'bg-champagne/80'
                            : 'bg-ivory/25 group-hover:bg-ivory/45'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Header Row */}
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-champagne-light">
                  <span>{milestone.year}</span>
                  <span className="text-ivory/35">•</span>
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{milestone.location}</span>
                  </span>
                </div>
                <h3 className="truncate font-serif text-lg font-medium text-ivory sm:text-xl">
                  {milestone.title}
                </h3>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <span className="rounded-full border border-champagne-light/40 bg-white/10 px-3 py-1 text-xs font-medium tabular-nums tracking-wider text-champagne-light">
                  {currentIndex + 1} / {total}
                </span>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng trình xem ảnh"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 bg-white/10 text-ivory transition-colors hover:border-champagne-light hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          {/* CENTER STAGE: Full Image + Swipe Gesture + Tap Left/Right Halves */}
          <div className="relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center overflow-hidden px-3 py-2 sm:px-14">
            {/* Tap Left / Right Invisible Zones (Mobile & Quick Click) */}
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Ảnh trước"
                  className="absolute inset-y-4 left-0 z-10 w-1/4 cursor-pointer bg-transparent focus:outline-none sm:w-1/5"
                />
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Ảnh tiếp theo"
                  className="absolute inset-y-4 right-0 z-10 w-1/4 cursor-pointer bg-transparent focus:outline-none sm:w-1/5"
                />
              </>
            )}

            {/* Desktop Prev / Next Floating Controls */}
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Ảnh trước"
                  className="absolute left-3 z-20 hidden h-11 w-11 items-center justify-center rounded-full border border-ivory/25 bg-charcoal/70 text-ivory backdrop-blur-sm transition-colors hover:border-champagne-light hover:bg-charcoal sm:flex"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Ảnh tiếp theo"
                  className="absolute right-3 z-20 hidden h-11 w-11 items-center justify-center rounded-full border border-ivory/25 bg-charcoal/70 text-ivory backdrop-blur-sm transition-colors hover:border-champagne-light hover:bg-charcoal sm:flex"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            {/* Swipeable Full-Resolution Photo */}
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={activePhoto.id}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                drag={total > 1 ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                onDragEnd={handleDragEnd}
                className="relative z-10 flex max-h-full max-w-full cursor-grab items-center justify-center active:cursor-grabbing"
              >
                <img
                  src={resolveAssetUrl(activePhoto.src)}
                  alt={activePhoto.caption}
                  width={activePhoto.width}
                  height={activePhoto.height}
                  draggable={false}
                  className="max-h-[62dvh] w-auto max-w-[92vw] rounded-2xl border border-champagne-light/25 object-contain shadow-luxury sm:max-h-[66dvh] sm:max-w-[78vw]"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* BOTTOM BAR: Caption + Horizontal Quick-Jump Thumbnail Strip */}
          <div className="mx-auto w-full max-w-5xl shrink-0 px-4 pt-2 pb-safe sm:px-6">
            <p className="text-center font-serif text-sm text-ivory/95 sm:text-base">
              {activePhoto.caption}
            </p>

            {total > 1 && (
              <div
                data-lenis-prevent
                className="mt-3 flex items-center justify-start gap-2 overflow-x-auto pb-1 sm:justify-center"
              >
                {photos.map((photo, idx) => {
                  const isActive = idx === currentIndex;
                  return (
                    <button
                      key={photo.id}
                      ref={isActive ? activeThumbRef : null}
                      type="button"
                      onClick={() => goToIndex(idx)}
                      aria-label={`Nhảy tới ảnh ${idx + 1}: ${photo.caption}`}
                      className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all sm:h-14 sm:w-14 ${
                        isActive
                          ? 'scale-105 border-champagne-light opacity-100 shadow-gold'
                          : 'border-transparent opacity-50 hover:opacity-85'
                      }`}
                    >
                      <img
                        src={resolveAssetUrl(photo.thumb)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
