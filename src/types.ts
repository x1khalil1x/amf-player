export type Track = {
  id: string;
  title: string;
  src: string; // public HTTPS URL (CDN, etc.)
  artwork?: string;
  duration?: number;
  peaks?: string; // URL for precomputed peaks (Wavesurfer later)
  hls?: string; // optional .m3u8 url (future)
  artist?: string;
  album?: string;
  tags?: string[];
};


