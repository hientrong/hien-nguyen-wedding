import { weddingConfig } from '../config/weddingConfig';
import { resolveAssetUrl } from './imagePreloadService';

type AudioStateListener = (state: { isPlaying: boolean; hasError: boolean }) => void;

const DEFAULT_BGM_VOLUME = 0.65;

class BackgroundAudioService {
  private audio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private hasError = false;
  private fadeTimerId: number | null = null;
  private listeners = new Set<AudioStateListener>();

  private cancelFade(): void {
    if (this.fadeTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.fadeTimerId);
      this.fadeTimerId = null;
    }
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;

    if (!this.audio) {
      try {
        const audio = new Audio(resolveAssetUrl(weddingConfig.audio.src));
        audio.loop = true;
        audio.preload = 'none';
        audio.volume = DEFAULT_BGM_VOLUME;

        audio.addEventListener('play', () => {
          this.isPlaying = true;
          this.hasError = false;
          this.emit();
        });

        audio.addEventListener('pause', () => {
          this.isPlaying = false;
          this.emit();
        });

        audio.addEventListener('error', () => {
          this.cancelFade();
          this.isPlaying = false;
          this.hasError = true;
          this.emit();
        });

        this.audio = audio;
      } catch {
        this.hasError = true;
        this.emit();
        return null;
      }
    }

    return this.audio;
  }

  private emit(): void {
    const snapshot = { isPlaying: this.isPlaying, hasError: this.hasError };
    this.listeners.forEach((listener) => listener(snapshot));
  }

  subscribe(listener: AudioStateListener): () => void {
    this.listeners.add(listener);
    listener({ isPlaying: this.isPlaying, hasError: this.hasError });
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Call directly inside a user tap/click handler to satisfy mobile browser
   * (iOS Safari, Zalo, Messenger) autoplay policies.
   */
  async play(): Promise<boolean> {
    this.cancelFade();
    const audio = this.ensureAudio();
    if (!audio) return false;

    try {
      audio.volume = DEFAULT_BGM_VOLUME;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        await playPromise;
      }
      this.isPlaying = true;
      this.hasError = false;
      this.emit();
      return true;
    } catch {
      // Safe fallback when audio file is not yet placed or browser blocks playback
      this.isPlaying = false;
      if (audio.error) {
        this.hasError = true;
      }
      this.emit();
      return false;
    }
  }

  pause(): void {
    this.cancelFade();
    if (!this.audio) return;
    try {
      this.audio.pause();
      this.audio.volume = DEFAULT_BGM_VOLUME;
    } catch {
      // Ignore pause errors
    }
    this.isPlaying = false;
    this.emit();
  }

  /**
   * Fade-out nhẹ (mặc định 300ms) rồi tạm dừng BGM khi video câu chuyện bắt đầu phát.
   * Nếu `play()` được gọi lại trong lúc đang fade, quá trình fade sẽ bị hủy ngay lập tức.
   */
  pauseWithFade(durationMs = 300): void {
    this.cancelFade();
    if (!this.audio || this.audio.paused) {
      this.isPlaying = false;
      this.emit();
      return;
    }

    if (typeof window === 'undefined' || durationMs <= 0) {
      this.pause();
      return;
    }

    // Cập nhật ngay trạng thái UI để nút nhạc nền không bị trễ và tránh race condition
    this.isPlaying = false;
    this.emit();

    const audio = this.audio;
    const startVolume = audio.volume;
    const stepMs = 25;
    const totalSteps = Math.max(1, Math.round(durationMs / stepMs));
    let currentStep = 0;

    this.fadeTimerId = window.setInterval(() => {
      currentStep += 1;
      const progress = Math.min(1, currentStep / totalSteps);
      try {
        audio.volume = Math.max(0, startVolume * (1 - progress));
      } catch {
        // Một số WebView không cho chỉnh volume bằng JS -> dừng ngay
        this.pause();
        return;
      }

      if (progress >= 1) {
        this.cancelFade();
        try {
          audio.pause();
          audio.volume = DEFAULT_BGM_VOLUME;
        } catch {
          // Ignore pause errors
        }
      }
    }, stepMs);
  }

  async toggle(): Promise<{ playing: boolean; failed: boolean }> {
    if (this.isPlaying) {
      this.pause();
      return { playing: false, failed: false };
    }
    const ok = await this.play();
    return { playing: ok, failed: !ok };
  }

  getState(): { isPlaying: boolean; hasError: boolean } {
    return { isPlaying: this.isPlaying, hasError: this.hasError };
  }
}

export const audioService = new BackgroundAudioService();
