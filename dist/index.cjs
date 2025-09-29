"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  playerStore: () => playerStore,
  usePlayer: () => usePlayer
});
module.exports = __toCommonJS(index_exports);

// src/store.ts
var import_zustand = require("zustand");
var import_vanilla = require("zustand/vanilla");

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
var playerStore = (0, import_vanilla.createStore)((set, get) => ({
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
var usePlayer = () => (0, import_zustand.useStore)(playerStore);
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  playerStore,
  usePlayer
});
//# sourceMappingURL=index.cjs.map