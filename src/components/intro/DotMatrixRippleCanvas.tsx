import { useEffect, useRef } from 'react';

interface DotMatrixRippleCanvasProps {
  /** Kích hoạt sóng chấm lan tỏa từ tâm */
  active: boolean;
  /** Tổng thời gian lan tỏa (ms) — mặc định 1200ms */
  durationMs?: number;
}

const DOT_SPACING = 18;
const MAX_DOT_RADIUS = 2.5;
const WAVE_HALF_WIDTH = 92;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * HTML5 Canvas thuần tạo hiệu ứng sóng chấm Dot-Matrix Ripple:
 * - Lưới chấm cách nhau chính xác 18px, căn đối xứng từ tâm màn hình
 * - Hỗ trợ window.devicePixelRatio (Retina / 3x mobile displays)
 * - Vòng sóng màu vàng champagne (#C5A059) lan tỏa hết đường chéo theo easeOutCubic
 * - Chấm đạt kích thước lớn nhất 2.5px tại đỉnh sóng và thu nhỏ mượt về 0px ở hai mép sóng
 */
export function DotMatrixRippleCanvas({
  active,
  durationMs = 1200,
}: DotMatrixRippleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const setupCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupCanvasSize();
    window.addEventListener('resize', setupCanvasSize, { passive: true });

    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const rawProgress = Math.min(elapsed / durationMs, 1);
      const easedProgress = easeOutCubic(rawProgress);

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      // Quãng đường tối đa từ tâm tới góc xa nhất (nửa đường chéo) + bề rộng sóng để thoát hoàn toàn khỏi màn hình
      const halfDiagonal = Math.hypot(cx, cy);
      const currentRadius = easedProgress * (halfDiagonal + WAVE_HALF_WIDTH * 1.15);

      const minRadius = Math.max(0, currentRadius - WAVE_HALF_WIDTH);
      const maxRadius = currentRadius + WAVE_HALF_WIDTH;
      const minRadiusSq = minRadius * minRadius;
      const maxRadiusSq = maxRadius * maxRadius;

      // Làm mờ nhẹ ở những khung hình cuối cho cảm giác tan vào không gian kem ấm
      const tailFade =
        rawProgress > 0.82 ? Math.max(0, 1 - (rawProgress - 0.82) / 0.18) : 1;

      // Căn lưới điểm 18px sao cho có điểm đúng tại tâm (cx, cy)
      const offsetX = cx % DOT_SPACING;
      const offsetY = cy % DOT_SPACING;

      const startCol = Math.max(
        0,
        Math.floor((cx - maxRadius - offsetX) / DOT_SPACING)
      );
      const endCol = Math.min(
        Math.ceil(width / DOT_SPACING),
        Math.ceil((cx + maxRadius - offsetX) / DOT_SPACING)
      );
      const startRow = Math.max(
        0,
        Math.floor((cy - maxRadius - offsetY) / DOT_SPACING)
      );
      const endRow = Math.min(
        Math.ceil(height / DOT_SPACING),
        Math.ceil((cy + maxRadius - offsetY) / DOT_SPACING)
      );

      for (let row = startRow; row <= endRow; row++) {
        const y = offsetY + row * DOT_SPACING;
        const dy = y - cy;
        const dySq = dy * dy;

        if (dySq > maxRadiusSq) continue;

        for (let col = startCol; col <= endCol; col++) {
          const x = offsetX + col * DOT_SPACING;
          const dx = x - cx;
          const distSq = dx * dx + dySq;

          if (distSq < minRadiusSq || distSq > maxRadiusSq) continue;

          const dist = Math.sqrt(distSq);
          const delta = Math.abs(dist - currentRadius);
          if (delta >= WAVE_HALF_WIDTH) continue;

          // Hình chuông cosine mượt: đỉnh sóng = 1 -> bán kính 2.5px, 2 mép sóng = 0 -> 0px
          const normalized = delta / WAVE_HALF_WIDTH;
          const bell = Math.cos(normalized * Math.PI * 0.5);
          const shaped = Math.pow(bell, 1.35);

          const dotRadius = MAX_DOT_RADIUS * shaped;
          if (dotRadius < 0.08) continue;

          const alpha = (0.18 + 0.78 * shaped) * tailFade;
          // Ánh vàng champagne sáng nhẹ ở phần đỉnh sóng
          const isCrest = shaped > 0.78;
          ctx.fillStyle = isCrest
            ? `rgba(214, 179, 106, ${alpha.toFixed(3)})`
            : `rgba(197, 160, 89, ${alpha.toFixed(3)})`;

          ctx.beginPath();
          ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (rawProgress < 1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setupCanvasSize);
    };
  }, [active, durationMs]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 block h-full w-full"
    />
  );
}
