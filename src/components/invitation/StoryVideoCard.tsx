import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Film, Play, Volume2, X } from 'lucide-react';
import { resolveAssetUrl } from '../../services/imagePreloadService';
import type { StoryVideoConfig } from '../../types/wedding';
import { WeddingImage } from '../ui/WeddingImage';

interface StoryVideoCardProps {
  config: StoryVideoConfig;
  /** Tạm dừng nhạc nền BGM khi video phát (trả về true nếu BGM trước đó đang phát) */
  onPauseBgm: () => boolean;
  /** Khôi phục nhạc nền BGM khi video dừng/kết thúc/đóng */
  onRestoreBgm: () => void;
  /** Callback mở trực tiếp Chương 1 khi chưa có file video thật */
  onOpenFirstChapter: () => void;
}

function extractYoutubeId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }

  return null;
}

export function StoryVideoCard({
  config,
  onPauseBgm,
  onRestoreBgm,
  onOpenFirstChapter,
}: StoryVideoCardProps) {
  const youtubeId = useMemo(
    () => extractYoutubeId(config.youtubeUrl),
    [config.youtubeUrl]
  );
  const localVideoUrl = useMemo(
    () => (config.localVideoSrc ? resolveAssetUrl(config.localVideoSrc) : ''),
    [config.localVideoSrc]
  );

  // Kiểm tra file video cục bộ có tồn tại hay chưa để tránh khung video đen bị lỗi
  const [localStatus, setLocalStatus] = useState<'checking' | 'ready' | 'missing'>(
    youtubeId ? 'missing' : localVideoUrl ? 'checking' : 'missing'
  );
  const [isPlayingMode, setIsPlayingMode] = useState(false);

  const shouldRestoreBgmRef = useRef(false);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (youtubeId || !localVideoUrl) {
      setLocalStatus('missing');
      return;
    }

    let cancelled = false;
    setLocalStatus('checking');

    fetch(localVideoUrl, { method: 'HEAD' })
      .then((res) => {
        if (cancelled) return;
        const contentType = res.headers.get('content-type') || '';
        const looksLikeVideo =
          res.ok && !contentType.toLowerCase().includes('text/html');
        setLocalStatus(looksLikeVideo ? 'ready' : 'missing');
      })
      .catch(() => {
        if (!cancelled) setLocalStatus('missing');
      });

    return () => {
      cancelled = true;
    };
  }, [youtubeId, localVideoUrl]);

  const pauseBgmForVideo = useCallback(() => {
    const wasPlaying = onPauseBgm();
    if (wasPlaying) {
      shouldRestoreBgmRef.current = true;
    }
  }, [onPauseBgm]);

  const restoreBgmIfNeeded = useCallback(() => {
    if (shouldRestoreBgmRef.current) {
      shouldRestoreBgmRef.current = false;
      onRestoreBgm();
    }
  }, [onRestoreBgm]);

  // Đảm bảo khôi phục BGM nếu component unmount khi đang xem video
  useEffect(() => {
    return () => {
      restoreBgmIfNeeded();
    };
  }, [restoreBgmIfNeeded]);

  const hasPlayableVideo = Boolean(youtubeId) || localStatus === 'ready';

  const handleStartPlayback = () => {
    if (!hasPlayableVideo) {
      onOpenFirstChapter();
      return;
    }
    pauseBgmForVideo();
    setIsPlayingMode(true);
  };

  const handleClosePlayer = () => {
    if (videoElRef.current) {
      videoElRef.current.pause();
    }
    setIsPlayingMode(false);
    restoreBgmIfNeeded();
  };

  const handleLocalVideoError = () => {
    setIsPlayingMode(false);
    setLocalStatus('missing');
    restoreBgmIfNeeded();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-4xl"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-champagne/45 bg-charcoal shadow-luxury">
        {/* Subtle inner architectural gold frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 z-20 rounded-2xl border border-champagne-light/20"
        />

        {/* ACTIVE PLAYER MODE (YouTube Unlisted OR Local MP4) */}
        {isPlayingMode && hasPlayableVideo ? (
          <div className="relative h-full w-full bg-black">
            {youtubeId ? (
              <iframe
                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                title={config.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <video
                ref={videoElRef}
                src={localVideoUrl}
                poster={resolveAssetUrl(config.posterImage)}
                controls
                autoPlay
                playsInline
                onPlay={pauseBgmForVideo}
                onPause={restoreBgmIfNeeded}
                onEnded={restoreBgmIfNeeded}
                onError={handleLocalVideoError}
                className="h-full w-full object-contain"
              />
            )}

            <button
              type="button"
              onClick={handleClosePlayer}
              aria-label="Đóng video và bật lại nhạc nền"
              className="absolute top-3.5 right-3.5 z-30 inline-flex items-center gap-1.5 rounded-full border border-champagne-light/40 bg-charcoal/80 px-3.5 py-1.5 text-[11px] font-medium text-ivory backdrop-blur-md transition-colors hover:border-champagne-light hover:bg-charcoal"
            >
              <X className="h-3.5 w-3.5 text-champagne-light" />
              <span>Đóng phim</span>
            </button>
          </div>
        ) : (
          /* CINEMATIC POSTER PREVIEW (Playable OR Graceful Coming-Soon Fallback) */
          <div className="group relative h-full w-full">
            <WeddingImage
              src={config.posterImage}
              alt={config.title}
              className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
            />

            {/* Layered cinematic warm scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/45 to-charcoal/55" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,160,89,0.16)_0%,transparent_65%)]" />

            {/* Top Metadata Row */}
            <div className="absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2 sm:inset-x-6 sm:top-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne-light/35 bg-charcoal/55 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.24em] text-champagne-light backdrop-blur-md">
                <Film className="h-3 w-3" />
                <span>{config.eyebrow}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 bg-charcoal/55 px-3 py-1 text-[11px] font-medium tabular-nums text-ivory/90 backdrop-blur-md">
                <Clock className="h-3 w-3 text-champagne-light" />
                <span>{hasPlayableVideo ? config.durationLabel : 'Preview'}</span>
              </span>
            </div>

            {/* Center Play Button OR Graceful Preview Action */}
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-5 text-center">
              {hasPlayableVideo ? (
                <>
                  <button
                    type="button"
                    onClick={handleStartPlayback}
                    aria-label={`Phát ${config.title}`}
                    className="group/play relative flex h-16 w-16 items-center justify-center rounded-full border border-champagne-light/80 bg-champagne text-ivory shadow-gold transition-transform duration-300 hover:scale-105 active:scale-95 sm:h-20 sm:w-20"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2 rounded-full border border-champagne-light/45 animate-ping"
                      style={{ animationDuration: '2.6s' }}
                    />
                    <Play className="ml-1 h-7 w-7 fill-ivory text-ivory sm:h-8 sm:w-8" />
                  </button>

                  <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-light text-ivory/80">
                    <Volume2 className="h-3.5 w-3.5 text-champagne-light" />
                    <span>Tự động tạm dừng nhạc nền khi phát phim</span>
                  </p>
                </>
              ) : (
                <div className="max-w-md rounded-2xl border border-champagne-light/35 bg-charcoal/55 px-5 py-4 backdrop-blur-md sm:px-7 sm:py-5">
                  <p className="font-serif text-lg font-medium text-ivory sm:text-xl">
                    {config.title}
                  </p>
                  <p className="mt-1.5 text-xs font-light leading-relaxed text-ivory/80 sm:text-sm">
                    {config.fallbackNotice}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenFirstChapter}
                    className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-full border border-champagne-light/70 bg-champagne px-5 text-xs font-medium uppercase tracking-[0.14em] text-ivory shadow-gold transition-all hover:bg-champagne-dark active:scale-95"
                  >
                    <span>{config.fallbackButtonLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Title Bar (shown cleanly when video is ready) */}
            {hasPlayableVideo && (
              <div className="absolute inset-x-4 bottom-4 z-10 text-left sm:inset-x-6 sm:bottom-5">
                <h3 className="font-serif text-lg font-medium text-ivory sm:text-2xl">
                  {config.title}
                </h3>
                <p className="mt-1 line-clamp-1 text-xs font-light text-ivory/80 sm:text-sm">
                  {config.subtitle}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
