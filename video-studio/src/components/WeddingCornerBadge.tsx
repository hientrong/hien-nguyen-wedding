import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { FONT_FAMILIES } from '../fonts';

/**
 * Huy hiệu đám cưới cố định góc dưới bên phải xuyên suốt toàn bộ 19 clip
 * (clip-01..clip-10 và trans-01-02..trans-09-10):
 * - Thiết kế đồng bộ 100% với thẻ Lower-third góc trái (nền tối ấm mờ đục + viền vàng champagne mảnh)
 * - Đo thực tế trên 19 clip 1280×720: logo ngôi sao Gemini nằm ở vùng `bottom: 96px–144px, right: 96px–144px`.
 * - Đặt badge tại `bottom: 90px, right: 48px` (cân xứng với lề `left: 48px` của Lower-third)
 *   với kích thước tối thiểu `120px × 60px` (phủ `bottom: 90px–150px, right: 48px–168px`)
 *   để che kín 100% logo Gemini và tự động scale chuẩn khi render 1920×1080.
 */
export const WeddingCornerBadge: React.FC = () => {
  const { height } = useVideoConfig();
  const scale = height / 720;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 50 }}>
      <div
        style={{
          position: 'absolute',
          bottom: Math.round(90 * scale),
          right: Math.round(48 * scale),
          zIndex: 50,
          minWidth: Math.round(120 * scale),
          height: Math.round(60 * scale),
          padding: `0 ${Math.round(18 * scale)}px`,
          borderRadius: Math.round(14 * scale),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: Math.round(10 * scale),
          // Nền tối ấm đủ đục để che kín 100% điểm sáng logo Gemini phía dưới
          background:
            'linear-gradient(135deg, rgba(28, 22, 18, 0.97) 0%, rgba(22, 17, 14, 0.95) 100%)',
          backdropFilter: `blur(${Math.round(8 * scale)}px)`,
          WebkitBackdropFilter: `blur(${Math.round(8 * scale)}px)`,
          border: '1px solid rgba(197, 160, 89, 0.65)',
          boxShadow: `0 ${Math.round(10 * scale)}px ${Math.round(26 * scale)}px rgba(8, 6, 4, 0.6), inset 0 1px 0 rgba(243, 223, 175, 0.16)`,
        }}
      >
        {/* Icon đôi nhẫn cưới / trái tim mảnh màu vàng champagne */}
        <svg
          width={Math.round(20 * scale)}
          height={Math.round(20 * scale)}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          style={{ flexShrink: 0 }}
        >
          <path
            d="M12 20.2C12 20.2 4.5 15.3 4.5 9.6C4.5 7.05 6.45 5.2 8.8 5.2C10.25 5.2 11.45 5.95 12 7.05C12.55 5.95 13.75 5.2 15.2 5.2C17.55 5.2 19.5 7.05 19.5 9.6C19.5 15.3 12 20.2 12 20.2Z"
            stroke="#C5A059"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="11.2" r="1.45" fill="#E8C988" />
        </svg>

        {/* Thanh phân cách champagne mảnh */}
        <span
          aria-hidden="true"
          style={{
            width: 1,
            height: Math.round(18 * scale),
            background:
              'linear-gradient(180deg, rgba(197, 160, 89, 0) 0%, rgba(197, 160, 89, 0.55) 50%, rgba(197, 160, 89, 0) 100%)',
            flexShrink: 0,
          }}
        />

        {/* Monogram H & N (Playfair Display) */}
        <span
          style={{
            fontFamily: FONT_FAMILIES.serif,
            fontSize: Math.round(18 * scale),
            fontWeight: 600,
            letterSpacing: '0.09em',
            color: '#FFFDF8',
            lineHeight: 1,
            whiteSpace: 'nowrap',
            textShadow: '0 1px 6px rgba(0, 0, 0, 0.5)',
          }}
        >
          H{' '}
          <span
            style={{
              color: '#C5A059',
              fontStyle: 'italic',
              fontWeight: 500,
            }}
          >
            &amp;
          </span>{' '}
          N
        </span>
      </div>
    </AbsoluteFill>
  );
};
