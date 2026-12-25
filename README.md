# Kaset

A music streaming app built with React, TypeScript, Vite, and the Web Audio API.

## Features

- **Real-time Web Audio playback**: Every catalog track is synthesized live with chords, basslines, melodies, drum grooves, and optional vinyl texture, plus full support for importing local audio files (MP3, WAV, M4A, OGG, FLAC).
- **Playlists**: Browse curated playlists, create and edit custom playlists with cover artwork presets, add or remove tracks, search and filter the catalog, and reorder tracks via drag-and-drop or arrow controls. All changes persist in `localStorage`.
- **Now Playing**: Persistent right-hand Now Playing panel on desktop and expandable full-screen Now Playing view with dynamic artwork tinting, real-time `AnalyserNode` canvas visualizer, clickable synced lyrics, and interactive Up Next queue.
- **Keyboard shortcuts**: `Space` to play/pause, `←`/`→` to seek 5s, `Ctrl/Cmd` + `←`/`→` for previous/next track, `M` to mute, `L` to like, `F` to toggle full-screen Now Playing.

## Development

```bash
npm install
npm run dev
npm run build
```
