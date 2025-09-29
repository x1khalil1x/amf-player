import type { Howl } from 'howler';
import type { Track } from './types';

const isBrowser = typeof window !== 'undefined';

class AudioEngine {
  private howl: Howl | null = null;

  private async importHowler() {
    const mod = await import('howler');
    return mod;
  }

  async load(track: Track, html5: boolean = true): Promise<void> {
    if (!isBrowser) {
      return; // SSR-safe: no-op
    }

    // Unload previous sound if any
    if (this.howl) {
      try {
        this.howl.unload();
      } catch {
        // ignore
      }
      this.howl = null;
    }

    const { Howl: HowlCtor } = await this.importHowler();

    // Prefer HLS url if provided (future: HLS-specific handling)
    const src = track.hls ? track.hls : track.src;

    await new Promise<void>((resolve, reject) => {
      try {
        this.howl = new HowlCtor({
          src: [src],
          html5,
          preload: true,
          onload: () => resolve(),
          onloaderror: (_id, err) => reject(new Error(String(err))),
        }) as unknown as Howl;
      } catch (e) {
        reject(e as Error);
      }
    });
  }

  play(): void {
    if (!isBrowser || !this.howl) return;
    this.howl.play();
  }

  pause(): void {
    if (!isBrowser || !this.howl) return;
    this.howl.pause();
  }

  stop(): void {
    if (!isBrowser || !this.howl) return;
    this.howl.stop();
  }

  seek(positionSeconds?: number): number {
    if (!isBrowser || !this.howl) return 0;
    if (typeof positionSeconds === 'number') {
      // Set and return the new position
      // @ts-expect-error howler types allow both get/set via same method
      return this.howl.seek(positionSeconds) as number;
    }
    // Get current position
    // @ts-expect-error howler types allow both get/set via same method
    const pos = this.howl.seek() as number;
    return typeof pos === 'number' && !Number.isNaN(pos) ? pos : 0;
  }

  duration(): number {
    if (!isBrowser || !this.howl) return 0;
    const d = this.howl.duration();
    return typeof d === 'number' && !Number.isNaN(d) ? d : 0;
  }

  setVolume(v: number): void {
    if (!isBrowser) return;
    const volume = Math.max(0, Math.min(1, v));
    if (this.howl) {
      this.howl.volume(volume);
    } else {
      // If no active howl yet, set global volume (will apply to future Howls)
      void this.importHowler().then((mod) => mod.Howler.volume(volume));
    }
  }

  getVolume(): number {
    if (!isBrowser) return 1;
    if (this.howl) {
      return this.howl.volume();
    }
    // Fallback to global howler volume
    // Note: if howler not yet imported, default to 1
    return 1;
  }

  onEnd(callback: () => void): void {
    if (!isBrowser || !this.howl) return;
    this.howl.on('end', callback);
  }
}

export const audioEngine = new AudioEngine();
export { isBrowser };


