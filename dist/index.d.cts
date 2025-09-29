import * as zustand from 'zustand';

type Track = {
    id: string;
    title: string;
    src: string;
    artwork?: string;
    duration?: number;
    peaks?: string;
    hls?: string;
    artist?: string;
    album?: string;
    tags?: string[];
};

type Status = 'idle' | 'loading' | 'playing' | 'paused';
type PlayerState = {
    current?: Track;
    status: Status;
    time: number;
    duration: number;
    volume: number;
    endedAt: number;
};
type PlayerActions = {
    play: (track: Track) => Promise<void>;
    toggle: () => void;
    seek: (sec: number) => void;
    setVolume: (v: number) => void;
};
type UsePlayer = PlayerState & PlayerActions;
declare const playerStore: zustand.StoreApi<UsePlayer>;
declare const usePlayer: () => UsePlayer;

export { type Track, playerStore, usePlayer };
