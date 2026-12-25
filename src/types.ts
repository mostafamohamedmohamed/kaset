export type ArtworkStyle =
  | 'horizon'
  | 'rings'
  | 'blocks'
  | 'prism'
  | 'waves'
  | 'orbit'
  | 'duet'
  | 'dusk';

export interface ArtworkSpec {
  style: ArtworkStyle;
  bg: string;
  primary: string;
  secondary: string;
  accent: string;
  seed: number;
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export type PadTimbre = 'sine' | 'triangle' | 'sawtooth' | 'rhodes';
export type DrumFeel = 'lofi' | 'pulse' | 'soft' | 'ambient' | 'groove';

export interface SynthConfig {
  bpm: number;
  rootMidi: number; // base key MIDI note, e.g., 57 = A3
  scale: number[]; // intervals from root
  chordProgression: number[][]; // 4 chords, each array of scale degrees
  melodyPattern: (number | null)[]; // 16-step melody degrees
  bassPattern: (number | null)[]; // 8-step bass degrees
  timbre: PadTimbre;
  drumFeel: DrumFeel;
  cutoff: number; // lowpass cutoff Hz
  swing: number; // 0 to 0.3
  vinylCrackle?: boolean;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: number;
  genre: string;
  duration: number; // seconds
  artwork: ArtworkSpec;
  lyrics: LyricLine[];
  synth?: SynthConfig;
  audioUrl?: string; // for user-imported local audio files
  isLocal?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  artwork: ArtworkSpec;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
  isSystem?: boolean;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type AppView =
  | { kind: 'home' }
  | { kind: 'search' }
  | { kind: 'library' }
  | { kind: 'liked' }
  | { kind: 'playlist'; playlistId: string };

export type RightPanelTab = 'queue' | 'lyrics';

export interface ToastMessage {
  id: number;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}
