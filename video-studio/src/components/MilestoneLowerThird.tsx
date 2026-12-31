import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { ClipMilestone } from '../data/milestones';
import { FONT_FAMILIES } from '../fonts';

interface MilestoneLowerThirdProps {
  milestone: ClipMilestone;
  durationInFrames: number;
  /** Với clip-10 khi không có outro rời, ẩn lower-third sớm hơn để nhường chỗ cho closing signature */
  exitEarlyFrames?: number;
}

export const MilestoneLowerThird: React.FC<MilestoneLowerThirdProps> = ({
  milestone,
  durationInFrames,
  exitEarlyFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();

  // Tỷ lệ đồng bộ cho cả 1280x720 (scale=1) và 1920x1080 (scale=1.5)
  const scale = height / 720;
  const isShortClip = durationInFrames <= Math.round(fps * 5.2);

  const enterStart = isShortClip ? Math.round(fps * 0.3) : Math.round(fps * 0.65);
  const exitDuration = isShortClip ? Math.round(fps * 0.45) : Math.round(fps * 0.65);
  const tailBuffer = isShortClip ? Math.round(fps * 0.3) : Math.round(fps * 0.75);
  const exitEnd = Math.max(
    enterStart + Math.round(fps * 1.4),
    durationInFrames - tailBuffer - exitEarlyFrames
  );
  const exitStart = Math.max(enterStart + Math.round(fps * 0.8), exitEnd - exitDuration);

  if (frame < enterStart - 2 || frame > exitEnd + 2) {
    return null;
  }

  const enterSpring = spring({
    frame: Math.max(0, frame - enterStart),
    fps,
    config: {
      damping: 22,
      stiffness: 120,
      mass: 0.9,
    },
  });

  const enterOpacity = interpolate(
    frame,
    [enterStart, enterStart + Math.round(fps * 0.45)],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic),
    }
  );

  const exitOpacity = interpolate(frame, [exitStart, exitEnd], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  const masterOpacity = Math.min(enterOpacity, exitOpacity);

  const exitDriftY = interpolate(frame, [exitStart, exitEnd], [0, 10 * scale], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.quad),
  });

  const translateY = interpolate(enterSpring, [0, 1], [18 * scale, 0]) + exitDriftY;
  const barScaleY = interpolate(enterSpring, [0, 1], [0.15, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const subtitleOpacity = interpolate(
    frame,
    [enterStart + Math.round(fps * 0.14), enterStart + Math.round(fps * 0.6)],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    }
  );

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Lớp tối dịu ở mép dưới giúp chữ tiếng Việt luôn nổi rõ trên cả cảnh sáng lẫn cảnh đêm */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '36%',
          opacity: masterOpacity,
          background:
            'linear-gradient(to top, rgba(16, 13, 10, 0.62) 0%, rgba(16, 13, 10, 0.24) 55%, rgba(16, 13, 10, 0) 100%)',
        }}
      />

      {/* Thẻ Lower-third phong cách biên tập phim cưới tối giản sang trọng */}
      <div
        style={{
          position: 'absolute',
          left: Math.round(48 * scale),
          bottom: Math.round(42 * scale),
          maxWidth: Math.round(680 * scale),
          opacity: masterOpacity,
          transform: `translateY(${translateY.toFixed(2)}px)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'stretch',
            gap: Math.round(16 * scale),
            padding: `${Math.round(14 * scale)}px ${Math.round(24 * scale)}px ${Math.round(15 * scale)}px ${Math.round(18 * scale)}px`,
            borderRadius: Math.round(14 * scale),
            backgroundColor: 'rgba(18, 15, 12, 0.56)',
            backdropFilter: `blur(${Math.round(10 * scale)}px)`,
            WebkitBackdropFilter: `blur(${Math.round(10 * scale)}px)`,
            border: '1px solid rgba(232, 207, 156, 0.28)',
            boxShadow: `0 ${Math.round(14 * scale)}px ${Math.round(34 * scale)}px rgba(0, 0, 0, 0.34)`,
          }}
        >
          {/* Thanh nhấn vàng champagne */}
          <div
            style={{
              width: Math.max(3, Math.round(3.5 * scale)),
              borderRadius: Math.round(4 * scale),
              background:
                'linear-gradient(180deg, #F3DFAF 0%, #C9A35B 55%, rgba(197, 160, 89, 0.35) 100%)',
              transform: `scaleY(${barScaleY.toFixed(3)})`,
              transformOrigin: 'top center',
              flexShrink: 0,
            }}
          />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: Math.round(4 * scale),
            }}
          >
            {/* Dòng địa điểm / mốc (chỉ hiển thị icon ghim vị trí + tên địa điểm, không hiện năm) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: Math.round(7 * scale),
                fontFamily: FONT_FAMILIES.sans,
                fontSize: Math.round(13.5 * scale),
                fontWeight: 600,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#EDD19B',
                lineHeight: 1.25,
                textShadow: '0 1px 6px rgba(0, 0, 0, 0.45)',
              }}
            >
              <svg
                width={Math.round(14 * scale)}
                height={Math.round(14 * scale)}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  filter: 'drop-shadow(0 0 6px rgba(229, 195, 129, 0.55))',
                }}
              >
                <path
                  d="M12 21C12 21 18.5 14.9 18.5 9.8C18.5 6.1 15.6 3.2 12 3.2C8.4 3.2 5.5 6.1 5.5 9.8C5.5 14.9 12 21 12 21Z"
                  stroke="#EDD19B"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="9.8" r="2.2" fill="#E5C381" />
              </svg>
              <span>{milestone.location}</span>
            </div>

            {/* Tiêu đề chính tiếng Việt (Playfair Display) */}
            <div
              style={{
                fontFamily: FONT_FAMILIES.serif,
                fontSize: Math.round(31 * scale),
                fontWeight: 600,
                color: '#FFFDF8',
                lineHeight: 1.2,
                letterSpacing: '0.01em',
                textShadow: '0 2px 14px rgba(0, 0, 0, 0.52)',
              }}
            >
              {milestone.title}
            </div>

            {/* Phụ đề mô tả (Be Vietnam Pro) */}
            <div
              style={{
                opacity: subtitleOpacity,
                fontFamily: FONT_FAMILIES.sans,
                fontSize: Math.round(16 * scale),
                fontWeight: 400,
                color: 'rgba(250, 246, 239, 0.88)',
                lineHeight: 1.4,
                letterSpacing: '0.01em',
                textShadow: '0 1px 8px rgba(0, 0, 0, 0.5)',
              }}
            >
              {milestone.subtitle}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
