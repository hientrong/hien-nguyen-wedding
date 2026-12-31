import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Disc3, Volume2, VolumeX } from 'lucide-react';
import { weddingConfig } from '../../config/weddingConfig';
import { audioService } from '../../services/audioService';

interface MusicPlayerProps {
  onShowToast: (text: string, variant?: 'default' | 'success' | 'info') => void;
  /**
   * Callback chạy ngay trước khi khách chủ động bấm Bật/Tắt nhạc nền:
   * - `willPlay = true`: khách vừa bấm Bật nhạc -> tạm dừng video đang phát để tránh chồng tiếng.
   * - `willPlay = false`: khách chủ động Tắt nhạc -> không tự bật lại khi video dừng.
   */
  onManualBgmToggle?: (willPlay: boolean) => void;
}

export function MusicPlayer({
  onShowToast,
  onManualBgmToggle,
}: MusicPlayerProps) {
  const [audioState, setAudioState] = useState(() => audioService.getState());

  useEffect(() => {
    return audioService.subscribe(setAudioState);
  }, []);

  const handleToggle = async () => {
    const willPlay = !audioService.getState().isPlaying;
    onManualBgmToggle?.(willPlay);

    const result = await audioService.toggle();
    if (result.failed) {
      onShowToast(weddingConfig.audio.missingNotice, 'info');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="fixed right-4 bottom-safe z-40 sm:right-6"
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={audioState.isPlaying ? 'Tắt nhạc nền' : 'Phát nhạc nền'}
        title={weddingConfig.audio.trackTitle}
        className="group relative flex h-12 w-12 items-center justify-center rounded-full border border-champagne/60 bg-ivory/95 text-charcoal shadow-luxury backdrop-blur-md transition-transform active:scale-95 sm:h-14 sm:w-14"
      >
        {/* Subtle pulsing golden aura while music is playing */}
        {audioState.isPlaying && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full border border-champagne/45 animate-ping"
            style={{ animationDuration: '2.8s' }}
          />
        )}

        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full border border-champagne/40 bg-gradient-to-br from-[#FBF7EE] to-[#EDE3D0] ${
            audioState.isPlaying ? 'animate-spin-slow' : ''
          }`}
        >
          <Disc3 className="h-5 w-5 text-champagne-dark" />
        </span>

        {/* Small status indicator badge */}
        <span
          aria-hidden="true"
          className={`absolute -top-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-ivory ${
            audioState.isPlaying
              ? 'bg-champagne text-ivory'
              : 'bg-mocha/85 text-ivory'
          }`}
        >
          {audioState.isPlaying ? (
            <Volume2 className="h-2.5 w-2.5" />
          ) : (
            <VolumeX className="h-2.5 w-2.5" />
          )}
        </span>
      </button>
    </motion.div>
  );
}
