import { weddingConfig } from '../config/weddingConfig';
import { resolveAssetUrl } from './imagePreloadService';

type AudioStateListener = (state: { isPlaying: boolean; hasError: boolean }) => void;

class BackgroundAudioService {
  private audio: HTMLAudioElement | null = null;
  private isPlaying = false;
  private hasError = false;
  private listeners = new Set<AudioStateListener>();

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;

    if (!this.audio) {
      try {
        const audio = new Audio(resolveAssetUrl(weddingConfig.audio.src));
        audio.loop = true;
        audio.preload = 'none';
        audio.volume = 0.65;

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
    const audio = this.ensureAudio();
    if (!audio) return false;

    try {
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
    if (!this.audio) return;
    try {
      this.audio.pause();
    } catch {
      // Ignore pause errors
    }
    this.isPlaying = false;
    this.emit();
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
