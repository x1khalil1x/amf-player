import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { audioEngine, isBrowser } from './audioEngine';
import type { Track } from './types';

export type Status = 'idle' | 'loading' | 'playing' | 'paused';

type PlayerState = {
  current?: Track;
  status: Status;
  time: number;
  duration: number;
  volume: number;
  endedAt: number; // increments when a track ends
};

type PlayerActions = {
  play: (track: Track) => Promise<void>;
  toggle: () => void;
  seek: (sec: number) => void;
  setVolume: (v: number) => void;
};

export type UsePlayer = PlayerState & PlayerActions;

let rafId: number | null = null;

function startTick(get: () => UsePlayer, set: (partial: Partial<UsePlayer>) => void) {
  if (!isBrowser || typeof window.requestAnimationFrame !== 'function') return;
  const tick = () => {
    const { status } = get();
    if (status !== 'playing') {
      rafId = null;
      return;
    }
    const t = audioEngine.seek();
    set({ time: t });
    rafId = window.requestAnimationFrame(tick);
  };
  if (rafId == null) {
    rafId = window.requestAnimationFrame(tick);
  }
}

function stopTick() {
  if (!isBrowser || typeof window.cancelAnimationFrame !== 'function') return;
  if (rafId != null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
}

const initialState: PlayerState = {
  current: undefined,
  status: 'idle',
  time: 0,
  duration: 0,
  volume: 1,
  endedAt: 0,
};

export const playerStore = createStore<UsePlayer>((set, get) => ({
  ...initialState,

  play: async (track: Track) => {
    set({ status: 'loading', current: track });
    try {
      await audioEngine.load(track, true);
      const duration = audioEngine.duration();
      set({ duration, time: 0 });
      audioEngine.play();
      set({ status: 'playing' });
      // Attach end handler to bump endedAt so consumers can react
      audioEngine.onEnd(() => {
        set((s) => ({ status: 'paused', time: 0, endedAt: s.endedAt + 1 }));
      });
      // Persist last track id
      if (isBrowser) {
        try {
          localStorage.setItem('amf-player:lastTrackId', track.id);
          localStorage.setItem('amf-player:lastTitle', track.title ?? '');
        } catch {}
      }
      startTick(get, (partial) => set(partial as Partial<UsePlayer>));
    } catch (e) {
      // On error, reset to idle
      set({ status: 'idle' });
      throw e;
    }
  },

  toggle: () => {
    const { status } = get();
    if (status === 'playing') {
      audioEngine.pause();
      set({ status: 'paused' });
      stopTick();
    } else if (status === 'paused') {
      audioEngine.play();
      set({ status: 'playing' });
      startTick(get, (partial) => set(partial as Partial<UsePlayer>));
    } else if (status === 'idle' || status === 'loading') {
      // no-op without an explicit track; caller should call play(track)
    }
  },

  seek: (sec: number) => {
    const clamped = Math.max(0, sec);
    const newPos = audioEngine.seek(clamped);
    set({ time: newPos });
    if (isBrowser) {
      try {
        localStorage.setItem('amf-player:lastTime', String(newPos));
      } catch {}
    }
  },

  setVolume: (v: number) => {
    const volume = Math.max(0, Math.min(1, v));
    audioEngine.setVolume(volume);
    set({ volume });
    if (isBrowser) {
      try {
        localStorage.setItem('amf-player:volume', String(volume));
      } catch {}
    }
  },
}));

export const usePlayer = () => useStore(playerStore);


