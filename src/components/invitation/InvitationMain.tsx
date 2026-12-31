import { useCallback, useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { useSmoothScroll } from '../../hooks/useSmoothScroll';
import { audioService } from '../../services/audioService';
import type { VerifiedGuest } from '../../types/wedding';
import { CoupleSection } from './CoupleSection';
import { EventDetailsSection } from './EventDetailsSection';
import { FooterSection } from './FooterSection';
import { HeroSection } from './HeroSection';
import { LoveStorySection } from './LoveStorySection';
import { MusicPlayer } from './MusicPlayer';
import { PhotoGallerySection } from './PhotoGallerySection';
import { RsvpGuestbookSection } from './RsvpGuestbookSection';
import { SectionNavDots } from './SectionNavDots';
import { WeddingGiftSection } from './WeddingGiftSection';

interface InvitationMainProps {
  guest: VerifiedGuest;
  onGuestUpdated: (updated: VerifiedGuest) => void;
  onReplayIntro: () => void;
  onShowToast: (text: string, variant?: 'default' | 'success' | 'info') => void;
}

export function InvitationMain({
  guest,
  onGuestUpdated,
  onReplayIntro,
  onShowToast,
}: InvitationMainProps) {
  useSmoothScroll(true);

  /** Ghi nhớ nhạc nền BGM có đang phát trước khi video câu chuyện bắt đầu hay không */
  const wasBgmPlayingRef = useRef(false);
  /** Ghi nhớ khách có chủ động bấm Tắt nhạc nền ở Floating Music Player hay không */
  const userManuallyMutedBgmRef = useRef(false);
  /** Hàm tạm dừng video do StoryVideoCard đăng ký (dùng khi khách bấm Bật nhạc nền) */
  const pauseStoryVideoRef = useRef<(() => void) | null>(null);

  const handleRegisterVideoPause = useCallback(
    (pauseFn: (() => void) | null) => {
      pauseStoryVideoRef.current = pauseFn;
    },
    []
  );

  /**
   * Khi video câu chuyện bắt đầu phát (tự phát do lướt tới hoặc bấm tay):
   * lưu trạng thái BGM và fade-out nhẹ 300ms rồi pause nhạc nền để không chồng tiếng.
   */
  const handleVideoPlay = useCallback(() => {
    const isBgmCurrentlyPlaying = audioService.getState().isPlaying;
    if (isBgmCurrentlyPlaying) {
      wasBgmPlayingRef.current = true;
      userManuallyMutedBgmRef.current = false;
      audioService.pauseWithFade(300);
    }
  }, []);

  /**
   * Khi video dừng / kết thúc / lướt qua / unmount:
   * chỉ phát lại nhạc nền nếu trước đó BGM đang phát và khách không tự tay tắt nhạc.
   */
  const handleVideoPauseOrEnd = useCallback(() => {
    if (
      wasBgmPlayingRef.current &&
      !userManuallyMutedBgmRef.current &&
      typeof document !== 'undefined' &&
      !document.hidden
    ) {
      wasBgmPlayingRef.current = false;
      void audioService.play();
    }
  }, []);

  /**
   * Đồng bộ ngược từ nút Floating Music Player:
   * - Khách bấm Bật nhạc khi video đang chạy -> tạm dừng video ngay, tránh chồng âm thanh.
   * - Khách bấm Tắt nhạc -> đánh dấu tắt thủ công để không tự bật lại khi video dừng.
   */
  const handleManualBgmToggle = useCallback((willPlay: boolean) => {
    if (willPlay) {
      userManuallyMutedBgmRef.current = false;
      // Xóa cờ chờ tự khôi phục trước khi pause video để tránh gọi audioService.play() hai lần
      wasBgmPlayingRef.current = false;
      pauseStoryVideoRef.current?.();
    } else {
      userManuallyMutedBgmRef.current = true;
      wasBgmPlayingRef.current = false;
    }
  }, []);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      key="invitation-main"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="relative min-h-dvh bg-ivory text-charcoal"
    >
      {/* Subtle luxury reading progress hairline at top */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-champagne-dark via-champagne-light to-champagne"
      />

      {/* Quick Chapter Navigation Dots on Desktop (ẩn mục Mừng cưới nếu là Lễ Đính Hôn) */}
      <SectionNavDots eventType={guest.eventType} />

      <main>
        <HeroSection guestName={guest.name} eventType={guest.eventType} />
        <CoupleSection />
        <LoveStorySection
          onVideoPlay={handleVideoPlay}
          onVideoPauseOrEnd={handleVideoPauseOrEnd}
          onRegisterVideoPause={handleRegisterVideoPause}
        />
        <EventDetailsSection
          eventType={guest.eventType}
          onShowToast={onShowToast}
        />
        {guest.eventType === 'ThanhHon' && (
          <PhotoGallerySection eventType={guest.eventType} />
        )}
        <RsvpGuestbookSection
          guest={guest}
          onGuestUpdated={onGuestUpdated}
          onShowToast={onShowToast}
        />
        {guest.eventType === 'ThanhHon' && (
          <WeddingGiftSection
            guestSide={guest.side}
            onShowToast={onShowToast}
          />
        )}
      </main>

      <FooterSection onReplayIntro={onReplayIntro} />

      {/* Floating Background Music Controller */}
      <MusicPlayer
        onShowToast={onShowToast}
        onManualBgmToggle={handleManualBgmToggle}
      />
    </motion.div>
  );
}
