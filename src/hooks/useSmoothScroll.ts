import { useEffect, useRef } from 'react';
import Lenis from 'lenis';

export const MODAL_LOCK_EVENT = 'wedding:modal-lock';

/**
 * Ngưỡng kích hoạt tự động cuộn trọn section tiếp theo / trước đó:
 * 0.24 = 24% (nằm chính giữa khoảng 20%–30% chiều cao khung nhìn/section).
 */
const SNAP_THRESHOLD = 0.24;
const SNAP_DURATION_SEC = 0.78;
const POST_SNAP_COOLDOWN_MS = 300;
const MOBILE_IDLE_DEBOUNCE_MS = 140;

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
      duration: 1.0,
      easing: easeOutExpo,
      lock: true,
      force: true,
      onComplete: () => {
        programmaticResetTimer = window.setTimeout(() => {
          isProgrammaticJump = false;
        }, 200);
      },
    });
  } else {
    const top = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: 'smooth' });
    programmaticResetTimer = window.setTimeout(() => {
      isProgrammaticJump = false;
    }, 850);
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
 * Tìm tọa độ Y mục tiêu của section cần auto-snap theo hướng cuộn (1: xuống, -1: lên)
 * khi section lân cận đã lộ vào khung nhìn >= SNAP_THRESHOLD (24%).
 */
function findSnapTargetY(direction: 1 | -1): number | null {
  const sections = getSnapSections();
  if (sections.length < 2) return null;

  const vh = window.innerHeight;
  if (vh <= 0) return null;

  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - vh
  );

  if (direction === 1) {
    // Cuộn XUỐNG: tìm section kế tiếp vừa đi vào từ mép dưới viewport
    for (let i = 0; i < sections.length; i++) {
      const el = sections[i];
      const rect = el.getBoundingClientRect();

      if (rect.top > 12 && rect.top < vh) {
        const visibleHeight = vh - rect.top;
        const basis = Math.min(vh, Math.max(rect.height, 1));
        const ratio = visibleHeight / basis;

        if (ratio >= SNAP_THRESHOLD) {
          const targetY = Math.max(0, Math.min(getDocumentTop(el), maxScroll));
          return Math.abs(targetY - window.scrollY) > 12 ? targetY : null;
        }
      }
    }
  } else {
    // Cuộn LÊN: tìm section phía trên vừa lộ xuống từ mép trên viewport
    for (let i = sections.length - 1; i >= 0; i--) {
      const el = sections[i];
      const rect = el.getBoundingClientRect();

      if (rect.bottom > 12 && rect.bottom < vh - 12 && rect.top < -12) {
        const visibleHeight = rect.bottom;
        const basis = Math.min(vh, Math.max(rect.height, 1));
        const ratio = visibleHeight / basis;

        if (ratio >= SNAP_THRESHOLD) {
          const elTop = getDocumentTop(el);
          // Nếu section cao hơn màn hình (VD trên điện thoại) -> căn mượt vào phần đáy section để đọc ngược tự nhiên
          const rawTarget =
            rect.height > vh + 48 ? elTop + rect.height - vh : elTop;
          const targetY = Math.max(0, Math.min(rawTarget, maxScroll));
          return Math.abs(targetY - window.scrollY) > 12 ? targetY : null;
        }
      }
    }
  }

  return null;
}

/**
 * Kiến trúc cuộn tách biệt chuẩn cho Desktop vs Mobile (chống giật / khựng 100%):
 *
 * - **Mobile / Touch (iOS Safari, Android Chrome, Zalo WebView):**
 *   Không dùng JS RAF (Lenis) tranh giành với quán tính native của hệ điều hành.
 *   Đợi quán tính vuốt native dừng hẳn (`scrollend` hoặc idle 140ms) rồi thực hiện
 *   DUY NHẤT 1 lần `window.scrollTo({ top, behavior: 'smooth' })` cho mỗi lượt chạm
 *   (`hasSnappedForGesture = true`), triệt tiêu hoàn toàn hiện tượng giật lên xuống.
 *
 * - **Desktop / Trackpad (pointer: fine):**
 *   Dùng Lenis smooth wheel + capture-phase wheel lock để snap ngay tại ngưỡng 24%
 *   và chống lướt lố sang section thứ 2.
 */
export function useSmoothScroll(enabled: boolean): void {
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
    const isTouchPrimary =
      window.matchMedia('(pointer: coarse)').matches && !hasFinePointer;

    let isModalLocked = false;

    // =========================================================================
    // NHÁNH 1: ĐIỆN THOẠI / TABLET CẢM ỨNG (100% Native Compositor + Single-Shot Snap)
    // =========================================================================
    if (isTouchPrimary) {
      let isTouching = false;
      let gestureStartScrollY = window.scrollY;
      let hasSnappedForGesture = true;
      let isNativeSnapping = false;
      let idleTimer: number | null = null;
      let snapUnlockTimer: number | null = null;

      const clearTimers = () => {
        if (idleTimer !== null) {
          window.clearTimeout(idleTimer);
          idleTimer = null;
        }
        if (snapUnlockTimer !== null) {
          window.clearTimeout(snapUnlockTimer);
          snapUnlockTimer = null;
        }
      };

      const runMobileSettledSnap = () => {
        if (
          isTouching ||
          isModalLocked ||
          isProgrammaticJump ||
          isNativeSnapping ||
          hasSnappedForGesture
        ) {
          return;
        }

        const netDelta = window.scrollY - gestureStartScrollY;
        // Chỉ snap nếu người dùng thực sự đã vuốt > 24px
        if (Math.abs(netDelta) < 24) {
          hasSnappedForGesture = true;
          return;
        }

        const direction: 1 | -1 = netDelta > 0 ? 1 : -1;
        const targetY = findSnapTargetY(direction);

        // Khóa cứng: mỗi lượt vuốt chỉ đánh giá/snap TỐI ĐA 1 LẦN duy nhất -> không bao giờ giật lên xuống!
        hasSnappedForGesture = true;

        if (targetY !== null) {
          isNativeSnapping = true;
          window.scrollTo({ top: targetY, behavior: 'smooth' });
          snapUnlockTimer = window.setTimeout(() => {
            isNativeSnapping = false;
          }, 600);
        }
      };

      const scheduleIdleCheck = () => {
        if (idleTimer !== null) {
          window.clearTimeout(idleTimer);
        }
        idleTimer = window.setTimeout(runMobileSettledSnap, MOBILE_IDLE_DEBOUNCE_MS);
      };

      const handleTouchStart = (event: TouchEvent) => {
        if (isModalLocked || isInsidePreventedScrollArea(event.target)) return;
        clearTimers();
        isTouching = true;
        isNativeSnapping = false;
        hasSnappedForGesture = false;
        gestureStartScrollY = window.scrollY;
      };

      const handleTouchEnd = () => {
        if (!isTouching) return;
        isTouching = false;
        scheduleIdleCheck();
      };

      const handleScroll = () => {
        if (isTouching || isModalLocked || isProgrammaticJump || isNativeSnapping) {
          return;
        }
        if (!hasSnappedForGesture) {
          // Tiếp tục lùi timer khi quán tính cuộn native vẫn đang trôi
          scheduleIdleCheck();
        }
      };

      const handleScrollEnd = () => {
        if (isNativeSnapping) {
          isNativeSnapping = false;
          if (snapUnlockTimer !== null) {
            window.clearTimeout(snapUnlockTimer);
            snapUnlockTimer = null;
          }
          return;
        }
        if (!isTouching && !hasSnappedForGesture) {
          if (idleTimer !== null) {
            window.clearTimeout(idleTimer);
            idleTimer = null;
          }
          runMobileSettledSnap();
        }
      };

      const handleModalLock = (event: Event) => {
        const custom = event as CustomEvent<boolean>;
        isModalLocked = Boolean(custom.detail);
        if (isModalLocked) {
          clearTimers();
          isNativeSnapping = false;
          hasSnappedForGesture = true;
        }
      };

      window.addEventListener('touchstart', handleTouchStart, { passive: true });
      window.addEventListener('touchend', handleTouchEnd, { passive: true });
      window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('scrollend', handleScrollEnd, { passive: true });
      window.addEventListener(MODAL_LOCK_EVENT, handleModalLock);

      return () => {
        clearTimers();
        window.removeEventListener('touchstart', handleTouchStart);
        window.removeEventListener('touchend', handleTouchEnd);
        window.removeEventListener('touchcancel', handleTouchEnd);
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('scrollend', handleScrollEnd);
        window.removeEventListener(MODAL_LOCK_EVENT, handleModalLock);
      };
    }

    // =========================================================================
    // NHÁNH 2: DESKTOP / TRACKPAD (Lenis Smooth Wheel + Capture Overshoot Lock)
    // =========================================================================
    const lenis = new Lenis({
      duration: 1.05,
      easing: easeOutExpo,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
      syncTouch: false,
    });

    activeLenis = lenis;

    let isSnapping = false;
    let isTouching = false;
    let cooldownUntil = 0;
    let lastScrollY = window.scrollY;
    let lastDirection: 1 | -1 | 0 = 0;
    let snapSafetyTimer: number | null = null;
    let hybridIdleTimer: number | null = null;
    let hybridStartScrollY = window.scrollY;
    let hybridSnapped = true;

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

    const snapDesktopToY = (targetY: number) => {
      isSnapping = true;
      clearSnapSafety();

      snapSafetyTimer = window.setTimeout(
        finishSnap,
        SNAP_DURATION_SEC * 1000 + 220
      );

      lenis.scrollTo(targetY, {
        duration: SNAP_DURATION_SEC,
        easing: easeOutExpo,
        lock: true,
        force: true,
        onComplete: finishSnap,
      });
    };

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

    // Hỗ trợ máy tính bảng / laptop cảm ứng lai (hybrid)
    const handleTouchStart = (event: TouchEvent) => {
      if (isModalLocked || isInsidePreventedScrollArea(event.target)) return;
      isTouching = true;
      hybridSnapped = false;
      hybridStartScrollY = window.scrollY;
      if (hybridIdleTimer !== null) {
        window.clearTimeout(hybridIdleTimer);
        hybridIdleTimer = null;
      }
    };

    const handleTouchEnd = () => {
      if (!isTouching) return;
      isTouching = false;
      hybridIdleTimer = window.setTimeout(() => {
        if (isTouching || hybridSnapped || isSnapping || isModalLocked) return;
        const delta = window.scrollY - hybridStartScrollY;
        hybridSnapped = true;
        if (Math.abs(delta) < 24) return;
        const targetY = findSnapTargetY(delta > 0 ? 1 : -1);
        if (targetY !== null) {
          snapDesktopToY(targetY);
        }
      }, MOBILE_IDLE_DEBOUNCE_MS);
    };

    lenis.on('scroll', ({ scroll, velocity }: { scroll: number; velocity: number }) => {
      const delta = scroll - lastScrollY;
      if (Math.abs(delta) > 0.5) {
        lastDirection = delta > 0 ? 1 : -1;
      }
      lastScrollY = scroll;

      if (
        isTouching ||
        isSnapping ||
        isProgrammaticJump ||
        isModalLocked ||
        performance.now() < cooldownUntil
      ) {
        return;
      }

      const dir: 1 | -1 | 0 =
        velocity > 0.05 ? 1 : velocity < -0.05 ? -1 : lastDirection;

      if (dir !== 0) {
        const targetY = findSnapTargetY(dir);
        if (targetY !== null) {
          snapDesktopToY(targetY);
        }
      }
    });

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

    window.addEventListener('wheel', handleWheel, {
      passive: false,
      capture: true,
    });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener(MODAL_LOCK_EVENT, handleModalLock);

    const raf = (time: number) => {
      lenis.raf(time);
      rafRef.current = window.requestAnimationFrame(raf);
    };
    rafRef.current = window.requestAnimationFrame(raf);

    return () => {
      clearSnapSafety();
      if (hybridIdleTimer !== null) {
        window.clearTimeout(hybridIdleTimer);
      }
      window.removeEventListener('wheel', handleWheel, { capture: true });
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener(MODAL_LOCK_EVENT, handleModalLock);
      window.cancelAnimationFrame(rafRef.current);
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    };
  }, [enabled]);
}
