import { motion } from 'framer-motion';

interface OrnamentalLineArtProps {
  fading?: boolean;
}

/**
 * Đường line-art SVG mảnh đối xứng hai bên với luồng sáng vàng champagne
 * chạy dọc theo đường dẫn bằng stroke-dasharray & stroke-dashoffset.
 */
export function OrnamentalLineArt({ fading = false }: OrnamentalLineArtProps) {
  const renderSideSvg = (side: 'left' | 'right') => {
    const isRight = side === 'right';
    const gradId = `champagne-beam-${side}`;
    const glowId = `champagne-glow-${side}`;

    return (
      <svg
        viewBox="0 0 260 900"
        fill="none"
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 h-full w-[34vw] max-w-[280px] min-w-[110px] select-none ${
          isRight ? 'right-0 -scale-x-100' : 'left-0'
        }`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#C5A059" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#E6CC94" stopOpacity="1" />
            <stop offset="100%" stopColor="#C5A059" stopOpacity="0.2" />
          </linearGradient>
          <filter id={glowId} x="-30%" y="-10%" width="160%" height="120%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Base fine architectural line-art paths */}
        <g stroke="#DFD6C7" strokeWidth="1" strokeLinecap="round">
          <path d="M 38 0 C 38 190, 156 260, 146 450 C 136 640, 38 710, 38 900" />
          <path d="M 82 0 C 82 165, 204 280, 184 450 C 164 620, 82 735, 82 900" />
          <path d="M 14 140 C 78 195, 118 320, 102 450 C 86 580, 78 705, 14 760" />
          {/* Delicate botanical leaf stems */}
          <path d="M 146 450 C 175 428, 205 426, 224 450 C 205 474, 175 472, 146 450 Z" />
          <path d="M 118 286 C 142 268, 166 268, 178 284" />
          <path d="M 118 614 C 142 632, 166 632, 178 616" />
        </g>

        {/* Subtle diamond accents */}
        <g fill="#C5A059" fillOpacity="0.45">
          <polygon points="146,445 151,450 146,455 141,450" />
          <circle cx="184" cy="450" r="2.2" />
          <circle cx="102" cy="450" r="1.8" />
        </g>

        {/* Flowing champagne gold light beams (stroke-dasharray + stroke-dashoffset) */}
        <path
          d="M 38 0 C 38 190, 156 260, 146 450 C 136 640, 38 710, 38 900"
          stroke={`url(#${gradId})`}
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeDasharray="130 870"
          filter={`url(#${glowId})`}
          className="animate-beam-flow"
        />

        <path
          d="M 82 0 C 82 165, 204 280, 184 450 C 164 620, 82 735, 82 900"
          stroke={`url(#${gradId})`}
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeDasharray="95 905"
          filter={`url(#${glowId})`}
          className="animate-beam-flow-reverse"
        />

        <path
          d="M 14 140 C 78 195, 118 320, 102 450 C 86 580, 78 705, 14 760"
          stroke="#C5A059"
          strokeOpacity="0.6"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeDasharray="70 930"
          className="animate-beam-flow-slow"
        />
      </svg>
    );
  };

  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: fading ? 0 : 1 }}
      transition={{ duration: fading ? 0.45 : 0.9, ease: 'easeOut' }}
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      {/* Subtle top and bottom champagne hairline frames */}
      <div className="absolute inset-x-8 top-6 hidden h-px bg-gradient-to-r from-transparent via-champagne/30 to-transparent sm:block" />
      <div className="absolute inset-x-8 bottom-6 hidden h-px bg-gradient-to-r from-transparent via-champagne/30 to-transparent sm:block" />

      {renderSideSvg('left')}
      {renderSideSvg('right')}
    </motion.div>
  );
}
