import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { IntroExperience } from './components/intro/IntroExperience';
import { InvitationMain } from './components/invitation/InvitationMain';
import { ToastContainer } from './components/ui/ToastContainer';
import { weddingConfig } from './config/weddingConfig';
import { audioService } from './services/audioService';
import {
  getGuestNameFromUrl,
  getPriorityPreloadUrls,
  preloadImages,
} from './services/imagePreloadService';
import type { IntroStage, ToastMessage } from './types/wedding';

const VERIFYING_DURATION_MS = 600;
const RIPPLE_DURATION_MS = 1200;
const GREETING_DURATION_MS = 2200;

export function App() {
  const [stage, setStage] = useState<IntroStage>('INPUT');
  const [guestNameInput, setGuestNameInput] = useState<string>(() =>
    getGuestNameFromUrl()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearStageTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    document.title = weddingConfig.meta.pageTitle;
    return () => clearStageTimers();
  }, [clearStageTimers]);

  const showToast = useCallback(
    (text: string, variant: ToastMessage['variant'] = 'default') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 2800);
    },
    []
  );

  const resolvedGuestName =
    guestNameInput.trim() || weddingConfig.intro.defaultGuestName;

  /**
   * State Machine Choreography:
   * INPUT -> VERIFYING (0.6s) -> RIPPLE (1.2s) -> GREETING (2.2s) -> INVITATION
   */
  const handleOpenInvitation = useCallback(() => {
    if (stage !== 'INPUT') return;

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
  }, [stage, clearStageTimers]);

  const handleReplayIntro = useCallback(() => {
    clearStageTimers();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStage('INPUT');
  }, [clearStageTimers]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-ivory text-charcoal">
        <AnimatePresence mode="wait">
          {stage !== 'INVITATION' ? (
            <IntroExperience
              key="intro-experience"
              stage={stage}
              guestNameInput={guestNameInput}
              resolvedGuestName={resolvedGuestName}
              onGuestNameChange={setGuestNameInput}
              onOpenInvitation={handleOpenInvitation}
            />
          ) : (
            <InvitationMain
              key="invitation-main"
              guestName={resolvedGuestName}
              initialRsvpName={guestNameInput.trim()}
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
