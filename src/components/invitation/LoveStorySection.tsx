import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AutoScroll from 'embla-carousel-auto-scroll';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight, MoveHorizontal, Pause, Play } from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import { SectionHeader } from '../ui/SectionHeader';
import { SectionStage } from '../ui/SectionStage';
import { WeddingImage } from '../ui/WeddingImage';

/**
 * Section "Chuyện Tình Của Chúng Mình" — Tách độc lập hoàn toàn thành
 * Slideshow tự động trượt chậm rãi (Embla Carousel + AutoScroll)
 * + hỗ trợ kéo/vuốt tự do bằng tay (dragFree) để xem nhanh mọi cột mốc
 * mà không bao giờ kéo dài chiều cao trang thiệp dù thêm 10–30 cột mốc.
 */
export function LoveStorySection() {
  const { loveStory } = weddingConfig;
  const milestones = loveStory.milestones;

  // Khi số mốc ít (< 6), nhân đôi danh sách ảo để vòng lặp infinite glide
  // hoạt động mượt trên cả màn hình desktop siêu rộng (> 1920px).
  const slides = useMemo(() => {
    if (milestones.length === 0) return [];
    if (milestones.length < 6) {
      return [
        ...milestones.map((item, idx) => ({ item, realIndex: idx, key: `${item.id}-a` })),
        ...milestones.map((item, idx) => ({ item, realIndex: idx, key: `${item.id}-b` })),
      ];
    }
    return milestones.map((item, idx) => ({ item, realIndex: idx, key: item.id }));
  }, [milestones]);

  const autoScrollPlugin = useRef(
    AutoScroll({
      speed: 0.65,
      startDelay: 500,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
      stopOnFocusIn: true,
    })
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      dragFree: true,
      align: 'start',
      containScroll: false,
    },
    [autoScrollPlugin.current]
  );

  const [activeRealIndex, setActiveRealIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  useEffect(() => {
    if (!emblaApi || milestones.length === 0) return;

    const handleSelect = () => {
      const selected = emblaApi.selectedScrollSnap();
      setActiveRealIndex(selected % milestones.length);
    };

    const handleAutoScrollPlay = () => setIsAutoPlaying(true);
    const handleAutoScrollStop = () => setIsAutoPlaying(false);

    handleSelect();
    emblaApi.on('select', handleSelect);
    emblaApi.on('autoScroll:play', handleAutoScrollPlay);
    emblaApi.on('autoScroll:stop', handleAutoScrollStop);

    return () => {
      emblaApi.off('select', handleSelect);
      emblaApi.off('autoScroll:play', handleAutoScrollPlay);
      emblaApi.off('autoScroll:stop', handleAutoScrollStop);
    };
  }, [emblaApi, milestones.length]);

  const toggleAutoScroll = useCallback(() => {
    const plugin = emblaApi?.plugins()?.autoScroll;
    if (!plugin) return;

    if (plugin.isPlaying()) {
      plugin.stop();
      setIsAutoPlaying(false);
    } else {
      plugin.play(0);
      setIsAutoPlaying(true);
    }
  }, [emblaApi]);

  const scrollPrev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  const scrollToMilestone = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index);
    },
    [emblaApi]
  );

  return (
    <SectionStage
      id="story"
      className="border-t border-mocha-border/60 bg-gradient-to-b from-paper/55 via-ivory to-paper/45"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <SectionHeader
          eyebrow={loveStory.eyebrow}
          title={loveStory.title}
          subtitle={loveStory.subtitle}
        />
      </div>

      {/* Full-bleed Embla Horizontal Filmstrip Slideshow */}
      <div className="relative mt-8 w-full sm:mt-10">
        {/* Soft edge fade gradients on desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-16 bg-gradient-to-r from-[#F7F3EC] to-transparent md:block lg:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-16 bg-gradient-to-l from-[#F7F3EC] to-transparent md:block lg:w-24"
        />

        <div
          ref={emblaRef}
          className="cursor-grab overflow-hidden py-3 select-none active:cursor-grabbing"
        >
          <div className="flex touch-pan-y">
            {slides.map(({ item, realIndex, key }) => (
              <div
                key={key}
                className="min-w-0 flex-[0_0_82%] pl-4 sm:flex-[0_0_370px] sm:pl-6 lg:flex-[0_0_400px]"
              >
                <article className="group relative flex h-full flex-col">
                  {/* Continuous Golden Horizontal Timeline Rail */}
                  <div className="relative mb-4 flex items-center gap-3">
                    <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-champagne bg-ivory shadow-sm">
                      <span className="h-2 w-2 rotate-45 bg-champagne" />
                    </span>
                    <span className="rounded-full border border-champagne/40 bg-ivory/95 px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-champagne-dark shadow-sm">
                      {item.date}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-gradient-to-r from-champagne/55 to-mocha-border/50"
                    />
                    <span className="font-serif text-xs text-mocha/75">
                      {String(realIndex + 1).padStart(2, '0')}
                    </span>
                  </div>

                  {/* Editorial Memory Card */}
                  <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-mocha-border bg-white/90 p-3 shadow-card transition-shadow duration-300 group-hover:shadow-luxury">
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-paper">
                      <WeddingImage
                        src={item.image}
                        alt={item.title}
                        hint={item.imageHint}
                        className="pointer-events-none h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col px-2 pt-4 pb-2">
                      <h3 className="font-serif text-lg font-medium text-charcoal sm:text-xl">
                        {item.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-xs font-light leading-relaxed text-mocha sm:text-[13px]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Controls & Progress Indicator Bar */}
      <div className="mx-auto mt-6 flex w-full max-w-5xl flex-col items-center justify-between gap-4 px-5 sm:mt-8 sm:flex-row sm:px-8">
        {/* Gesture Hint */}
        <div className="flex items-center gap-2 text-xs font-light text-mocha">
          <MoveHorizontal className="h-4 w-4 text-champagne-dark" />
          <span>Tự động trượt chậm • Kéo ngang để xem nhanh</span>
        </div>

        {/* Interactive Timeline Dots */}
        <div className="flex items-center gap-2" role="tablist" aria-label="Các cột mốc tình yêu">
          {milestones.map((item, idx) => {
            const isCurrent = idx === activeRealIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Cột mốc ${idx + 1}: ${item.title}`}
                onClick={() => scrollToMilestone(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'w-7 bg-champagne'
                    : 'w-2 bg-mocha-border hover:bg-champagne/60'
                }`}
              />
            );
          })}
        </div>

        {/* Prev / Play-Pause / Next Buttons */}
        <div className="flex items-center gap-2">
          <span className="mr-1 font-serif text-xs tabular-nums tracking-wider text-mocha">
            {String(activeRealIndex + 1).padStart(2, '0')} /{' '}
            {String(milestones.length).padStart(2, '0')}
          </span>

          <button
            type="button"
            onClick={scrollPrev}
            aria-label="Cột mốc trước"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-mocha-border bg-ivory text-charcoal transition-colors hover:border-champagne hover:text-champagne-dark active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleAutoScroll}
            aria-label={isAutoPlaying ? 'Tạm dừng tự động trượt' : 'Tiếp tục tự động trượt'}
            className="flex h-9 items-center gap-1.5 rounded-full border border-champagne/55 bg-white px-3.5 text-[11px] font-medium tracking-wider text-charcoal transition-colors hover:bg-champagne/10 active:scale-95"
          >
            {isAutoPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-champagne-dark" />
                <span>Dừng</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-champagne-dark" />
                <span>Chạy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={scrollNext}
            aria-label="Cột mốc tiếp theo"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-mocha-border bg-ivory text-charcoal transition-colors hover:border-champagne hover:text-champagne-dark active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </SectionStage>
  );
}
