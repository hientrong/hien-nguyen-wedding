import { useCallback } from 'react';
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

  const handlePauseBgmForVideo = useCallback((): boolean => {
    const wasPlaying = audioService.getState().isPlaying;
    if (wasPlaying) {
      audioService.pause();
    }
    return wasPlaying;
  }, []);

  const handleRestoreBgmAfterVideo = useCallback(() => {
    void audioService.play();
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

      {/* Quick Chapter Navigation Dots on Desktop */}
      <SectionNavDots />

      <main>
        <HeroSection guestName={guest.name} />
        <CoupleSection />
        <LoveStorySection
          onPauseBgm={handlePauseBgmForVideo}
          onRestoreBgm={handleRestoreBgmAfterVideo}
        />
        <EventDetailsSection onShowToast={onShowToast} />
        <PhotoGallerySection />
        <RsvpGuestbookSection
          guest={guest}
          onGuestUpdated={onGuestUpdated}
          onShowToast={onShowToast}
        />
        <WeddingGiftSection
          guestSide={guest.side}
          onShowToast={onShowToast}
        />
      </main>

      <FooterSection onReplayIntro={onReplayIntro} />

      {/* Floating Background Music Controller */}
      <MusicPlayer onShowToast={onShowToast} />
    </motion.div>
  );
}
