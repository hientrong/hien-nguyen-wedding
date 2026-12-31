import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COUPLE_META } from '../data/milestones';
import { FONT_FAMILIES } from '../fonts';

/**
 * Chữ ký mở đầu thanh lịch ở phần trên của clip-01 (không chạm vào lower-third góc dưới-trái).
 */
export const OpeningWhisper: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const scale = height / 720;

  const start = Math.round(fps * 0.35);
  const fadeInEnd = Math.round(fps * 1.15);
  const fadeOutStart = Math.round(fps * 3.1);
  const end = Math.round(fps * 4.1);

  if (frame < start || frame > end) {
    return null;
  }

  const opacity = interpolate(
    frame,
    [start, fadeInEnd, fadeOutStart, end],
    [0, 1, 1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    }
  );

  const translateY = interpolate(frame, [start, fadeInEnd], [-10 * scale, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '28%',
          opacity: opacity * 0.85,
          background:
            'linear-gradient(to bottom, rgba(16, 13, 10, 0.52) 0%, rgba(16, 13, 10, 0) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: Math.round(16 * scale),
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: Math.round(2 * scale),
          opacity,
          transform: `translateY(${translateY.toFixed(2)}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONT_FAMILIES.sans,
            fontSize: Math.round(11 * scale),
            fontWeight: 500,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            color: '#F1D6A2',
            textShadow: '0 1px 10px rgba(0, 0, 0, 0.72)',
          }}
        >
          {COUPLE_META.eyebrow}
        </div>
        <div
          style={{
            fontFamily: FONT_FAMILIES.script,
            fontSize: Math.round(40 * scale),
            fontWeight: 400,
            color: '#FFFDF8',
            lineHeight: 1.12,
            textShadow: '0 3px 16px rgba(0, 0, 0, 0.65)',
          }}
        >
          {COUPLE_META.names}
        </div>
      </div>
    </AbsoluteFill>
  );
};

interface ClosingSignatureProps {
  durationInFrames: number;
  /** true nếu render dưới dạng card kết thúc riêng (outroDurationFrames > 0) */
  standalone?: boolean;
}

/**
 * Màn kết lãng mạn xuất hiện ở 3.4 giây cuối clip-10 (hoặc trên OutroCard riêng).
 */
export const ClosingSignature: React.FC<ClosingSignatureProps> = ({
  durationInFrames,
  standalone = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const scale = height / 720;

  const enterStart = standalone
    ? Math.round(fps * 0.25)
    : Math.max(0, durationInFrames - Math.round(fps * 3.4));
  const enterEnd = enterStart + Math.round(fps * 0.85);
  const fadeOutStart = Math.max(enterEnd + 1, durationInFrames - Math.round(fps * 1.0));

  if (frame < enterStart) {
    return null;
  }

  const rise = spring({
    frame: Math.max(0, frame - enterStart),
    fps,
    config: { damping: 20, stiffness: 90, mass: 1 },
  });

  const opacity = interpolate(
    frame,
    [enterStart, enterEnd, fadeOutStart, durationInFrames],
    [0, 1, 1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.quad),
    }
  );

  const backdropOpacity = interpolate(
    frame,
    [enterStart, enterEnd],
    [0, standalone ? 1 : 0.58],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  const translateY = interpolate(rise, [0, 1], [16 * scale, 0]);
  const lineWidth = interpolate(rise, [0, 1], [24 * scale, 150 * scale]);

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <AbsoluteFill
        style={{
          opacity: backdropOpacity,
          background: standalone
            ? 'radial-gradient(circle at center, #251E18 0%, #120E0B 100%)'
            : 'radial-gradient(circle at center, rgba(16, 12, 9, 0.55) 0%, rgba(12, 9, 7, 0.82) 100%)',
        }}
      />

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          padding: `0 ${Math.round(48 * scale)}px`,
          opacity,
          transform: `translateY(${translateY.toFixed(2)}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONT_FAMILIES.sans,
            fontSize: Math.round(13 * scale),
            fontWeight: 600,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            color: '#F4DCA9',
            padding: `${Math.round(5 * scale)}px ${Math.round(16 * scale)}px`,
            borderRadius: 999,
            backgroundColor: 'rgba(16, 12, 9, 0.48)',
            border: '1px solid rgba(235, 208, 155, 0.35)',
            marginBottom: Math.round(14 * scale),
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.65)',
          }}
        >
          Save The Date • {COUPLE_META.weddingDate}
        </div>

        <div
          style={{
            fontFamily: FONT_FAMILIES.script,
            fontSize: Math.round(78 * scale),
            fontWeight: 400,
            color: '#FFFDF8',
            lineHeight: 1.12,
            textShadow: '0 4px 24px rgba(0, 0, 0, 0.6)',
          }}
        >
          {COUPLE_META.names}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: Math.round(12 * scale),
            marginTop: Math.round(12 * scale),
            marginBottom: Math.round(12 * scale),
          }}
        >
          <div
            style={{
              width: Math.round(lineWidth),
              height: Math.max(1, Math.round(1.5 * scale)),
              background:
                'linear-gradient(90deg, rgba(235, 208, 155, 0) 0%, rgba(235, 208, 155, 0.9) 100%)',
            }}
          />
          <div
            style={{
              width: Math.round(7 * scale),
              height: Math.round(7 * scale),
              transform: 'rotate(45deg)',
              backgroundColor: '#E8C988',
            }}
          />
          <div
            style={{
              width: Math.round(lineWidth),
              height: Math.max(1, Math.round(1.5 * scale)),
              background:
                'linear-gradient(90deg, rgba(235, 208, 155, 0.9) 0%, rgba(235, 208, 155, 0) 100%)',
            }}
          />
        </div>

        <div
          style={{
            fontFamily: FONT_FAMILIES.serif,
            fontSize: Math.round(24 * scale),
            fontWeight: 500,
            color: 'rgba(255, 250, 242, 0.94)',
            letterSpacing: '0.03em',
            textShadow: '0 2px 14px rgba(0, 0, 0, 0.58)',
          }}
        >
          {COUPLE_META.closingTagline}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * IntroCard tùy chọn nếu người dùng đặt `INTRO_SEC > 0` khi chạy `npm run probe`.
 */
export const StandaloneIntroCard: React.FC<{ durationInFrames: number }> = ({
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const scale = height / 720;

  const opacity = interpolate(
    frame,
    [0, Math.round(fps * 0.7), Math.max(1, durationInFrames - Math.round(fps * 0.6)), durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at center, #251E18 0%, #110D0A 100%)',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          opacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: Math.round(10 * scale),
        }}
      >
        <div
          style={{
            fontFamily: FONT_FAMILIES.sans,
            fontSize: Math.round(14 * scale),
            letterSpacing: '0.28em',
            textTransform: 'uppercase',
            color: '#EBD09B',
          }}
        >
          {COUPLE_META.eyebrow}
        </div>
        <div
          style={{
            fontFamily: FONT_FAMILIES.script,
            fontSize: Math.round(82 * scale),
            color: '#FFFDF8',
          }}
        >
          {COUPLE_META.names}
        </div>
      </div>
    </AbsoluteFill>
  );
};
