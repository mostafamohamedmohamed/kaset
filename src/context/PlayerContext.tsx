import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { KasetAudioEngine } from '../audio/engine';
import { COVER_PRESETS, INITIAL_PLAYLISTS, INITIAL_TRACKS } from '../data/catalog';
import type {
  AppView,
  ArtworkSpec,
  Playlist,
  RepeatMode,
  RightPanelTab,
  ToastMessage,
  Track,
} from '../types';

const STORAGE_KEY = 'kaset-state-v1';

interface PersistedState {
  playlists: Playlist[];
  likedIds: string[];
  recentIds: string[];
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  rightPanelOpen: boolean;
}

function loadPersisted(): Partial<PersistedState> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

function shuffleArray<T>(items: T[], pinFirst?: T): T[] {
  const arr = pinFirst !== undefined ? items.filter((i) => i !== pinFirst) : [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return pinFirst !== undefined ? [pinFirst, ...arr] : arr;
}

interface PlayerContextValue {
  tracks: Track[];
  trackMap: Map<string, Track>;
  playlists: Playlist[];
  likedIds: string[];
  recentIds: string[];

  view: AppView;
  setView: (view: AppView) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  currentTrack: Track | null;
  contextLabel: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  queue: string[];
  queueIndex: number;

  rightPanelOpen: boolean;
  setRightPanelOpen: (open: boolean) => void;
  rightPanelTab: RightPanelTab;
  setRightPanelTab: (tab: RightPanelTab) => void;
  fullscreenOpen: boolean;
  setFullscreenOpen: (open: boolean) => void;

  getAnalyser: () => AnalyserNode | null;
  playTrack: (trackId: string, queueIds?: string[], contextName?: string) => void;
  playPlaylist: (playlistId: string, shuffleStart?: boolean) => void;
  playLiked: (shuffleStart?: boolean) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;

  toggleLike: (trackId: string) => void;
  isLiked: (trackId: string) => boolean;

  addToQueue: (trackId: string) => void;
  playNext: (trackId: string) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIndex: number, toIndex: number) => void;

  createPlaylist: (name: string, description: string, artwork: ArtworkSpec, initialTrackIds?: string[]) => Playlist;
  updatePlaylist: (id: string, patch: Partial<Pick<Playlist, 'name' | 'description' | 'artwork'>>) => void;
  deletePlaylist: (id: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTrack: (playlistId: string, fromIndex: number, toIndex: number) => void;

  importLocalFiles: (files: FileList | File[]) => Promise<void>;

  toasts: ToastMessage[];
  showToast: (text: string, actionLabel?: string, onAction?: () => void) => void;

  playlistModalState: { open: boolean; editingId?: string; seedTrackId?: string };
  openCreatePlaylist: (seedTrackId?: string) => void;
  openEditPlaylist: (playlistId: string) => void;
  closePlaylistModal: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const persisted = useMemo(() => loadPersisted(), []);

  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [playlists, setPlaylists] = useState<Playlist[]>(() =>
    persisted.playlists && persisted.playlists.length > 0 ? persisted.playlists : INITIAL_PLAYLISTS
  );
  const [likedIds, setLikedIds] = useState<string[]>(() =>
    persisted.likedIds ?? ['trk-sodium-rain', 'trk-velvet-orbit', 'trk-sunday-vinyl']
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    persisted.recentIds ?? [
      'trk-sodium-rain',
      'trk-linen-light',
      'trk-velvet-orbit',
      'trk-blue-harbor',
      'trk-sunday-vinyl',
      'trk-paper-ferry',
    ]
  );

  const [view, setView] = useState<AppView>({ kind: 'home' });
  const [searchQuery, setSearchQuery] = useState('');

  const [queue, setQueue] = useState<string[]>(() => INITIAL_PLAYLISTS[0].trackIds);
  const [baseQueue, setBaseQueue] = useState<string[]>(() => INITIAL_PLAYLISTS[0].trackIds);
  const [queueIndex, setQueueIndex] = useState(0);
  const [contextLabel, setContextLabel] = useState('After hours');

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(INITIAL_TRACKS[0].duration);
  const [volume, setVolumeState] = useState(persisted.volume ?? 0.72);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(persisted.shuffle ?? false);
  const [repeat, setRepeat] = useState<RepeatMode>(persisted.repeat ?? 'all');

  const [rightPanelOpen, setRightPanelOpen] = useState(persisted.rightPanelOpen ?? true);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>('queue');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(1);

  const [playlistModalState, setPlaylistModalState] = useState<{
    open: boolean;
    editingId?: string;
    seedTrackId?: string;
  }>({ open: false });

  const trackMap = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of tracks) map.set(t.id, t);
    return map;
  }, [tracks]);

  const currentTrackId = queue[queueIndex] ?? null;
  const currentTrack = currentTrackId ? trackMap.get(currentTrackId) ?? null : null;

  const showToast = useCallback((text: string, actionLabel?: string, onAction?: () => void) => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev.slice(-2), { id, text, actionLabel, onAction }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Refs for latest state inside audio callbacks
  const stateRef = useRef({
    queue,
    queueIndex,
    repeat,
    trackMap,
    volume,
    isMuted,
  });
  stateRef.current = { queue, queueIndex, repeat, trackMap, volume, isMuted };

  const engineRef = useRef<KasetAudioEngine | null>(null);

  const advanceTrack = useCallback((direction: 1 | -1, autoEnded = false) => {
    const { queue: q, queueIndex: idx, repeat: rep, trackMap: map } = stateRef.current;
    if (q.length === 0) return;

    if (autoEnded && rep === 'one') {
      engineRef.current?.seek(0);
      engineRef.current?.resume();
      setIsPlaying(true);
      return;
    }

    let nextIdx = idx + direction;
    if (nextIdx >= q.length) {
      if (rep === 'all' || !autoEnded) {
        nextIdx = 0;
      } else {
        setIsPlaying(false);
        return;
      }
    } else if (nextIdx < 0) {
      nextIdx = q.length - 1;
    }

    const nextId = q[nextIdx];
    const nextTrack = map.get(nextId);
    if (!nextTrack) return;

    setQueueIndex(nextIdx);
    setCurrentTime(0);
    setDuration(nextTrack.duration);
    setIsPlaying(true);
    setRecentIds((prev) => [nextId, ...prev.filter((id) => id !== nextId)].slice(0, 12));
    engineRef.current?.loadAndPlay(nextTrack, 0, true);
  }, []);

  useEffect(() => {
    const engine = new KasetAudioEngine(
      (time, dur) => {
        setCurrentTime(time);
        setDuration(dur);
      },
      () => {
        advanceTrack(1, true);
      }
    );
    engine.setVolume(stateRef.current.volume, stateRef.current.isMuted);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [advanceTrack]);

  // Persist user data
  useEffect(() => {
    try {
      const sanitizedPlaylists = playlists.map((p) => ({
        ...p,
        trackIds: p.trackIds.filter((id) => !id.startsWith('local-')),
      }));
      const payload: PersistedState = {
        playlists: sanitizedPlaylists,
        likedIds: likedIds.filter((id) => !id.startsWith('local-')),
        recentIds: recentIds.filter((id) => !id.startsWith('local-')),
        volume,
        shuffle,
        repeat,
        rightPanelOpen,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [playlists, likedIds, recentIds, volume, shuffle, repeat, rightPanelOpen]);

  const getAnalyser = useCallback(() => engineRef.current?.getAnalyser() ?? null, []);

  const playTrack = useCallback(
    (trackId: string, queueIds?: string[], contextName?: string) => {
      const target = trackMap.get(trackId);
      if (!target) return;

      if (queueIds && queueIds.length > 0) {
        const clean = queueIds.filter((id) => trackMap.has(id));
        setBaseQueue(clean);
        const finalQueue = shuffle ? shuffleArray(clean, trackId) : clean;
        const idx = finalQueue.indexOf(trackId);
        setQueue(finalQueue);
        setQueueIndex(idx >= 0 ? idx : 0);
        if (contextName) setContextLabel(contextName);
      } else {
        const existingIdx = queue.indexOf(trackId);
        if (existingIdx >= 0) {
          if (existingIdx === queueIndex && currentTrackId === trackId) {
            // Toggle pause/resume on same active track
            if (isPlaying) {
              engineRef.current?.pause();
              setIsPlaying(false);
            } else {
              engineRef.current?.loadAndPlay(target, currentTime, true);
              setIsPlaying(true);
            }
            return;
          }
          setQueueIndex(existingIdx);
        } else {
          setQueue([trackId, ...queue]);
          setBaseQueue([trackId, ...baseQueue]);
          setQueueIndex(0);
        }
        if (contextName) setContextLabel(contextName);
      }

      setCurrentTime(0);
      setDuration(target.duration);
      setIsPlaying(true);
      setRecentIds((prev) => [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 12));
      engineRef.current?.loadAndPlay(target, 0, true);
    },
    [trackMap, shuffle, queue, queueIndex, currentTrackId, isPlaying, currentTime, baseQueue]
  );

  const playPlaylist = useCallback(
    (playlistId: string, shuffleStart = false) => {
      const pl = playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      const validIds = pl.trackIds.filter((id) => trackMap.has(id));
      if (validIds.length === 0) {
        showToast('Add tracks to this playlist to start listening');
        return;
      }
      setBaseQueue(validIds);
      if (shuffleStart) {
        const picked = validIds[Math.floor(Math.random() * validIds.length)];
        const shuffled = shuffleArray(validIds, picked);
        setShuffle(true);
        setQueue(shuffled);
        setQueueIndex(0);
        setContextLabel(pl.name);
        const t = trackMap.get(picked);
        if (t) {
          setCurrentTime(0);
          setDuration(t.duration);
          setIsPlaying(true);
          setRecentIds((prev) => [picked, ...prev.filter((id) => id !== picked)].slice(0, 12));
          engineRef.current?.loadAndPlay(t, 0, true);
        }
      } else {
        const nextQueue = shuffle ? shuffleArray(validIds) : validIds;
        const firstId = nextQueue[0];
        setQueue(nextQueue);
        setQueueIndex(0);
        setContextLabel(pl.name);
        const t = trackMap.get(firstId);
        if (t) {
          setCurrentTime(0);
          setDuration(t.duration);
          setIsPlaying(true);
          setRecentIds((prev) => [firstId, ...prev.filter((id) => id !== firstId)].slice(0, 12));
          engineRef.current?.loadAndPlay(t, 0, true);
        }
      }
    },
    [playlists, trackMap, shuffle, showToast]
  );

  const playLiked = useCallback(
    (shuffleStart = false) => {
      const validIds = likedIds.filter((id) => trackMap.has(id));
      if (validIds.length === 0) {
        showToast('Like a track to build your favorites list');
        return;
      }
      setBaseQueue(validIds);
      const nextQueue = shuffleStart || shuffle ? shuffleArray(validIds) : validIds;
      if (shuffleStart) setShuffle(true);
      const firstId = nextQueue[0];
      setQueue(nextQueue);
      setQueueIndex(0);
      setContextLabel('Liked tracks');
      const t = trackMap.get(firstId);
      if (t) {
        setCurrentTime(0);
        setDuration(t.duration);
        setIsPlaying(true);
        engineRef.current?.loadAndPlay(t, 0, true);
      }
    },
    [likedIds, trackMap, shuffle, showToast]
  );

  const togglePlayPause = useCallback(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      engineRef.current?.pause();
      setIsPlaying(false);
    } else {
      if (currentTime === 0) {
        engineRef.current?.loadAndPlay(currentTrack, 0, true);
      } else {
        engineRef.current?.resume();
      }
      setIsPlaying(true);
    }
  }, [currentTrack, isPlaying, currentTime]);

  const nextTrack = useCallback(() => advanceTrack(1, false), [advanceTrack]);

  const prevTrack = useCallback(() => {
    if (currentTime > 3) {
      engineRef.current?.seek(0);
      setCurrentTime(0);
      return;
    }
    advanceTrack(-1, false);
  }, [currentTime, advanceTrack]);

  const seek = useCallback((seconds: number) => {
    engineRef.current?.seek(seconds);
    setCurrentTime(seconds);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    const muted = clamped === 0;
    setIsMuted(muted);
    engineRef.current?.setVolume(clamped, muted);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      engineRef.current?.setVolume(volume, next);
      return next;
    });
  }, [volume]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const next = !prev;
      if (next) {
        const cur = queue[queueIndex];
        const shuffled = shuffleArray(baseQueue.length ? baseQueue : queue, cur);
        setQueue(shuffled);
        setQueueIndex(0);
      } else {
        const cur = queue[queueIndex];
        const restored = baseQueue.length ? baseQueue : queue;
        setQueue(restored);
        const idx = restored.indexOf(cur);
        setQueueIndex(idx >= 0 ? idx : 0);
      }
      return next;
    });
  }, [queue, queueIndex, baseQueue]);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const toggleLike = useCallback(
    (trackId: string) => {
      const t = trackMap.get(trackId);
      setLikedIds((prev) => {
        if (prev.includes(trackId)) {
          showToast(`Removed ${t?.title ?? 'track'} from liked tracks`);
          return prev.filter((id) => id !== trackId);
        }
        showToast(`Saved ${t?.title ?? 'track'} to liked tracks`);
        return [trackId, ...prev];
      });
    },
    [trackMap, showToast]
  );

  const isLiked = useCallback((trackId: string) => likedIds.includes(trackId), [likedIds]);

  const addToQueue = useCallback(
    (trackId: string) => {
      const t = trackMap.get(trackId);
      if (!t) return;
      setQueue((prev) => [...prev, trackId]);
      showToast(`Added ${t.title} to queue`);
    },
    [trackMap, showToast]
  );

  const playNext = useCallback(
    (trackId: string) => {
      const t = trackMap.get(trackId);
      if (!t) return;
      setQueue((prev) => {
        const copy = [...prev];
        copy.splice(queueIndex + 1, 0, trackId);
        return copy;
      });
      showToast(`Playing ${t.title} next`);
    },
    [trackMap, queueIndex, showToast]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      if (index === queueIndex) return;
      setQueue((prev) => prev.filter((_, i) => i !== index));
      if (index < queueIndex) {
        setQueueIndex((prev) => Math.max(0, prev - 1));
      }
    },
    [queueIndex]
  );

  const moveQueueItem = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex || fromIndex === queueIndex || toIndex === queueIndex) return;
      setQueue((prev) => {
        if (fromIndex < 0 || toIndex < 0 || fromIndex >= prev.length || toIndex >= prev.length) {
          return prev;
        }
        const copy = [...prev];
        const [moved] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, moved);
        return copy;
      });
    },
    [queueIndex]
  );

  const createPlaylist = useCallback(
    (name: string, description: string, artwork: ArtworkSpec, initialTrackIds: string[] = []) => {
      const pl: Playlist = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'Untitled playlist',
        description: description.trim(),
        artwork,
        trackIds: initialTrackIds,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setPlaylists((prev) => [pl, ...prev]);
      showToast(`Created ${pl.name}`);
      return pl;
    },
    [showToast]
  );

  const updatePlaylist = useCallback(
    (id: string, patch: Partial<Pick<Playlist, 'name' | 'description' | 'artwork'>>) => {
      setPlaylists((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p))
      );
      showToast('Playlist saved');
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      const pl = playlists.find((p) => p.id === id);
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      setView((prev) => (prev.kind === 'playlist' && prev.playlistId === id ? { kind: 'library' } : prev));
      showToast(`Deleted ${pl?.name ?? 'playlist'}`);
    },
    [playlists, showToast]
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      const pl = playlists.find((p) => p.id === playlistId);
      const t = trackMap.get(trackId);
      if (!pl || !t) return;
      if (pl.trackIds.includes(trackId)) {
        showToast(`Already in ${pl.name}`);
        return;
      }
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId ? { ...p, trackIds: [...p.trackIds, trackId], updatedAt: Date.now() } : p
        )
      );
      showToast(`Added ${t.title} to ${pl.name}`);
    },
    [playlists, trackMap, showToast]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      const pl = playlists.find((p) => p.id === playlistId);
      const t = trackMap.get(trackId);
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
            : p
        )
      );
      if (pl && t) {
        showToast(`Removed ${t.title} from ${pl.name}`);
      }
    },
    [playlists, trackMap, showToast]
  );

  const reorderPlaylistTrack = useCallback((playlistId: string, fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const copy = [...p.trackIds];
        if (fromIndex < 0 || toIndex < 0 || fromIndex >= copy.length || toIndex >= copy.length) return p;
        const [item] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, item);
        return { ...p, trackIds: copy, updatedAt: Date.now() };
      })
    );
  }, []);

  const importLocalFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name));
      if (list.length === 0) {
        showToast('Choose an audio file such as MP3, WAV, or M4A');
        return;
      }

      const added: Track[] = [];
      for (const file of list) {
        const url = URL.createObjectURL(file);
        const dur = await new Promise<number>((resolve) => {
          const audio = new Audio();
          audio.preload = 'metadata';
          audio.src = url;
          audio.onloadedmetadata = () => resolve(Number.isFinite(audio.duration) ? audio.duration : 180);
          audio.onerror = () => resolve(180);
        });
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        const parts = cleanName.split(' - ');
        const artist = parts.length > 1 ? parts[0].trim() : 'Local file';
        const title = parts.length > 1 ? parts.slice(1).join(' - ').trim() : cleanName.trim();
        const preset = COVER_PRESETS[Math.floor(Math.random() * COVER_PRESETS.length)];

        added.push({
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: title || 'Imported track',
          artist,
          album: 'Imported audio',
          year: new Date().getFullYear(),
          genre: 'Local',
          duration: dur,
          artwork: { ...preset, seed: Math.floor(Math.random() * 20) },
          lyrics: [],
          audioUrl: url,
          isLocal: true,
        });
      }

      setTracks((prev) => [...added, ...prev]);
      const first = added[0];
      showToast(
        added.length === 1 ? `Imported ${first.title}` : `Imported ${added.length} tracks`,
        'Play now',
        () => {
          setQueue((prev) => [first.id, ...prev]);
          setQueueIndex(0);
          setContextLabel('Imported audio');
          setCurrentTime(0);
          setDuration(first.duration);
          setIsPlaying(true);
          engineRef.current?.loadAndPlay(first, 0, true);
        }
      );
    },
    [showToast]
  );

  const openCreatePlaylist = useCallback((seedTrackId?: string) => {
    setPlaylistModalState({ open: true, seedTrackId });
  }, []);

  const openEditPlaylist = useCallback((playlistId: string) => {
    setPlaylistModalState({ open: true, editingId: playlistId });
  }, []);

  const closePlaylistModal = useCallback(() => {
    setPlaylistModalState({ open: false });
  }, []);

  const value: PlayerContextValue = {
    tracks,
    trackMap,
    playlists,
    likedIds,
    recentIds,
    view,
    setView,
    searchQuery,
    setSearchQuery,
    currentTrack,
    contextLabel,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    queue,
    queueIndex,
    rightPanelOpen,
    setRightPanelOpen,
    rightPanelTab,
    setRightPanelTab,
    fullscreenOpen,
    setFullscreenOpen,
    getAnalyser,
    playTrack,
    playPlaylist,
    playLiked,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    isLiked,
    addToQueue,
    playNext,
    removeFromQueue,
    moveQueueItem,
    createPlaylist,
    updatePlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    importLocalFiles,
    toasts,
    showToast,
    playlistModalState,
    openCreatePlaylist,
    openEditPlaylist,
    closePlaylistModal,
  };

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
