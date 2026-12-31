import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { weddingConfig } from '../../config/weddingConfig';
import storyGalleryRaw from '../../data/storyGallery.json';
import type { StoryGalleryData, StoryMilestone } from '../../types/wedding';
import { SectionHeader } from '../ui/SectionHeader';
import { SectionStage } from '../ui/SectionStage';
import { ChapterDeckCard } from './ChapterDeckCard';
import { StoryLightbox } from './StoryLightbox';
import { StoryVideoCard } from './StoryVideoCard';

interface LoveStorySectionProps {
  /** Callback tạm dừng / fade-out nhạc nền BGM khi video câu chuyện bắt đầu phát */
  onVideoPlay: () => void;
  /** Callback khôi phục nhạc nền BGM khi video dừng, kết thúc, lướt qua hoặc unmount */
  onVideoPauseOrEnd: () => void;
  /** Đăng ký hàm pause video để nút Floating Music Player tạm dừng video khi khách bấm Bật nhạc */
  onRegisterVideoPause: (pauseFn: (() => void) | null) => void;
}

const storyGallery = storyGalleryRaw as StoryGalleryData;

type FilterId = 'all' | string;

/**
 * Mục Câu chuyện tình yêu:
 * 1. Khung Phim Kỷ Niệm 16:9 (StoryVideoCard) có đồng bộ tạm dừng / khôi phục BGM thông minh
 * 2. Dải nút lọc 4 Chương (Framer Motion layoutId highlight trượt mượt) + lưới Chồng ảnh Polaroid (ChapterDeckCard)
 * 3. Story Lightbox toàn màn hình kiểu Instagram Story (StoryLightbox)
 */
export function LoveStorySection({
  onVideoPlay,
  onVideoPauseOrEnd,
  onRegisterVideoPause,
}: LoveStorySectionProps) {
  const { loveStory } = weddingConfig;
  const { chapters, milestones, totalPhotos } = storyGallery;

  const [activeFilter, setActiveFilter] = useState<FilterId>('all');
  const [selectedMilestone, setSelectedMilestone] =
    useState<StoryMilestone | null>(null);

  const filterTabs = useMemo(
    () => [
      { id: 'all', label: `Tất cả`, count: milestones.length },
      ...chapters.map((ch) => ({
        id: ch.id,
        label: ch.tabLabel,
        count: ch.milestoneCount,
      })),
    ],
    [chapters, milestones.length, totalPhotos]
  );

  const activeChapterMeta = useMemo(
    () => chapters.find((ch) => ch.id === activeFilter) ?? null,
    [chapters, activeFilter]
  );

  const visibleMilestones = useMemo(() => {
    if (activeFilter === 'all') return milestones;
    return milestones.filter((m) => m.chapterId === activeFilter);
  }, [activeFilter, milestones]);

  const handleOpenFirstChapter = useCallback(() => {
    const first = milestones[0];
    if (first) {
      setSelectedMilestone(first);
    }
  }, [milestones]);

  return (
    <SectionStage
      id="story"
      disableReveal
      className="border-t border-mocha-border/60 bg-gradient-to-b from-paper/55 via-ivory to-paper/45"
    >
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <SectionHeader
          eyebrow={loveStory.eyebrow}
          title={loveStory.title}
          subtitle={loveStory.subtitle}
        />

        {/* 1. Khung Phim Kỷ Niệm (16:9) - Tự phát khi lướt đến & đồng bộ âm thanh 2 chiều với BGM */}
        <div className="mt-8 sm:mt-10">
          <StoryVideoCard
            config={loveStory.video}
            onVideoPlay={onVideoPlay}
            onVideoPauseOrEnd={onVideoPauseOrEnd}
            onRegisterVideoPause={onRegisterVideoPause}
            onOpenFirstChapter={handleOpenFirstChapter}
          />
        </div>

        {/* 2. Dải nút lọc theo Chương (Cuộn ngang mượt trên Mobile + layoutId slide highlight) */}
        <div className="mt-10 sm:mt-12">
          <div className="flex items-center justify-center">
            <div
              role="tablist"
              aria-label="Lọc hành trình theo từng chương"
              className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-mocha-border bg-white/85 p-1.5 shadow-sm backdrop-blur-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {filterTabs.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium tracking-wide transition-colors focus:outline-none sm:text-[13px] ${isActive
                      ? 'text-ivory'
                      : 'text-mocha hover:text-charcoal'
                      }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="story-chapter-pill-highlight"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-charcoal shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tóm tắt Chương đang chọn */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeFilter}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="mx-auto mt-5 max-w-2xl text-center"
            >
              {activeChapterMeta ? (
                <>
                  <p className="inline-flex items-center gap-1.5 font-serif text-base font-medium text-charcoal sm:text-lg">
                    <span>{activeChapterMeta.title}</span>
                  </p>
                  <p className="mt-1 text-xs font-light text-mocha sm:text-sm">
                    {activeChapterMeta.subtitle}
                  </p>
                </>
              ) : (
                <p className="text-xs font-light text-mocha sm:text-sm">
                  Những chuyến đi &amp; cột mốc • khoảnh khắc - chạm vào để xem trọn bộ.
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Lưới Chồng ảnh Polaroid theo Cột mốc (1 cột Mobile, 2 cột Tablet, 3 cột Desktop) */}
          <div
            key={activeFilter}
            className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
          >
            {visibleMilestones.map((milestone, idx) => (
              <ChapterDeckCard
                key={milestone.id}
                milestone={milestone}
                index={idx}
                onSelect={setSelectedMilestone}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 3. Story Lightbox Toàn Màn Hình: CHỈ mount vào DOM khi khách bấm mở (không nạp 80 ảnh full lúc đang đóng) */}
      <AnimatePresence>
        {selectedMilestone && (
          <StoryLightbox
            key={selectedMilestone.id}
            milestone={selectedMilestone}
            onClose={() => setSelectedMilestone(null)}
          />
        )}
      </AnimatePresence>
    </SectionStage>
  );
}
