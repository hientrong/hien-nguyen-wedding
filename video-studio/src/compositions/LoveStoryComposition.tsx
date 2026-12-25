import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import bgmCutSrc from '../../out/bgm-cut.mp3';
import { MilestoneLowerThird } from '../components/MilestoneLowerThird';
import {
  ClosingSignature,
  OpeningWhisper,
  StandaloneIntroCard,
} from '../components/StoryCards';
import { CLIP_MILESTONES } from '../data/milestones';
import rawManifest from '../data/timelineManifest.json';
import type { TimelineManifest } from '../types/timeline';

const manifest = rawManifest as TimelineManifest;

export const LoveStoryComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const hasDedicatedOutro = manifest.outroDurationFrames > 0;
  const premountFrames = Math.round(fps * 0.5);

  // Fade-in mở màn 0.8s & fade-out hạ màn 1.2s toàn cục
  const globalFadeIn = interpolate(frame, [0, Math.round(fps * 0.8)], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const globalFadeOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - Math.round(fps * 1.2)), durationInFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    }
  );

  const curtainOpacity = Math.max(globalFadeIn, globalFadeOut);

  return (
    <AbsoluteFill style={{ backgroundColor: '#100D0B' }}>
      {/* Bản nhạc nền duy nhất xuyên suốt (đã cắt từ 00:00:14 + afade 3s/4s bằng prepare-audio.mjs)
          kèm đường cong interpolate volume dự phòng ở 2 đầu để đảm bảo mượt tuyệt đối không bị click */}
      <Audio
        src={bgmCutSrc}
        volume={(f) => {
          const safetyIn = interpolate(f, [0, Math.round(fps * 0.5)], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const safetyOut = interpolate(
            f,
            [Math.max(0, durationInFrames - Math.round(fps * 1.0)), durationInFrames],
            [1, 0],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }
          );
          return Math.min(safetyIn, safetyOut);
        }}
      />

      {/* IntroCard tùy chọn nếu INTRO_SEC > 0 */}
      {manifest.introDurationFrames > 0 && (
        <Sequence
          from={0}
          durationInFrames={manifest.introDurationFrames}
          name="IntroCard"
        >
          <StandaloneIntroCard durationInFrames={manifest.introDurationFrames} />
        </Sequence>
      )}

      {/* Chuỗi 19 clip xen kẽ: clip-01 -> trans-01-02 -> clip-02 -> ... -> trans-09-10 -> clip-10 */}
      {manifest.items.map((item) => {
        const milestone =
          item.kind === 'main' ? CLIP_MILESTONES[item.id] : undefined;
        const isFirstMain = item.id === 'clip-01';
        const isLastMain = item.id === 'clip-10';

        return (
          <Sequence
            key={item.id}
            from={item.fromFrame}
            durationInFrames={item.durationInFrames}
            premountFor={premountFrames}
            name={item.id}
          >
            <AbsoluteFill>
              {/* TẮT 100% âm thanh gốc lộn xộn của các clip AI */}
              <OffthreadVideo
                src={staticFile(item.src)}
                muted
                volume={0}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />

              {/* Chữ ký mở đầu nhẹ nhàng trên clip-01 (khi không dùng IntroCard rời) */}
              {isFirstMain && manifest.introDurationFrames === 0 && (
                <OpeningWhisper />
              )}

              {/* Phủ tiêu đề các mốc (Lower-third): CHỈ hiển thị ở clip-01..clip-10, ẩn hoàn toàn trên trans-*.mp4 */}
              {milestone && (
                <MilestoneLowerThird
                  milestone={milestone}
                  durationInFrames={item.durationInFrames}
                  exitEarlyFrames={
                    isLastMain && !hasDedicatedOutro ? Math.round(fps * 3.0) : 0
                  }
                />
              )}

              {/* Chữ ký kết thúc ở 3.4 giây cuối clip-10 (khi không dùng OutroCard rời) */}
              {isLastMain && !hasDedicatedOutro && (
                <ClosingSignature durationInFrames={item.durationInFrames} />
              )}
            </AbsoluteFill>
          </Sequence>
        );
      })}

      {/* OutroCard tùy chọn nếu OUTRO_SEC > 0 */}
      {hasDedicatedOutro && (
        <Sequence
          from={manifest.totalDurationInFrames - manifest.outroDurationFrames}
          durationInFrames={manifest.outroDurationFrames}
          name="OutroCard"
        >
          <ClosingSignature
            durationInFrames={manifest.outroDurationFrames}
            standalone
          />
        </Sequence>
      )}

      {/* Viền vignette điện ảnh siêu mảnh giữ trọn khung hình 16:9 */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 64%, rgba(12, 9, 7, 0.34) 100%)',
        }}
      />

      {/* Màn fade-in đầu phim & fade-out cuối phim */}
      {curtainOpacity > 0.001 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#100D0B',
            opacity: curtainOpacity,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
