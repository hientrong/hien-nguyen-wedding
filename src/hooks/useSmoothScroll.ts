import { useEffect, useRef } from 'react';
import Lenis from 'lenis';

export const MODAL_LOCK_EVENT = 'wedding:modal-lock';

/**
 * Ngưỡng kích hoạt tự động cuộn trọn section tiếp theo / trước đó:
 * 0.24 = 24% (nằm chính giữa khoảng 20%–30% chiều cao khung nhìn/section).
 */
const SNAP_THRESHOLD = 0.24;
const SNAP_DURATION_SEC = 0.78;
const POST_SNAP_COOLDOWN_MS = 280;

export function emitModalLock(locked: boolean): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<boolean>(MODAL_LOCK_EVENT, { detail: locked })
  );
}

let activeLenis: Lenis | null = null;
let isProgrammaticJump = false;
let programmaticResetTimer: number | null = null;

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function smoothScrollToSection(sectionId: string): void {
  const target = document.getElementById(sectionId);
  if (!target) return;

  isProgrammaticJump = true;
  if (programmaticResetTimer !== null) {
    window.clearTimeout(programmaticResetTimer);
  }

  if (activeLenis) {
    activeLenis.scrollTo(target, {
      offset: 0,
      duration: 1.05,
      easing: easeOutExpo,
      lock: true,
      force: true,
      onComplete: () => {
        programmaticResetTimer = window.setTimeout(() => {
          isProgrammaticJump = false;
        }, 180);
      },
    });
  } else {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    programmaticResetTimer = window.setTimeout(() => {
      isProgrammaticJump = false;
    }, 900);
  }
}

function isInsidePreventedScrollArea(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest('[data-lenis-prevent]') !== null;
}

function getSnapSections(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[data-snap-section]')
  );
}

function getDocumentTop(el: HTMLElement): number {
  return el.getBoundingClientRect().top + window.scrollY;
}

/**
 * Kết hợp Lenis Smooth Scroll + Smart Section Auto-Snap (ngưỡng 20–30%):
 * - Khi người dùng lướt làm lộ >= 24% section kế tiếp (hoặc section trước đó),
 *   tự động cuộn mượt và khóa chính xác vào toàn màn hình section đó.
 * - Chống lướt lố (overshoot) bằng cơ chế lock quán tính wheel/trackpad trong lúc snap
 *   + cooldown ngắn sau khi đáp xuống section.
 * - Tương thích section dài trên điện thoại: chỉ snap khi lướt qua ranh giới section mới,
 *   và không giật tay khi ngón tay vẫn đang giữ màn hình cảm ứng.
 */
export function useSmoothScroll(enabled: boolean): void {
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: easeOutExpo,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
      syncTouch: false,
      touchMultiplier: 1.35,
    });

    activeLenis = lenis;

    let isModalLocked = false;
    let isSnapping = false;
    let isTouching = false;
    let touchStartY = 0;
    let lastTouchDirection: 1 | -1 | 0 = 0;
    let touchMomentumUntil = 0;
    let cooldownUntil = 0;
    let lastScrollY = window.scrollY;
    let lastDirection: 1 | -1 | 0 = 0;
    let snapSafetyTimer: number | null = null;
    let settleTouchTimer: number | null = null;

    const clearSnapSafety = () => {
      if (snapSafetyTimer !== null) {
        window.clearTimeout(snapSafetyTimer);
        snapSafetyTimer = null;
      }
    };

    const finishSnap = () => {
      clearSnapSafety();
      isSnapping = false;
      cooldownUntil = performance.now() + POST_SNAP_COOLDOWN_MS;
      lastScrollY = window.scrollY;
    };

    const snapToY = (targetY: number) => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const clampedY = Math.max(0, Math.min(targetY, maxScroll));

      // Tránh snap thừa nếu đã gần như khớp vị trí
      if (Math.abs(clampedY - window.scrollY) < 6) return;

      isSnapping = true;
      clearSnapSafety();

      // Safety fallback phòng trường hợp onComplete không được gọi khi resize
      snapSafetyTimer = window.setTimeout(
        finishSnap,
        SNAP_DURATION_SEC * 1000 + 220
      );

      lenis.scrollTo(clampedY, {
        duration: SNAP_DURATION_SEC,
        easing: easeOutExpo,
        lock: true,
        force: true,
        onComplete: finishSnap,
      });
    };

    /**
     * Đánh giá vị trí các section hiện tại để tự động khớp đúng section mục tiêu
     * khi người dùng đã cuộn vào >= 24% (khoảng 20–30%) của section tiếp theo / trước đó.
     */
    const evaluateSectionSnap = (direction: 1 | -1) => {
      if (
        isModalLocked ||
        isSnapping ||
        isProgrammaticJump ||
        isTouching ||
        performance.now() < cooldownUntil
      ) {
        return;
      }

      const sections = getSnapSections();
      if (sections.length < 2) return;

      const vh = window.innerHeight;
      if (vh <= 0) return;

      if (direction === 1) {
        // Đang cuộn XUỐNG: tìm section kế tiếp vừa đi vào từ mép dưới khung nhìn
        for (let i = 0; i < sections.length; i++) {
          const el = sections[i];
          const rect = el.getBoundingClientRect();

          // Mép trên section đang nằm trong viewport (chưa chạm đỉnh)
          if (rect.top > 8 && rect.top < vh) {
            const visibleHeight = vh - rect.top;
            const basis = Math.min(vh, Math.max(rect.height, 1));
            const ratio = visibleHeight / basis;

            if (ratio >= SNAP_THRESHOLD) {
              snapToY(getDocumentTop(el));
              return;
            }
          }
        }
      } else {
        // Đang cuộn LÊN: tìm section phía trên vừa lộ xuống từ mép trên khung nhìn
        for (let i = sections.length - 1; i >= 0; i--) {
          const el = sections[i];
          const rect = el.getBoundingClientRect();

          // Mép dưới section phía trên đang nằm trong viewport (chưa hiện hết đỉnh)
          if (rect.bottom > 8 && rect.bottom < vh - 8 && rect.top < -8) {
            const visibleHeight = rect.bottom;
            const basis = Math.min(vh, Math.max(rect.height, 1));
            const ratio = visibleHeight / basis;

            if (ratio >= SNAP_THRESHOLD) {
              const elTop = getDocumentTop(el);
              // Nếu section vừa 1 màn hình -> căn đúng mép trên section.
              // Nếu section cao hơn màn hình (VD trên mobile) -> căn đẹp xuống phần đáy section để đọc ngược tự nhiên.
              const targetY =
                rect.height > vh + 40
                  ? elTop + rect.height - vh
                  : elTop;
              snapToY(targetY);
              return;
            }
          }
        }
      }
    };

    // Chặn quán tính wheel/trackpad dư thừa trong lúc đang snap & cooldown để tuyệt đối không lướt lố sang section thứ 2
    const handleWheel = (event: WheelEvent) => {
      if (isModalLocked || isInsidePreventedScrollArea(event.target)) return;

      if (isSnapping || performance.now() < cooldownUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (Math.abs(event.deltaY) > 1) {
        lastDirection = event.deltaY > 0 ? 1 : -1;
      }
    };

    // Theo dõi chạm màn hình trên Mobile / Tablet để chỉ auto-snap sau khi nhấc tay (không giật khi đang kéo)
    const handleTouchStart = (event: TouchEvent) => {
      if (isModalLocked || isInsidePreventedScrollArea(event.target)) return;
      isTouching = true;
      touchStartY = event.touches[0]?.clientY ?? 0;
      lastTouchDirection = 0;
      if (settleTouchTimer !== null) {
        window.clearTimeout(settleTouchTimer);
        settleTouchTimer = null;
      }
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!isTouching) return;
      const currentY = event.touches[0]?.clientY ?? touchStartY;
      const dy = touchStartY - currentY;
      if (Math.abs(dy) > 8) {
        lastTouchDirection = dy > 0 ? 1 : -1;
        lastDirection = lastTouchDirection;
      }
    };

    const handleTouchEnd = () => {
      if (!isTouching) return;
      isTouching = false;
      touchMomentumUntil = performance.now() + 550;

      const dir = lastTouchDirection || lastDirection;
      if (dir !== 0) {
        // Kiểm tra ngay sau khi nhấc tay (phục vụ cú vuốt dừng tại 20–30%)
        settleTouchTimer = window.setTimeout(() => {
          evaluateSectionSnap(dir);
        }, 55);
      }
    };

    // Lắng nghe sự kiện cuộn từ Lenis (Desktop) và native scroll (Mobile momentum)
    lenis.on('scroll', ({ scroll, velocity }: { scroll: number; velocity: number }) => {
      const delta = scroll - lastScrollY;
      if (Math.abs(delta) > 0.5) {
        lastDirection = delta > 0 ? 1 : -1;
      }
      lastScrollY = scroll;

      if (isTouching || isSnapping || isProgrammaticJump || isModalLocked) {
        return;
      }

      const dir: 1 | -1 | 0 =
        velocity > 0.05 ? 1 : velocity < -0.05 ? -1 : lastDirection;

      if (dir !== 0) {
        evaluateSectionSnap(dir);
      }
    });

    const handleNativeTouchScroll = () => {
      if (
        isTouching ||
        isSnapping ||
        isProgrammaticJump ||
        isModalLocked ||
        performance.now() > touchMomentumUntil
      ) {
        return;
      }

      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      if (Math.abs(delta) > 0.5) {
        lastDirection = delta > 0 ? 1 : -1;
      }
      lastScrollY = currentY;

      if (lastDirection !== 0) {
        evaluateSectionSnap(lastDirection);
      }
    };

    const handleModalLock = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      isModalLocked = Boolean(custom.detail);
      if (isModalLocked) {
        clearSnapSafety();
        isSnapping = false;
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('scroll', handleNativeTouchScroll, { passive: true });
    window.addEventListener(MODAL_LOCK_EVENT, handleModalLock);

    const raf = (time: number) => {
      lenis.raf(time);
      rafRef.current = window.requestAnimationFrame(raf);
    };
    rafRef.current = window.requestAnimationFrame(raf);

    return () => {
      clearSnapSafety();
      if (settleTouchTimer !== null) {
        window.clearTimeout(settleTouchTimer);
      }
      window.removeEventListener('wheel', handleWheel, { capture: true });
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('scroll', handleNativeTouchScroll);
      window.removeEventListener(MODAL_LOCK_EVENT, handleModalLock);
      window.cancelAnimationFrame(rafRef.current);
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    };
  }, [enabled]);
}
