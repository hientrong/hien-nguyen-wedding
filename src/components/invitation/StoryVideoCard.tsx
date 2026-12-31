import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Film, Play, Volume2, VolumeX, X } from 'lucide-react';
import { resolveAssetUrl } from '../../services/imagePreloadService';
import type { StoryVideoConfig } from '../../types/wedding';
import { WeddingImage } from '../ui/WeddingImage';

interface StoryVideoCardProps {
  config: StoryVideoConfig;
  /** Gọi khi video bắt đầu phát để tạm dừng / fade-out nhạc nền BGM */
  onVideoPlay: () => void;
  /** Gọi khi video dừng, kết thúc, lướt qua hoặc unmount để khôi phục BGM nếu cần */
  onVideoPauseOrEnd: () => void;
  /** Đăng ký hàm pause video để nút Floating Music Player tạm dừng video khi khách chủ động bật BGM */
  onRegisterVideoPause?: (pauseFn: (() => void) | null) => void;
  /** Callback mở trực tiếp Chương 1 khi file video lỗi / chưa sẵn sàng */
  onOpenFirstChapter: () => void;
}

const AUTOPLAY_VISIBILITY_THRESHOLD = 0.55;
const DEFAULT_VIDEO_VOLUME = 0.5;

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

function isAbortPlayError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export function StoryVideoCard({
  config,
  onVideoPlay,
  onVideoPauseOrEnd,
  onRegisterVideoPause,
  onOpenFirstChapter,
}: StoryVideoCardProps) {
  const youtubeId = useMemo(
    () => extractYoutubeId(config.youtubeUrl),
    [config.youtubeUrl]
  );

  // Luôn chuẩn hóa qua resolveAssetUrl (ghép import.meta.env.BASE_URL) cho cả localhost & GitHub Pages
  const localVideoUrl = useMemo(
    () => (config.localVideoSrc ? resolveAssetUrl(config.localVideoSrc) : ''),
    [config.localVideoSrc]
  );
  const posterUrl = useMemo(
    () => (config.posterImage ? resolveAssetUrl(config.posterImage) : ''),
    [config.posterImage]
  );

  const [hasVideoError, setHasVideoError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showUnmuteButton, setShowUnmuteButton] = useState(false);
  const [isYoutubeActive, setIsYoutubeActive] = useState(false);
  /**
   * Tối ưu 4G/Mobile: mặc định `preload="none"` để không tải trước video khi khách ở đầu trang;
   * chỉ nâng lên `preload="metadata"` khi khách cuộn lại gần section (rootMargin: 300px).
   */
  const [videoPreload, setVideoPreload] = useState<'none' | 'metadata'>('none');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  // Phân biệt Pause do khách tự bấm tay vs Pause tự động do lướt qua / chuyển nhạc nền
  const userPausedInViewRef = useRef(false);
  const endedInViewRef = useRef(false);
  const programmaticPauseRef = useRef(false);
  const isInViewRef = useRef(false);
  const hasActivePlaybackRef = useRef(false);
  const hasAppliedInitialVolumeRef = useRef(false);

  // Giữ reference callback mới nhất cho IntersectionObserver & cleanup
  const onVideoPlayRef = useRef(onVideoPlay);
  const onVideoPauseOrEndRef = useRef(onVideoPauseOrEnd);
  onVideoPlayRef.current = onVideoPlay;
  onVideoPauseOrEndRef.current = onVideoPauseOrEnd;

  const canPlayLocalVideo = !youtubeId && Boolean(localVideoUrl) && !hasVideoError;

  // Đặt âm lượng mặc định 50% ngay khi thẻ <video> được gắn vào DOM
  useEffect(() => {
    if (!canPlayLocalVideo) return;
    const video = videoElRef.current;
    if (!video || hasAppliedInitialVolumeRef.current) return;
    video.volume = DEFAULT_VIDEO_VOLUME;
    hasAppliedInitialVolumeRef.current = true;
  }, [canPlayLocalVideo]);

  const pauseVideoProgrammatically = useCallback((markAsUserPaused: boolean) => {
    const video = videoElRef.current;
    if (markAsUserPaused) {
      userPausedInViewRef.current = true;
    }
    if (video && !video.paused) {
      programmaticPauseRef.current = true;
      video.pause();
    }
  }, []);

  /**
   * Đăng ký hàm pause cho Floating Music Player:
   * khi khách chủ động bấm Bật nhạc nền trong lúc video đang phát, video sẽ tự dừng
   * và giữ nguyên trạng thái tạm dừng cho đến khi khách bấm Play hoặc lướt đi quay lại.
   */
  useEffect(() => {
    if (!onRegisterVideoPause) return;
    onRegisterVideoPause(() => {
      if (isYoutubeActive) {
        setIsYoutubeActive(false);
      }
      pauseVideoProgrammatically(true);
    });
    return () => {
      onRegisterVideoPause(null);
    };
  }, [onRegisterVideoPause, pauseVideoProgrammatically, isYoutubeActive]);

  /**
   * Tự động phát video khi vào khung hình (>= 55%), có xử lý an toàn Autoplay Policy
   * cho trình duyệt Mobile (iOS Safari, Zalo, Messenger):
   * - Ưu tiên phát có tiếng (vì khách đã chạm nút "Mở thiệp").
   * - Nếu bị chặn (NotAllowedError), tự chuyển sang muted + phát lại và hiện nút "Bật tiếng".
   */
  const attemptAutoplayInView = useCallback(async () => {
    const video = videoElRef.current;
    if (!video || !isInViewRef.current) return;
    if (userPausedInViewRef.current || endedInViewRef.current) return;
    if (!video.paused) return;

    setVideoPreload('metadata');

    try {
      if (!hasAppliedInitialVolumeRef.current) {
        video.volume = DEFAULT_VIDEO_VOLUME;
        hasAppliedInitialVolumeRef.current = true;
      }
      video.muted = false;
      await video.play();
      setShowUnmuteButton(false);
    } catch (err) {
      if (isAbortPlayError(err) || !isInViewRef.current) {
        return;
      }

      // Fallback an toàn cho Mobile/WebView khi chính sách trình duyệt chặn phát có tiếng
      try {
        video.muted = true;
        await video.play();
        if (isInViewRef.current) {
          setShowUnmuteButton(true);
        }
      } catch {
        // Nếu cả muted autoplay cũng bị chặn (VD: chế độ tiết kiệm pin Low Power Mode),
        // giữ nguyên poster và nút Play gốc để khách chạm phát trực tiếp.
        setShowUnmuteButton(false);
      }
    }
  }, []);

  // Prefetch metadata sớm khi khách cuộn gần tới section (cách mép màn hình 300px)
  useEffect(() => {
    if (!canPlayLocalVideo || videoPreload === 'metadata') return;
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const prefetchObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          setVideoPreload('metadata');
          prefetchObserver.disconnect();
        }
      },
      {
        rootMargin: '300px 0px',
        threshold: 0,
      }
    );

    prefetchObserver.observe(container);
    return () => {
      prefetchObserver.disconnect();
    };
  }, [canPlayLocalVideo, videoPreload]);

  // IntersectionObserver theo dõi khung video với ngưỡng 55% (threshold: 0.55)
  useEffect(() => {
    if (!canPlayLocalVideo) return;
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        const nowInView =
          entry.isIntersecting &&
          entry.intersectionRatio >= AUTOPLAY_VISIBILITY_THRESHOLD;
        const wasInView = isInViewRef.current;
        isInViewRef.current = nowInView;

        if (nowInView) {
          if (!userPausedInViewRef.current && !endedInViewRef.current) {
            void attemptAutoplayInView();
          }
        } else if (wasInView || (videoElRef.current && !videoElRef.current.paused)) {
          // Lướt ra khỏi khung hình -> dừng ngay lập tức và reset cờ pause thủ công
          // để lần sau lướt quay lại video sẽ tự phát mượt mà trở lại.
          userPausedInViewRef.current = false;
          endedInViewRef.current = false;
          pauseVideoProgrammatically(false);
        }
      },
      {
        threshold: [0, AUTOPLAY_VISIBILITY_THRESHOLD],
      }
    );

    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, [canPlayLocalVideo, attemptAutoplayInView, pauseVideoProgrammatically]);

  // Dọn dẹp khi component unmount để chắc chắn khôi phục BGM nếu video đang phát
  useEffect(() => {
    return () => {
      const video = videoElRef.current;
      if (video && !video.paused) {
        programmaticPauseRef.current = true;
        video.pause();
      }
      if (hasActivePlaybackRef.current) {
        hasActivePlaybackRef.current = false;
        onVideoPauseOrEndRef.current();
      }
    };
  }, []);

  // === Native <video> event handlers (đồng bộ trực tiếp với BGM) ===
  const handleNativePlay = useCallback(() => {
    const video = videoElRef.current;
    userPausedInViewRef.current = false;
    endedInViewRef.current = false;
    hasActivePlaybackRef.current = true;
    setIsPlaying(true);
    if (video && !video.muted) {
      setShowUnmuteButton(false);
    }
    onVideoPlayRef.current();
  }, []);

  const handleNativePause = useCallback(() => {
    const video = videoElRef.current;
    const wasProgrammatic = programmaticPauseRef.current;
    programmaticPauseRef.current = false;

    // Nếu khách tự bấm Pause trong lúc video vẫn đang nằm trong màn hình (và chưa kết thúc),
    // tôn trọng thao tác: không tự ép phát lại cho đến khi khách bấm Play hoặc lướt đi quay lại.
    if (!wasProgrammatic && isInViewRef.current && video && !video.ended) {
      userPausedInViewRef.current = true;
    }

    hasActivePlaybackRef.current = false;
    setIsPlaying(false);
    onVideoPauseOrEndRef.current();
  }, []);

  const handleNativeEnded = useCallback(() => {
    programmaticPauseRef.current = false;
    endedInViewRef.current = true;
    hasActivePlaybackRef.current = false;
    setIsPlaying(false);
    setShowUnmuteButton(false);
    onVideoPauseOrEndRef.current();
  }, []);

  const handleVolumeChange = useCallback(() => {
    const video = videoElRef.current;
    if (!video) return;
    if (!video.muted && video.volume > 0) {
      setShowUnmuteButton(false);
    }
  }, []);

  const handleUnmuteClick = useCallback(() => {
    const video = videoElRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = DEFAULT_VIDEO_VOLUME;
    hasAppliedInitialVolumeRef.current = true;
    setShowUnmuteButton(false);
    onVideoPlayRef.current();
    if (video.paused) {
      void video.play().catch(() => {
        // Ignore if browser rejects
      });
    }
  }, []);

  const handleLocalVideoError = useCallback(() => {
    hasActivePlaybackRef.current = false;
    setIsPlaying(false);
    setShowUnmuteButton(false);
    setHasVideoError(true);
    onVideoPauseOrEndRef.current();
  }, []);

  // === YouTube fallback mode (nếu sau này cấu hình youtubeUrl) ===
  const handleStartYoutube = () => {
    onVideoPlayRef.current();
    hasActivePlaybackRef.current = true;
    setIsYoutubeActive(true);
  };

  const handleCloseYoutube = () => {
    setIsYoutubeActive(false);
    hasActivePlaybackRef.current = false;
    onVideoPauseOrEndRef.current();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-4xl"
    >
      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-3xl border border-champagne/45 bg-charcoal shadow-luxury"
      >
        {/* Subtle inner architectural gold frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 z-20 rounded-2xl border border-champagne-light/20"
        />

        {/* CHẾ ĐỘ 1: VIDEO CỤC BỘ (love-story.mp4) - TỰ PHÁT KHI LƯỚT ĐẾN & ĐỒNG BỘ BGM */}
        {canPlayLocalVideo ? (
          <div className="relative h-full w-full bg-black">
            <video
              ref={videoElRef}
              src={localVideoUrl}
              poster={posterUrl}
              playsInline
              preload={videoPreload}
              controls
              controlsList="nodownload"
              onPlay={handleNativePlay}
              onPause={handleNativePause}
              onEnded={handleNativeEnded}
              onVolumeChange={handleVolumeChange}
              onError={handleLocalVideoError}
              className="h-full w-full bg-black object-cover"
            />

            {/* Nhãn góc trên-trái nhẹ nhàng (tự ẩn khi phim đang phát để không che chữ trong video) */}
            <div
              className={`pointer-events-none absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2 transition-opacity duration-500 sm:inset-x-5 sm:top-5 ${isPlaying ? 'opacity-0' : 'opacity-100'
                }`}
            >
              <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne-light/35 bg-charcoal/60 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.22em] text-champagne-light backdrop-blur-md">
                <Film className="h-3 w-3" />
                <span>{config.eyebrow}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 bg-charcoal/60 px-3 py-1 text-[11px] font-medium tabular-nums text-ivory/90 backdrop-blur-md">
                <Clock className="h-3 w-3 text-champagne-light" />
                <span>{config.durationLabel}</span>
              </span>
            </div>

            {/* Nút nổi "Bật tiếng" chỉ xuất hiện khi trình duyệt Mobile chặn phát có tiếng */}
            {showUnmuteButton && isPlaying && (
              <button
                type="button"
                onClick={handleUnmuteClick}
                aria-label="Bật tiếng cho thước phim kỷ niệm"
                className="absolute top-3.5 right-3.5 z-30 inline-flex items-center gap-1.5 rounded-full border border-champagne-light/75 bg-charcoal/85 px-3.5 py-2 text-xs font-medium text-ivory shadow-gold backdrop-blur-md transition-transform hover:scale-105 hover:bg-charcoal active:scale-95 sm:top-4 sm:right-4"
              >
                <span className="relative flex h-4 w-4 items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute inline-flex h-full w-full animate-ping rounded-full bg-champagne-light/55"
                  />
                  <VolumeX className="relative h-3.5 w-3.5 text-champagne-light" />
                </span>
                <span>Bật tiếng</span>
              </button>
            )}
          </div>
        ) : youtubeId && isYoutubeActive ? (
          /* CHẾ ĐỘ 2: YOUTUBE EMBED (NẾU CẤU HÌNH youtubeUrl) */
          <div className="relative h-full w-full bg-black">
            <iframe
              src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1`}
              title={config.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
            <button
              type="button"
              onClick={handleCloseYoutube}
              aria-label="Đóng video và bật lại nhạc nền"
              className="absolute top-3.5 right-3.5 z-30 inline-flex items-center gap-1.5 rounded-full border border-champagne-light/40 bg-charcoal/80 px-3.5 py-1.5 text-[11px] font-medium text-ivory backdrop-blur-md transition-colors hover:border-champagne-light hover:bg-charcoal"
            >
              <X className="h-3.5 w-3.5 text-champagne-light" />
              <span>Đóng phim</span>
            </button>
          </div>
        ) : (
          /* CHẾ ĐỘ 3: FALLBACK POSTER (KHI YOUTUBE CHƯA PHÁT HOẶC FILE MP4 LỖI) */
          <div className="group relative h-full w-full">
            <WeddingImage
              src={config.posterImage}
              alt={config.title}
              className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/45 to-charcoal/55" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,160,89,0.16)_0%,transparent_65%)]" />

            <div className="absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2 sm:inset-x-6 sm:top-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne-light/35 bg-charcoal/55 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.24em] text-champagne-light backdrop-blur-md">
                <Film className="h-3 w-3" />
                <span>{config.eyebrow}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 bg-charcoal/55 px-3 py-1 text-[11px] font-medium tabular-nums text-ivory/90 backdrop-blur-md">
                <Clock className="h-3 w-3 text-champagne-light" />
                <span>{youtubeId ? config.durationLabel : 'Preview'}</span>
              </span>
            </div>

            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-5 text-center">
              {youtubeId ? (
                <>
                  <button
                    type="button"
                    onClick={handleStartYoutube}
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
          </div>
        )}
      </div>

      {/* Chú thích gọn bên dưới khung video (không che phủ khung hình phim 16:9) */}
      {canPlayLocalVideo && (
        <div className="mt-3.5 flex flex-col items-center justify-between gap-1.5 px-2 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-serif text-base font-medium text-charcoal sm:text-lg">
              {config.title}
            </h3>
            <p className="text-xs font-light text-mocha">{config.subtitle}</p>
          </div>
          {/* <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-mocha-border/80 bg-white/75 px-3 py-1 text-[11px] font-normal text-mocha">
            <Volume2 className="h-3.5 w-3.5 text-champagne-dark" />
            <span>Tự phát khi lướt đến • Tự đồng bộ nhạc nền</span>
          </span> */}
        </div>
      )}
    </motion.div>
  );
}
