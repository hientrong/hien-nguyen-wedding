import {
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'framer-motion';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  X,
} from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import { emitModalLock } from '../../hooks/useSmoothScroll';
import type { GalleryPhoto } from '../../types/wedding';
import { SectionStage } from '../ui/SectionStage';
import { WeddingImage } from '../ui/WeddingImage';

const PHOTOS_PER_SPREAD = 4;
const FLIP_DURATION_SEC = 0.94;
const FLIP_EASE: [number, number, number, number] = [0.34, 0.06, 0.16, 1];

interface SpreadItem {
  photo: GalleryPhoto;
  globalIndex: number;
}

interface FlipState {
  direction: 'next' | 'prev';
  fromSpread: number;
  toSpread: number;
}

const mobilePageVariants = {
  enter: (dir: 1 | -1) => ({
    rotateY: dir > 0 ? 78 : -78,
    scale: 0.97,
    opacity: 0.25,
  }),
  center: {
    rotateY: 0,
    scale: 1,
    opacity: 1,
  },
  exit: (dir: 1 | -1) => ({
    rotateY: dir > 0 ? -84 : 84,
    scale: 0.97,
    opacity: 0.2,
  }),
};

interface BookPageHalfProps {
  items: SpreadItem[];
  pageNumber: number;
  side: 'left' | 'right';
  interactive?: boolean;
  onSelectPhoto?: (globalIndex: number) => void;
  onCornerFlip?: () => void;
  canCornerFlip?: boolean;
}

/**
 * Nửa trang sách cỡ lớn (Trái hoặc Phải) hiển thị 2 ảnh chiếm gần trọn chiều cao trang sách,
 * kết hợp lại tạo thành trang mở đôi 4 ảnh sắc nét, to rõ gần hết màn hình.
 */
function BookPageHalf({
  items,
  pageNumber,
  side,
  interactive = true,
  onSelectPhoto,
  onCornerFlip,
  canCornerFlip = false,
}: BookPageHalfProps) {
  const isLeft = side === 'left';

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-b from-[#FFFDF9] via-[#FAF7F1] to-[#F3EDE2] p-3.5 sm:p-4 lg:p-5 ${
        isLeft
          ? 'rounded-l-xl border-y border-l border-mocha-border/90 pr-4 lg:pr-6'
          : 'rounded-r-xl border-y border-r border-mocha-border/90 pl-4 lg:pl-6'
      }`}
    >
      {/* Realistic deep spine gutter curvature shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 z-10 w-14 ${
          isLeft
            ? 'right-0 bg-gradient-to-l from-charcoal/[0.15] via-charcoal/[0.045] to-transparent'
            : 'left-0 bg-gradient-to-r from-charcoal/[0.15] via-charcoal/[0.045] to-transparent'
        }`}
      />

      {/* Subtle warm inner stationery rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-lg border border-champagne/20"
      />

      {/* Compact Page Header */}
      <div className="relative z-10 flex items-center justify-between px-1 text-[10px] uppercase tracking-[0.26em] text-mocha/75">
        <span>{isLeft ? weddingConfig.meta.monogram : 'Pre-Wedding Album'}</span>
        <span className="font-serif text-xs tracking-widest text-champagne-dark">
          {String(pageNumber).padStart(2, '0')}
        </span>
      </div>

      {/* 2 Large Full-Height Fine-Art Photo Plates */}
      <div className="relative z-10 my-2.5 grid min-h-0 flex-1 grid-cols-2 gap-3 lg:my-3 lg:gap-4">
        {items.map(({ photo, globalIndex }) => (
          <button
            key={photo.id}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onSelectPhoto?.(globalIndex)}
            className={`group relative flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-mocha-border/85 bg-white p-1.5 text-left shadow-sm transition-all duration-300 ${
              interactive
                ? 'cursor-pointer hover:border-champagne/80 hover:shadow-card focus:outline-none focus:ring-2 focus:ring-champagne'
                : 'pointer-events-none'
            }`}
          >
            <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-lg bg-paper">
              <WeddingImage
                src={photo.src}
                alt={photo.alt}
                hint={photo.sizeHint}
                className="pointer-events-none h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.035]"
              />

              {interactive && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <span className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-ivory/45 bg-charcoal/65 text-ivory opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:scale-105 group-hover:opacity-100">
                    <Expand className="h-3.5 w-3.5" />
                  </span>
                </>
              )}
            </div>

            <p className="mt-1.5 line-clamp-1 shrink-0 px-1 text-center font-serif text-[11px] text-mocha lg:text-xs">
              {photo.caption}
            </p>
          </button>
        ))}

        {/* Graceful ornament if last spread has < 2 photos on this half */}
        {items.length < 2 && (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-champagne/40 bg-ivory/60 px-6 text-center">
            <Heart className="h-6 w-6 text-champagne/70" />
            <p className="mt-3 font-script text-3xl text-champagne-dark">
              {weddingConfig.couple.groom.shortName} &amp;{' '}
              {weddingConfig.couple.bride.shortName}
            </p>
            <p className="mt-1 text-xs font-light text-mocha">
              {weddingConfig.hero.dateDisplaySolar}
            </p>
          </div>
        )}
      </div>

      {/* Compact Footer & Tactile Flip Trigger */}
      <div className="relative z-10 flex items-center justify-between px-1 text-[10px] tracking-[0.2em] text-mocha/65">
        <span>{weddingConfig.hero.dateDisplaySolar}</span>
        {interactive && canCornerFlip && onCornerFlip && (
          <button
            type="button"
            onClick={onCornerFlip}
            aria-label={isLeft ? 'Lật về trang trước' : 'Lật sang trang sau'}
            className="inline-flex items-center gap-1 rounded-full border border-champagne/45 bg-ivory/95 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-champagne-dark transition-colors hover:border-champagne hover:bg-champagne hover:text-ivory"
          >
            {isLeft ? (
              <>
                <ChevronLeft className="h-3 w-3" />
                <span>Trang trước</span>
              </>
            ) : (
              <>
                <span>Lật trang</span>
                <ChevronRight className="h-3 w-3" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Realistic interactive corner curl dog-ear affordance */}
      {interactive && canCornerFlip && onCornerFlip && (
        <button
          type="button"
          onClick={onCornerFlip}
          aria-label={isLeft ? 'Góc lật về trang trước' : 'Góc lật sang trang sau'}
          className={`group/curl absolute bottom-0 z-20 h-11 w-11 transition-all duration-300 hover:h-14 hover:w-14 ${
            isLeft
              ? 'left-0 rounded-tr-2xl bg-gradient-to-tr from-[#DDD2C0] via-[#EFE7DA] to-transparent shadow-[3px_-3px_10px_rgba(44,38,35,0.12)]'
              : 'right-0 rounded-tl-2xl bg-gradient-to-tl from-[#DDD2C0] via-[#EFE7DA] to-transparent shadow-[-3px_-3px_10px_rgba(44,38,35,0.12)]'
          }`}
        />
      )}
    </div>
  );
}

interface TurningLeafOverlayProps {
  flipState: FlipState;
  spreads: SpreadItem[][];
  onComplete: () => void;
}

/**
 * Tờ giấy 3D lật thật điều khiển bởi 1 MotionValue duy nhất (0 -> 1 trên GPU):
 * - Góc xoay rotateY mượt (0 -> ±180°) kèm nâng nhẹ độ nổi ở đỉnh cung (scale 1 -> 1.018 -> 1)
 * - Ánh sáng lướt theo độ cong giấy + đổ bóng động lên trang bên dưới khi nhấc & hạ trang
 */
function TurningLeafOverlay({
  flipState,
  spreads,
  onComplete,
}: TurningLeafOverlayProps) {
  const isNext = flipState.direction === 'next';
  const progress = useMotionValue(0);

  const rotateY = useTransform(progress, [0, 1], [0, isNext ? -180 : 180]);
  const liftScale = useTransform(progress, [0, 0.5, 1], [1, 1.018, 1]);

  // Dynamic paper shading on front face (0 -> 0.5) & back face (0.5 -> 1)
  const frontShadeOpacity = useTransform(progress, [0, 0.25, 0.5], [0, 0.12, 0.34]);
  const frontGlossOpacity = useTransform(progress, [0, 0.22, 0.48], [0, 0.28, 0]);
  const backShadeOpacity = useTransform(progress, [0.5, 0.78, 1], [0.34, 0.1, 0]);
  const backGlossOpacity = useTransform(progress, [0.52, 0.76, 1], [0, 0.24, 0]);

  // Dynamic cast shadows on the static pages underneath (lifting + landing)
  const revealedUnderShadow = useTransform(progress, [0, 0.2, 0.58], [0.42, 0.24, 0]);
  const landingUnderShadow = useTransform(progress, [0.44, 0.8, 1], [0, 0.3, 0]);

  useEffect(() => {
    progress.set(0);
    const controls = animate(progress, 1, {
      duration: FLIP_DURATION_SEC,
      ease: FLIP_EASE,
      onComplete,
    });
    return () => controls.stop();
  }, [progress, flipState, onComplete]);

  return (
    <>
      {/* Cast shadow retreating on the newly uncovered side */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: revealedUnderShadow }}
        className={`pointer-events-none absolute top-0 bottom-0 z-20 w-1/2 ${
          isNext
            ? 'right-0 rounded-r-xl bg-gradient-to-r from-charcoal/55 via-charcoal/20 to-transparent'
            : 'left-0 rounded-l-xl bg-gradient-to-l from-charcoal/55 via-charcoal/20 to-transparent'
        }`}
      />

      {/* Cast shadow softly approaching the receiving side before landing */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: landingUnderShadow }}
        className={`pointer-events-none absolute top-0 bottom-0 z-20 w-1/2 ${
          isNext
            ? 'left-0 rounded-l-xl bg-gradient-to-l from-charcoal/50 via-charcoal/18 to-transparent'
            : 'right-0 rounded-r-xl bg-gradient-to-r from-charcoal/50 via-charcoal/18 to-transparent'
        }`}
      />

      {/* 3D Dual-Faced Turning Sheet */}
      <motion.div
        style={{
          rotateY,
          scale: liftScale,
          transformOrigin: isNext ? 'left center' : 'right center',
          willChange: 'transform',
        }}
        className={`book-preserve-3d pointer-events-none absolute top-0 bottom-0 z-40 w-1/2 ${
          isNext ? 'left-1/2' : 'left-0'
        }`}
      >
        {/* Front Face (0deg -> 90deg) */}
        <div className="book-backface-hidden absolute inset-0 overflow-hidden rounded-xl shadow-[0_18px_42px_rgba(44,38,35,0.26)]">
          {isNext ? (
            <BookPageHalf
              items={(spreads[flipState.fromSpread] ?? []).slice(2, 4)}
              pageNumber={flipState.fromSpread * 2 + 2}
              side="right"
              interactive={false}
            />
          ) : (
            <BookPageHalf
              items={(spreads[flipState.fromSpread] ?? []).slice(0, 2)}
              pageNumber={flipState.fromSpread * 2 + 1}
              side="left"
              interactive={false}
            />
          )}

          {/* Curved paper specular highlight + folding shade */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: frontGlossOpacity }}
            className={`pointer-events-none absolute inset-0 ${
              isNext
                ? 'bg-gradient-to-l from-white/70 via-white/15 to-transparent'
                : 'bg-gradient-to-r from-white/70 via-white/15 to-transparent'
            }`}
          />
          <motion.div
            aria-hidden="true"
            style={{ opacity: frontShadeOpacity }}
            className="pointer-events-none absolute inset-0 bg-charcoal"
          />
        </div>

        {/* Back Face (90deg -> 180deg) */}
        <div
          style={{ transform: 'rotateY(180deg)' }}
          className="book-backface-hidden absolute inset-0 overflow-hidden rounded-xl shadow-[0_18px_42px_rgba(44,38,35,0.26)]"
        >
          {isNext ? (
            <BookPageHalf
              items={(spreads[flipState.toSpread] ?? []).slice(0, 2)}
              pageNumber={flipState.toSpread * 2 + 1}
              side="left"
              interactive={false}
            />
          ) : (
            <BookPageHalf
              items={(spreads[flipState.toSpread] ?? []).slice(2, 4)}
              pageNumber={flipState.toSpread * 2 + 2}
              side="right"
              interactive={false}
            />
          )}

          <motion.div
            aria-hidden="true"
            style={{ opacity: backGlossOpacity }}
            className={`pointer-events-none absolute inset-0 ${
              isNext
                ? 'bg-gradient-to-r from-white/65 via-white/15 to-transparent'
                : 'bg-gradient-to-l from-white/65 via-white/15 to-transparent'
            }`}
          />
          <motion.div
            aria-hidden="true"
            style={{ opacity: backShadeOpacity }}
            className="pointer-events-none absolute inset-0 bg-charcoal"
          />
        </div>
      </motion.div>
    </>
  );
}

export function PhotoGallerySection() {
  const { gallery } = weddingConfig;
  const photos = gallery.photos;

  // Chia album thành từng trang mở gồm đúng 4 ảnh / lần xem
  const spreads = useMemo<SpreadItem[][]>(() => {
    const groups: SpreadItem[][] = [];
    for (let i = 0; i < photos.length; i += PHOTOS_PER_SPREAD) {
      groups.push(
        photos.slice(i, i + PHOTOS_PER_SPREAD).map((photo, offset) => ({
          photo,
          globalIndex: i + offset,
        }))
      );
    }
    return groups;
  }, [photos]);

  const totalSpreads = spreads.length;
  const [currentSpread, setCurrentSpread] = useState(0);
  const [flipState, setFlipState] = useState<FlipState | null>(null);
  const [mobileDirection, setMobileDirection] = useState<1 | -1>(1);
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragFlipRef = useRef(false);

  const handleSelectPhoto = useCallback((globalIndex: number) => {
    if (didDragFlipRef.current) return;
    setActiveLightboxIndex(globalIndex);
  }, []);

  const canGoPrev = currentSpread > 0 && flipState === null;
  const canGoNext = currentSpread < totalSpreads - 1 && flipState === null;

  const triggerFlip = useCallback(
    (direction: 'next' | 'prev') => {
      if (flipState !== null) return;
      const target =
        direction === 'next' ? currentSpread + 1 : currentSpread - 1;
      if (target < 0 || target >= totalSpreads) return;

      setMobileDirection(direction === 'next' ? 1 : -1);

      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setCurrentSpread(target);
        return;
      }

      setFlipState({
        direction,
        fromSpread: currentSpread,
        toSpread: target,
      });
    },
    [currentSpread, flipState, totalSpreads]
  );

  const jumpToSpread = useCallback(
    (target: number) => {
      if (flipState !== null || target === currentSpread) return;
      if (target < 0 || target >= totalSpreads) return;

      const direction: 'next' | 'prev' = target > currentSpread ? 'next' : 'prev';
      setMobileDirection(direction === 'next' ? 1 : -1);

      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setCurrentSpread(target);
        return;
      }

      setFlipState({
        direction,
        fromSpread: currentSpread,
        toSpread: target,
      });
    },
    [currentSpread, flipState, totalSpreads]
  );

  const completeDesktopFlip = useCallback(() => {
    setFlipState((prev) => {
      if (prev) {
        setCurrentSpread(prev.toSpread);
      }
      return null;
    });
  }, []);

  // Unified pointer/touch swipe-to-flip on both Desktop mouse drag and Mobile touch
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    dragStartRef.current = null;

    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0 && currentSpread < totalSpreads - 1) {
        didDragFlipRef.current = true;
        window.setTimeout(() => {
          didDragFlipRef.current = false;
        }, 120);
        triggerFlip('next');
      } else if (dx > 0 && currentSpread > 0) {
        didDragFlipRef.current = true;
        window.setTimeout(() => {
          didDragFlipRef.current = false;
        }, 120);
        triggerFlip('prev');
      }
    }
  };

  // Lightbox Controls
  const closeLightbox = useCallback(() => setActiveLightboxIndex(null), []);

  const showPrevPhoto = useCallback(() => {
    setActiveLightboxIndex((prev) =>
      prev === null ? null : (prev - 1 + photos.length) % photos.length
    );
  }, [photos.length]);

  const showNextPhoto = useCallback(() => {
    setActiveLightboxIndex((prev) =>
      prev === null ? null : (prev + 1) % photos.length
    );
  }, [photos.length]);

  useEffect(() => {
    if (activeLightboxIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    emitModalLock(true);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowLeft') showPrevPhoto();
      if (event.key === 'ArrowRight') showNextPhoto();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      emitModalLock(false);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeLightboxIndex, closeLightbox, showPrevPhoto, showNextPhoto]);

  const activePhoto =
    activeLightboxIndex !== null ? photos[activeLightboxIndex] : null;

  const staticLeftSpread =
    flipState?.direction === 'prev' ? flipState.toSpread : currentSpread;
  const staticRightSpread =
    flipState?.direction === 'next' ? flipState.toSpread : currentSpread;

  const leftItems = (spreads[staticLeftSpread] ?? []).slice(0, 2);
  const rightItems = (spreads[staticRightSpread] ?? []).slice(2, 4);
  const mobileItems = spreads[currentSpread] ?? [];

  return (
    <SectionStage
      id="gallery"
      className="bg-ivory !py-6 sm:!py-7 lg:!py-5"
    >
      <div className="mx-auto flex w-full max-w-[1540px] flex-col px-3 sm:px-6 lg:px-10 xl:px-14">
        {/* Compact Luxury Header to maximize photobook viewport area */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-champagne/45" />
            <p className="text-[10px] font-medium uppercase tracking-[0.3em] text-champagne-dark sm:text-[11px]">
              {gallery.eyebrow}
            </p>
            <span className="h-px w-8 bg-champagne/45" />
          </div>
          <h2 className="mt-1.5 font-serif text-2xl font-medium tracking-tight text-charcoal sm:text-3xl lg:text-[2.15rem]">
            {gallery.title}
          </h2>
        </div>

        {/* ================================================================ */}
        {/* DESKTOP & TABLET (md+): NEAR FULL-SCREEN 3D HARDCOVER PHOTOBOOK  */}
        {/* ================================================================ */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragStartRef.current = null;
          }}
          className="mt-4 hidden select-none md:block"
        >
          {/* Hardcover outer casing with deep tactile paper-stack edges */}
          <div className="relative mx-auto w-full rounded-[22px] bg-gradient-to-b from-[#453A33] to-[#2F2722] p-2.5 shadow-[0_32px_70px_-24px_rgba(44,38,35,0.45)] ring-1 ring-champagne/40 lg:p-3">
            {/* Multi-layered paper thickness stack on both outer edges */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 left-1.5 w-2.5 rounded-l bg-gradient-to-r from-[#D7CBB8] via-[#F4ECE0] to-[#E4DACB]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 right-1.5 w-2.5 rounded-r bg-gradient-to-l from-[#D7CBB8] via-[#F4ECE0] to-[#E4DACB]"
            />

            {/* Full-Viewport Proportioned 3D Book Canvas */}
            <div className="book-perspective relative h-[calc(100dvh-175px)] min-h-[470px] max-h-[820px] w-full">
              {/* Static Base Spread (Left 2 photos + Right 2 photos = 4 photos) */}
              <div className="grid h-full w-full grid-cols-2">
                <BookPageHalf
                  items={leftItems}
                  pageNumber={staticLeftSpread * 2 + 1}
                  side="left"
                  interactive={flipState === null}
                  onSelectPhoto={handleSelectPhoto}
                  canCornerFlip={canGoPrev}
                  onCornerFlip={() => triggerFlip('prev')}
                />
                <BookPageHalf
                  items={rightItems}
                  pageNumber={staticRightSpread * 2 + 2}
                  side="right"
                  interactive={flipState === null}
                  onSelectPhoto={handleSelectPhoto}
                  canCornerFlip={canGoNext}
                  onCornerFlip={() => triggerFlip('next')}
                />
              </div>

              {/* Center Book Binding Spine & Champagne Silk Ribbon */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-[2px] -translate-x-1/2 bg-charcoal/25 shadow-[0_0_20px_rgba(44,38,35,0.35)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 z-30 h-9 w-3 -translate-x-1/2 rounded-b-sm bg-gradient-to-b from-champagne-light via-champagne to-champagne-dark shadow-md"
              />

              {/* Physics-driven 3D Turning Page Leaf with Cast Shadows & Gloss */}
              {flipState && (
                <TurningLeafOverlay
                  flipState={flipState}
                  spreads={spreads}
                  onComplete={completeDesktopFlip}
                />
              )}
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* MOBILE (< md): LARGE NEAR FULL-SCREEN 2x2 FLIPPING ALBUM SHEET   */}
        {/* ================================================================ */}
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragStartRef.current = null;
          }}
          className="book-perspective mt-3.5 select-none md:hidden"
        >
          <div className="relative rounded-2xl bg-[#3D332D] p-2 shadow-luxury ring-1 ring-champagne/40">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-3 right-1 w-1.5 rounded-r bg-gradient-to-l from-[#DDD3C3] to-[#F4EEE4]"
            />

            <AnimatePresence mode="wait" custom={mobileDirection} initial={false}>
              <motion.div
                key={`mobile-spread-${currentSpread}`}
                custom={mobileDirection}
                variants={mobilePageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.56, ease: FLIP_EASE }}
                style={{ transformOrigin: 'left center', willChange: 'transform' }}
                className="relative flex h-[calc(100dvh-185px)] min-h-[470px] max-h-[680px] flex-col overflow-hidden rounded-xl border border-mocha-border bg-gradient-to-b from-[#FFFDF9] to-[#F4EFE6] p-3 pl-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-charcoal/14 to-transparent"
                />

                <div className="relative z-10 mb-2 flex shrink-0 items-center justify-between text-[10px] uppercase tracking-[0.22em] text-mocha/80">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-champagne-dark" />
                    <span>
                      Trang {currentSpread + 1} / {totalSpreads}
                    </span>
                  </span>
                  <span className="font-serif text-champagne-dark">
                    {weddingConfig.meta.monogram}
                  </span>
                </div>

                {/* Full-height 2x2 Grid showing 4 large crisp photos */}
                <div className="relative z-10 grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2.5">
                  {mobileItems.map(({ photo, globalIndex }) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => handleSelectPhoto(globalIndex)}
                      className="group relative flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-mocha-border/80 bg-white p-1 text-left shadow-sm active:scale-[0.98]"
                    >
                      <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-lg bg-paper">
                        <WeddingImage
                          src={photo.src}
                          alt={photo.alt}
                          hint={photo.sizeHint}
                          className="pointer-events-none h-full w-full object-cover object-center"
                        />
                        <span className="absolute right-1.5 bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-charcoal/55 text-ivory backdrop-blur-sm">
                          <Expand className="h-3 w-3" />
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 shrink-0 px-1 text-center font-serif text-[10px] text-mocha">
                        {photo.caption}
                      </p>
                    </button>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* ================================================================ */}
        {/* COMPACT BOOK PAGINATION CONTROLS                                 */}
        {/* ================================================================ */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => triggerFlip('prev')}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-mocha-border bg-white px-4 text-xs font-medium tracking-wider text-charcoal shadow-sm transition-all hover:border-champagne hover:text-champagne-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Trang trước</span>
          </button>

          <div
            className="flex items-center gap-2"
            role="tablist"
            aria-label="Chọn trang album"
          >
            {spreads.map((_, idx) => {
              const active = idx === currentSpread;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Trang sách ${idx + 1}`}
                  onClick={() => jumpToSpread(idx)}
                  className={`flex h-8 min-w-[32px] items-center justify-center rounded-full px-2.5 font-serif text-xs transition-all ${
                    active
                      ? 'bg-charcoal text-champagne-light shadow-sm'
                      : 'border border-mocha-border bg-ivory text-mocha hover:border-champagne hover:text-charcoal'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => triggerFlip('next')}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-champagne/70 bg-charcoal px-4 text-xs font-medium tracking-wider text-ivory shadow-sm transition-all hover:bg-charcoal-soft active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Lật trang sau</span>
            <ChevronRight className="h-4 w-4 text-champagne-light" />
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {activePhoto && activeLightboxIndex !== null && (
          <motion.div
            key="gallery-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeLightbox}
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh cưới phóng to"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-charcoal/92 p-4 backdrop-blur-md sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="mb-4 flex w-full max-w-4xl items-center justify-between text-ivory"
            >
              <span className="rounded-full border border-champagne-light/35 bg-white/10 px-3.5 py-1 text-xs font-medium tracking-widest text-champagne-light">
                {activeLightboxIndex + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Đóng cửa sổ xem ảnh"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory/25 bg-white/10 text-ivory transition-colors hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-4xl flex-1 items-center justify-center"
            >
              <button
                type="button"
                onClick={showPrevPhoto}
                aria-label="Ảnh trước"
                className="absolute left-0 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-ivory/25 bg-charcoal/70 text-ivory backdrop-blur-sm transition-colors hover:border-champagne-light hover:bg-charcoal sm:-left-4"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <AnimatePresence mode="wait">
                <motion.figure
                  key={activePhoto.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex max-h-[80dvh] flex-col items-center px-12 sm:px-14"
                >
                  <div className="overflow-hidden rounded-2xl border border-champagne-light/30 bg-ivory shadow-luxury">
                    <WeddingImage
                      src={activePhoto.src}
                      alt={activePhoto.alt}
                      hint={activePhoto.sizeHint}
                      loading="eager"
                      className="max-h-[70dvh] w-auto max-w-full object-contain"
                    />
                  </div>
                  <figcaption className="mt-4 text-center">
                    <p className="font-serif text-sm text-ivory sm:text-base">
                      {activePhoto.caption}
                    </p>
                  </figcaption>
                </motion.figure>
              </AnimatePresence>

              <button
                type="button"
                onClick={showNextPhoto}
                aria-label="Ảnh tiếp theo"
                className="absolute right-0 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-ivory/25 bg-charcoal/70 text-ivory backdrop-blur-sm transition-colors hover:border-champagne-light hover:bg-charcoal sm:-right-4"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SectionStage>
  );
}
