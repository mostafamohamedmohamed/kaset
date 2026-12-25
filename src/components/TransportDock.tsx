import type { CSSProperties } from 'react';
import {
  Heart,
  ListMusic,
  Maximize2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { formatTime } from '../utils/format';
import { AddToPlaylistMenu } from './AddToPlaylistMenu';
import { Artwork } from './Artwork';

export function TransportDock() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    rightPanelOpen,
    rightPanelTab,
    setRightPanelOpen,
    setRightPanelTab,
    setFullscreenOpen,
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
  } = usePlayer();

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volPct = (isMuted ? 0 : volume) * 100;
  const liked = currentTrack ? isLiked(currentTrack.id) : false;

  const openPanelTab = (tab: 'queue' | 'lyrics') => {
    if (rightPanelOpen && rightPanelTab === tab) {
      setRightPanelOpen(false);
    } else {
      setRightPanelTab(tab);
      setRightPanelOpen(true);
    }
  };

  return (
    <footer className="transport-dock" aria-label="Playback controls">
      <div className="dock-left">
        {currentTrack && (
          <>
            <button
              type="button"
              className="dock-art-btn"
              onClick={() => setFullscreenOpen(true)}
              aria-label="Open full Now Playing view"
            >
              <Artwork spec={currentTrack.artwork} size={48} />
            </button>
            <button
              type="button"
              className="dock-track-text"
              onClick={() => setFullscreenOpen(true)}
              style={{ flex: 1 }}
            >
              <span className="dock-track-title">{currentTrack.title}</span>
              <span className="dock-track-artist">{currentTrack.artist}</span>
            </button>
            <button
              type="button"
              className={`icon-btn sm ${liked ? 'active' : ''}`}
              aria-label={liked ? 'Remove from liked tracks' : 'Save to liked tracks'}
              aria-pressed={liked}
              onClick={() => toggleLike(currentTrack.id)}
            >
              <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
            </button>
            <AddToPlaylistMenu trackId={currentTrack.id} direction="up" alwaysVisible />
          </>
        )}
      </div>

      <div className="dock-center">
        <div className="dock-controls">
          <button
            type="button"
            className={`icon-btn sm dock-shuffle ${shuffle ? 'active' : ''}`}
            aria-label="Toggle shuffle"
            aria-pressed={shuffle}
            onClick={toggleShuffle}
            title="Shuffle"
          >
            <Shuffle size={16} />
          </button>

          <button
            type="button"
            className="icon-btn sm dock-prev"
            aria-label="Previous track"
            onClick={prevTrack}
          >
            <SkipBack size={18} fill="currentColor" />
          </button>

          <button
            type="button"
            className="play-fab"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={togglePlayPause}
            disabled={!currentTrack}
          >
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />}
          </button>

          <button
            type="button"
            className="icon-btn sm"
            aria-label="Next track"
            onClick={nextTrack}
          >
            <SkipForward size={18} fill="currentColor" />
          </button>

          <button
            type="button"
            className={`icon-btn sm dock-repeat ${repeat !== 'off' ? 'active' : ''}`}
            aria-label={`Repeat mode: ${repeat}`}
            onClick={cycleRepeat}
            title={`Repeat: ${repeat}`}
          >
            {repeat === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          </button>
        </div>

        <div className="seek-row">
          <span className="time-label right tabular">{formatTime(currentTime)}</span>
          <input
            type="range"
            className="range-slider"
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
      </div>

      <div className="dock-right">
        <button
          type="button"
          className={`icon-btn sm ${rightPanelOpen && rightPanelTab === 'lyrics' ? 'active' : ''}`}
          aria-label="Toggle lyrics"
          title="Lyrics"
          onClick={() => openPanelTab('lyrics')}
        >
          <Mic2 size={16} />
        </button>

        <button
          type="button"
          className={`icon-btn sm ${rightPanelOpen && rightPanelTab === 'queue' ? 'active' : ''}`}
          aria-label="Toggle queue"
          title="Queue"
          onClick={() => openPanelTab('queue')}
        >
          <ListMusic size={17} />
        </button>

        <div className="volume-wrap">
          <button
            type="button"
            className="icon-btn sm"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            onClick={toggleMute}
          >
            {isMuted || volume === 0 ? (
              <VolumeX size={17} />
            ) : volume < 0.5 ? (
              <Volume1 size={17} />
            ) : (
              <Volume2 size={17} />
            )}
          </button>
          <input
            type="range"
            className="range-slider"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            aria-label="Volume"
            style={{ '--pct': `${volPct}%` } as CSSProperties}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </div>

        <button
          type="button"
          className="icon-btn sm"
          aria-label="Expand Now Playing"
          title="Expand Now Playing"
          onClick={() => setFullscreenOpen(true)}
        >
          <Maximize2 size={15} />
        </button>
      </div>
    </footer>
  );
}
