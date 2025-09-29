# amf-player

A framework-agnostic, reusable audio core built on Howler.js with a global state powered by Zustand. Exported as a small TypeScript library you can import across multiple sites. No React UI included yet.

## Features
- Howler.js engine (no React dependency)
- Centralized player state via Zustand
- Clean API: `play(track)`, `toggle()`, `seek(sec)`, `setVolume(v)`
- SSR-safe (guards window usage)
- TS build via `tsup` (ESM, CJS, and d.ts)

## Install

```
npm install amf-player howler zustand
npm install -D typescript tsup @types/howler eslint prettier
```

If you haven’t initialized TypeScript yet:

```
npx tsc --init
```

## Basic usage

```ts
import { usePlayer, type Track } from 'amf-player';

const demo: Track = {
  id: 'demo',
  title: 'Demo Track',
  src: 'https://cdn.example.com/audio/demo.mp3',
};

// In your app (client-side only)
const { play, toggle, status, time, duration, setVolume, seek } = usePlayer();

// Example usage
await play(demo);
toggle(); // pause/play
seek(42); // seconds
setVolume(0.8);
```

## SSR note
Only call player functions on the client. The library guards window usage, but audio can’t play on the server.

## CORS note
Audio URLs must be public HTTPS with `Access-Control-Allow-Origin: *`.

## Scripts
- `npm run build` → builds to `dist/` with ESM, CJS, and types
- `npm run dev` → watch mode
- `npm run lint` → ESLint
- `npm run format` → Prettier

## Example catalog
`catalog/catalog.json`

```json
{
  "tracks": [
    {
      "id": "aurora",
      "title": "Aurora",
      "artist": "AMF",
      "src": "https://cdn.example.com/audio/aurora.mp3",
      "artwork": "https://cdn.example.com/art/aurora_512.webp",
      "peaks": "https://cdn.example.com/peaks/aurora.json",
      "duration": 213,
      "tags": ["electronic", "ambient"]
    }
  ]
}
```

## Roadmap / Next steps
- Add a React docked player component (consuming `usePlayer`)
- Integrate Wavesurfer for a visual timeline (use `peaks` when available)
- Crossfade and HLS playback options
- Persist volume and last track/time

