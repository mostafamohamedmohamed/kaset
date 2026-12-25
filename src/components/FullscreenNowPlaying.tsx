import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ChevronDown,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { formatTime } from '../utils/format';
import { AddToPlaylistMenu } from './AddToPlaylistMenu';
import { Artwork } from './Artwork';
import { Visualizer } from './Visualizer';

export function FullscreenNowPlaying() {
  const {
    fullscreenOpen,
    setFullscreenOpen,
    currentTrack,
    trackMap,
    queue,
    queueIndex,
    contextLabel,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeat,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seek,
    toggleShuffle,
    cycleRepeat,
    toggleLike,
    isLiked,
    playTrack,
    removeFromQueue,
  } = usePlayer();

  const [tab, setTab] = useState<'lyrics' | 'queue'>('lyrics');
  const activeLyricRef = useRef<HTMLButtonElement | null>(null);

  const activeLyricIdx = useMemo(() => {
    if (!currentTrack || currentTrack.lyrics.length === 0) return -1;
    let idx = 0;
    for (let i = 0; i < currentTrack.lyrics.length; i++) {
      if (currentTime >= currentTrack.lyrics[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [currentTrack, currentTime]);

  useEffect(() => {
    if (fullscreenOpen && tab === 'lyrics' && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [activeLyricIdx, fullscreenOpen, tab]);

  if (!fullscreenOpen || !currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isLiked(currentTrack.id);
  const upNextEntries = queue
    .map((id, idx) => ({ id, idx, track: trackMap.get(id) }))
    .filter((entry) => entry.idx > queueIndex && entry.track);

  return (
    <div className="fullscreen-np" role="dialog" aria-modal="true" aria-label="Full screen Now Playing">
      <div
        className="fullscreen-wash"
        style={{
          background: `radial-gradient(circle at 30% 35%, ${currentTrack.artwork.primary}, transparent 60%), radial-gradient(circle at 75% 65%, ${currentTrack.artwork.accent}, transparent 65%)`,
        }}
      />

      <header className="fullscreen-header">
        <div className="fullscreen-context">
          <span className="fullscreen-context-label">Playing from</span>
          <span className="fullscreen-context-name">{contextLabel}</span>
        </div>

        <button
          type="button"
          className="btn-secondary"
          style={{ height: 36, padding: '0 14px' }}
          onClick={() => setFullscreenOpen(false)}
          aria-label="Minimize Now Playing"
        >
          <ChevronDown size={17} />
          Close
        </button>
      </header>

      <div className="fullscreen-body">
        <div className="fullscreen-art-col">
          <div className={`fullscreen-art-frame ${isPlaying ? '' : 'paused'}`}>
            <Artwork spec={currentTrack.artwork} size="100%" />
          </div>

          <div className="fullscreen-track-meta">
            <h1 className="fullscreen-track-title">{currentTrack.title}</h1>
            <p className="fullscreen-track-artist" style={{ margin: '4px 0 0' }}>
              {currentTrack.artist}
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 12 }}>
              <button
                type="button"
                className={`icon-btn ${liked ? 'active' : ''}`}
                aria-label={liked ? 'Unlike track' : 'Like track'}
                onClick={() => toggleLike(currentTrack.id)}
              >
                <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
              </button>
              <AddToPlaylistMenu trackId={currentTrack.id} direction="up" alwaysVisible />
            </div>
          </div>

          <div className="fullscreen-viz">
            <Visualizer barCount={44} height={54} accent={currentTrack.artwork.accent} />
          </div>
        </div>

        <div className="fullscreen-right-col">
          <div className="np-tabs" style={{ maxWidth: 240 }}>
            <button
              type="button"
              className={`np-tab ${tab === 'lyrics' ? 'active' : ''}`}
              onClick={() => setTab('lyrics')}
            >
              Lyrics
            </button>
            <button
              type="button"
              className={`np-tab ${tab === 'queue' ? 'active' : ''}`}
              onClick={() => setTab('queue')}
            >
              Up next
            </button>
          </div>

          {tab === 'lyrics' ? (
            <div className="fullscreen-lyrics-scroll">
              {currentTrack.lyrics.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)', fontSize: 16 }}>
                  No synced lyrics available for this imported track.
                </p>
              ) : (
                <div className="lyrics-list" style={{ gap: 18, padding: '44px 0 80px' }}>
                  {currentTrack.lyrics.map((line, i) => {
                    const state = i === activeLyricIdx ? 'active' : i < activeLyricIdx ? 'past' : '';
                    return (
                      <button
                        key={line.time}
                        ref={i === activeLyricIdx ? activeLyricRef : null}
                        type="button"
                        className={`lyric-line large ${state}`}
                        onClick={() => seek(line.time)}
                      >
                        {line.text}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="np-scroll">
              {upNextEntries.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)', fontSize: 14 }}>
                  No tracks remaining in the queue.
                </p>
              ) : (
                upNextEntries.map(({ id, idx, track }) => {
                  if (!track) return null;
                  return (
                    <div key={`${id}-${idx}`} className="queue-item" style={{ padding: 8 }}>
                      <button
                        type="button"
                        style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}
                        onClick={() => playTrack(id)}
                      >
                        <Artwork spec={track.artwork} size={42} className="track-thumb" />
                        <div className="queue-item-text">
                          <span className="queue-item-title" style={{ fontSize: 14 }}>
                            {track.title}
                          </span>
                          <span className="queue-item-artist">{track.artist}</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="icon-btn sm"
                        aria-label={`Remove ${track.title} from queue`}
                        onClick={() => removeFromQueue(idx)}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      <div className="fullscreen-dock">
        <div className="seek-row">
          <span className="time-label right tabular">{formatTime(currentTime)}</span>
          <input
            type="range"
            className="range-slider always-thumb"
            min={0}
            max={duration || 1}
            step={0.5}
            value={Math.min(currentTime, duration || 1)}
            aria-label="Seek playback position"
            style={{ '--pct': `${progressPct}%` } as CSSProperties}
            onChange={(e) => seek(Number(e.target.value))}
          />
          <span className="time-label tabular">{formatTime(duration)}</span>
        </div>

        <div className="dock-controls" style={{ gap: 18 }}>
          <button
            type="button"
            className={`icon-btn ${shuffle ? 'active' : ''}`}
            aria-label="Toggle shuffle"
            onClick={toggleShuffle}
          >
            <Shuffle size={18} />
          </button>
          <button type="button" className="icon-btn" aria-label="Previous track" onClick={prevTrack}>
            <SkipBack size={22} fill="currentColor" />
          </button>
          <button
            type="button"
            className="play-fab lg"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={togglePlayPause}
          >
            {isPlaying ? (
              <Pause size={24} fill="currentColor" />
            ) : (
              <Play size={24} fill="currentColor" style={{ marginLeft: 3 }} />
            )}
          </button>
          <button type="button" className="icon-btn" aria-label="Next track" onClick={nextTrack}>
            <SkipForward size={22} fill="currentColor" />
          </button>
          <button
            type="button"
            className={`icon-btn ${repeat !== 'off' ? 'active' : ''}`}
            aria-label={`Repeat mode: ${repeat}`}
            onClick={cycleRepeat}
          >
            {repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}
