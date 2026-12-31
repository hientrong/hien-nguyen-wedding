import { useEffect, useMemo, useState } from 'react';
import { smoothScrollToSection } from '../../hooks/useSmoothScroll';
import type { EventType } from '../../types/wedding';

interface SectionNavDotsProps {
  eventType: EventType;
}

const NAV_CHAPTERS = [
  { id: 'hero', label: 'Mở đầu' },
  { id: 'couple', label: 'Cặp đôi' },
  { id: 'story', label: 'Chuyện tình' },
  { id: 'events', label: 'Sự kiện' },
  { id: 'gallery', label: 'Album cưới' },
  { id: 'rsvp', label: 'Lưu bút' },
  { id: 'gift', label: 'Mừng cưới' },
] as const;

export function SectionNavDots({ eventType }: SectionNavDotsProps) {
  const [activeId, setActiveId] = useState<string>('hero');

  const chapters = useMemo(
    () =>
      eventType === 'DinhHon'
        ? NAV_CHAPTERS.filter(
            (chapter) => chapter.id !== 'gift' && chapter.id !== 'gallery'
          )
        : NAV_CHAPTERS,
    [eventType]
  );

  useEffect(() => {
    const elements = chapters
      .map((chapter) => document.getElementById(chapter.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -35% 0px',
        threshold: [0.15, 0.35, 0.55],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [chapters]);

  const isOverDarkHero = activeId === 'hero';

  return (
    <nav
      aria-label="Điều hướng nhanh các phần của thiệp"
      className="fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {chapters.map((chapter) => {
        const isActive = activeId === chapter.id;
        return (
          <button
            key={chapter.id}
            type="button"
            onClick={() => smoothScrollToSection(chapter.id)}
            aria-label={`Đi tới mục ${chapter.label}`}
            aria-current={isActive ? 'location' : undefined}
            className="group flex items-center gap-2.5 py-0.5 focus:outline-none"
          >
            <span
              className={`pointer-events-none rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.18em] transition-all duration-300 ${
                isActive
                  ? isOverDarkHero
                    ? 'bg-charcoal/55 text-champagne-light opacity-100 backdrop-blur-sm'
                    : 'bg-ivory/90 text-champagne-dark opacity-100 shadow-sm'
                  : isOverDarkHero
                    ? 'translate-x-1 bg-charcoal/50 text-ivory/85 opacity-0 backdrop-blur-sm group-hover:translate-x-0 group-hover:opacity-100'
                    : 'translate-x-1 bg-ivory/90 text-mocha opacity-0 shadow-sm group-hover:translate-x-0 group-hover:opacity-100'
              }`}
            >
              {chapter.label}
            </span>

            <span
              className={`block rotate-45 transition-all duration-300 ${
                isActive
                  ? 'h-2.5 w-2.5 bg-champagne shadow-[0_0_10px_rgba(197,160,89,0.75)]'
                  : isOverDarkHero
                    ? 'h-1.5 w-1.5 border border-ivory/65 bg-transparent group-hover:border-champagne-light group-hover:bg-champagne-light/40'
                    : 'h-1.5 w-1.5 border border-mocha/55 bg-transparent group-hover:border-champagne group-hover:bg-champagne/40'
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
