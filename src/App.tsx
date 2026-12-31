import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { IntroExperience } from './components/intro/IntroExperience';
import { InvitationMain } from './components/invitation/InvitationMain';
import { ToastContainer } from './components/ui/ToastContainer';
import { weddingConfig } from './config/weddingConfig';
import { audioService } from './services/audioService';
import {
  getPriorityPreloadUrls,
  preloadImages,
} from './services/imagePreloadService';
import { getGuestCodeFromUrl, verifyGuest } from './services/weddingApi';
import type {
  AccessGateStatus,
  IntroStage,
  ToastMessage,
  VerifiedGuest,
} from './types/wedding';

const VERIFYING_DURATION_MS = 600;
const RIPPLE_DURATION_MS = 1200;
const GREETING_DURATION_MS = 2200;

export function App() {
  const [accessStatus, setAccessStatus] = useState<AccessGateStatus>('LOADING');
  const [verifiedGuest, setVerifiedGuest] = useState<VerifiedGuest | null>(null);
  const [canRetryVerify, setCanRetryVerify] = useState(false);

  const [stage, setStage] = useState<IntroStage>('INPUT');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearStageTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const runVerification = useCallback(async () => {
    const code = getGuestCodeFromUrl();
    if (!code) {
      setVerifiedGuest(null);
      setCanRetryVerify(false);
      setAccessStatus('INVALID');
      return;
    }

    setAccessStatus('LOADING');
    setCanRetryVerify(false);

    const result = await verifyGuest(code);
    if (result.ok && result.guest) {
      setVerifiedGuest(result.guest);
      setAccessStatus('VALID');
      void preloadImages(getPriorityPreloadUrls());
    } else {
      setVerifiedGuest(null);
      // Cho phép thử lại nếu lỗi mạng tạm thời, không cho vào thiệp
      const isNetworkIssue =
        result.error !== undefined &&
        result.error !== 'Invalid guest code' &&
        result.error !== 'Unauthorized';
      setCanRetryVerify(isNetworkIssue);
      setAccessStatus('INVALID');
    }
  }, []);

  useEffect(() => {
    document.title = verifiedGuest
      ? weddingConfig.heroByEventType[verifiedGuest.eventType].pageTitle
      : weddingConfig.meta.pageTitle;
  }, [verifiedGuest]);

  useEffect(() => {
    void runVerification();
    return () => clearStageTimers();
  }, [runVerification, clearStageTimers]);

  const showToast = useCallback(
    (text: string, variant: ToastMessage['variant'] = 'default') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    []
  );

  /**
   * State Machine Choreography (chỉ chạy khi đã xác thực hợp lệ):
   * INPUT -> VERIFYING (0.6s) -> RIPPLE (1.2s) -> GREETING (2.2s) -> INVITATION
   */
  const handleOpenInvitation = useCallback(() => {
    if (accessStatus !== 'VALID' || !verifiedGuest || stage !== 'INPUT') return;

    clearStageTimers();

    // 1. Trigger audio playback inside direct user gesture (required on iOS/Zalo/Messenger)
    void audioService.play();

    // 2. Preload primary invitation images while intro choreography runs
    void preloadImages(getPriorityPreloadUrls());

    // 3. Begin choreography state machine
    setStage('VERIFYING');

    const t1 = window.setTimeout(() => {
      setStage('RIPPLE');
    }, VERIFYING_DURATION_MS);

    const t2 = window.setTimeout(() => {
      setStage('GREETING');
    }, VERIFYING_DURATION_MS + RIPPLE_DURATION_MS);

    const t3 = window.setTimeout(() => {
      setStage('INVITATION');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, VERIFYING_DURATION_MS + RIPPLE_DURATION_MS + GREETING_DURATION_MS);

    timersRef.current = [t1, t2, t3];
  }, [accessStatus, verifiedGuest, stage, clearStageTimers]);

  const handleReplayIntro = useCallback(() => {
    clearStageTimers();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStage('INPUT');
  }, [clearStageTimers]);

  const isInvitationUnlocked =
    accessStatus === 'VALID' && verifiedGuest !== null && stage === 'INVITATION';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-ivory text-charcoal">
        <AnimatePresence mode="wait">
          {!isInvitationUnlocked ? (
            <IntroExperience
              key="intro-experience"
              accessStatus={accessStatus}
              guest={verifiedGuest}
              stage={stage === 'INVITATION' ? 'INPUT' : stage}
              canRetry={canRetryVerify}
              onRetryVerify={runVerification}
              onOpenInvitation={handleOpenInvitation}
            />
          ) : (
            <InvitationMain
              key="invitation-main"
              guest={verifiedGuest}
              onGuestUpdated={setVerifiedGuest}
              onReplayIntro={handleReplayIntro}
              onShowToast={showToast}
            />
          )}
        </AnimatePresence>

        <ToastContainer toasts={toasts} />
      </div>
    </MotionConfig>
  );
}

export default App;
