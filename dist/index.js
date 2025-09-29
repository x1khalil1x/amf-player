// src/store.ts
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

// src/audioEngine.ts
var isBrowser = typeof window !== "undefined";
var AudioEngine = class {
  constructor() {
    this.howl = null;
  }
  async importHowler() {
    const mod = await import("howler");
    return mod;
  }
  async load(track, html5 = true) {
    if (!isBrowser) {
      return;
    }
    if (this.howl) {
      try {
        this.howl.unload();
      } catch {
      }
      this.howl = null;
    }
    const { Howl: HowlCtor } = await this.importHowler();
    const src = track.hls ? track.hls : track.src;
    await new Promise((resolve, reject) => {
      try {
        this.howl = new HowlCtor({
          src: [src],
          html5,
          preload: true,
          onload: () => resolve(),
          onloaderror: (_id, err) => reject(new Error(String(err)))
        });
      } catch (e) {
        reject(e);
      }
    });
  }
  play() {
    if (!isBrowser || !this.howl) return;
    this.howl.play();
  }
  pause() {
    if (!isBrowser || !this.howl) return;
    this.howl.pause();
  }
  stop() {
    if (!isBrowser || !this.howl) return;
    this.howl.stop();
  }
  seek(positionSeconds) {
    if (!isBrowser || !this.howl) return 0;
    if (typeof positionSeconds === "number") {
      return this.howl.seek(positionSeconds);
    }
    const pos = this.howl.seek();
    return typeof pos === "number" && !Number.isNaN(pos) ? pos : 0;
  }
  duration() {
    if (!isBrowser || !this.howl) return 0;
    const d = this.howl.duration();
    return typeof d === "number" && !Number.isNaN(d) ? d : 0;
  }
  setVolume(v) {
    if (!isBrowser) return;
    const volume = Math.max(0, Math.min(1, v));
    if (this.howl) {
      this.howl.volume(volume);
    } else {
      void this.importHowler().then((mod) => mod.Howler.volume(volume));
    }
  }
  getVolume() {
    if (!isBrowser) return 1;
    if (this.howl) {
      return this.howl.volume();
    }
    return 1;
  }
  onEnd(callback) {
    if (!isBrowser || !this.howl) return;
    this.howl.on("end", callback);
  }
};
var audioEngine = new AudioEngine();

// src/store.ts
var rafId = null;
function startTick(get, set) {
  if (!isBrowser || typeof window.requestAnimationFrame !== "function") return;
  const tick = () => {
    const { status } = get();
    if (status !== "playing") {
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
  if (!isBrowser || typeof window.cancelAnimationFrame !== "function") return;
  if (rafId != null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
}
var initialState = {
  current: void 0,
  status: "idle",
  time: 0,
  duration: 0,
  volume: 1,
  endedAt: 0
};
var playerStore = createStore((set, get) => ({
  ...initialState,
  play: async (track) => {
    set({ status: "loading", current: track });
    try {
      await audioEngine.load(track, true);
      const duration = audioEngine.duration();
      set({ duration, time: 0 });
      audioEngine.play();
      set({ status: "playing" });
      audioEngine.onEnd(() => {
        set((s) => ({ status: "paused", time: 0, endedAt: s.endedAt + 1 }));
      });
      if (isBrowser) {
        try {
          localStorage.setItem("amf-player:lastTrackId", track.id);
          localStorage.setItem("amf-player:lastTitle", track.title ?? "");
        } catch {
        }
      }
      startTick(get, (partial) => set(partial));
    } catch (e) {
      set({ status: "idle" });
      throw e;
    }
  },
  toggle: () => {
    const { status } = get();
    if (status === "playing") {
      audioEngine.pause();
      set({ status: "paused" });
      stopTick();
    } else if (status === "paused") {
      audioEngine.play();
      set({ status: "playing" });
      startTick(get, (partial) => set(partial));
    } else if (status === "idle" || status === "loading") {
    }
  },
  seek: (sec) => {
    const clamped = Math.max(0, sec);
    const newPos = audioEngine.seek(clamped);
    set({ time: newPos });
    if (isBrowser) {
      try {
        localStorage.setItem("amf-player:lastTime", String(newPos));
      } catch {
      }
    }
  },
  setVolume: (v) => {
    const volume = Math.max(0, Math.min(1, v));
    audioEngine.setVolume(volume);
    set({ volume });
    if (isBrowser) {
      try {
        localStorage.setItem("amf-player:volume", String(volume));
      } catch {
      }
    }
  }
}));
var usePlayer = () => useStore(playerStore);
export {
  playerStore,
  usePlayer
};
//# sourceMappingURL=index.js.map