import { useEffect, useMemo, useRef } from 'react';
import { ArrowDown, ArrowUp, Heart, Maximize2, PanelRightClose, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { AddToPlaylistMenu } from './AddToPlaylistMenu';
import { Artwork } from './Artwork';
import { Visualizer } from './Visualizer';

export function NowPlayingPanel() {
  const {
    currentTrack,
    trackMap,
    queue,
    queueIndex,
    currentTime,
    contextLabel,
    rightPanelOpen,
    rightPanelTab,
    setRightPanelOpen,
    setRightPanelTab,
    setFullscreenOpen,
    playTrack,
    seek,
    toggleLike,
    isLiked,
    removeFromQueue,
    moveQueueItem,
  } = usePlayer();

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
    if (rightPanelTab === 'lyrics' && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [activeLyricIdx, rightPanelTab]);

  if (!rightPanelOpen || !currentTrack) {
    return <aside className="np-panel" aria-hidden="true" />;
  }

  const liked = isLiked(currentTrack.id);
  const upNextEntries = queue
    .map((id, idx) => ({ id, idx, track: trackMap.get(id) }))
    .filter((entry) => entry.idx > queueIndex && entry.track);

  return (
    <aside className="np-panel" aria-label="Now playing">
      <div className="np-panel-header">
        <span className="np-panel-label">Now playing</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            className="icon-btn sm"
            aria-label="Expand Now Playing"
            title="Expand"
            onClick={() => setFullscreenOpen(true)}
          >
            <Maximize2 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn sm"
            aria-label="Close Now Playing panel"
            title="Hide panel"
            onClick={() => setRightPanelOpen(false)}
          >
            <PanelRightClose size={16} />
          </button>
        </div>
      </div>

      <button
        type="button"
        className="np-art-wrap"
        onClick={() => setFullscreenOpen(true)}
        aria-label={`Expand ${currentTrack.title}`}
      >
        <Artwork spec={currentTrack.artwork} size="100%" />
        <span className="np-art-overlay" aria-hidden="true">
          <Maximize2 size={15} />
        </span>
      </button>

      <div className="np-meta-row">
        <div className="np-track-info">
          <h2 className="np-track-title">{currentTrack.title}</h2>
          <p className="np-track-artist" style={{ margin: '2px 0 0' }}>
            {currentTrack.artist}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <button
            type="button"
            className={`icon-btn sm ${liked ? 'active' : ''}`}
            aria-label={liked ? 'Unlike track' : 'Like track'}
            aria-pressed={liked}
            onClick={() => toggleLike(currentTrack.id)}
          >
            <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
          </button>
          <AddToPlaylistMenu trackId={currentTrack.id} alwaysVisible />
        </div>
      </div>

      <div className="np-visualizer-box">
        <Visualizer barCount={32} height={38} accent={currentTrack.artwork.accent} />
      </div>

      <div className="np-tabs" role="tablist" aria-label="Now playing tabs">
        <button
          type="button"
          role="tab"
          aria-selected={rightPanelTab === 'queue'}
          className={`np-tab ${rightPanelTab === 'queue' ? 'active' : ''}`}
          onClick={() => setRightPanelTab('queue')}
        >
          Queue
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={rightPanelTab === 'lyrics'}
          className={`np-tab ${rightPanelTab === 'lyrics' ? 'active' : ''}`}
          onClick={() => setRightPanelTab('lyrics')}
        >
          Lyrics
        </button>
      </div>

      {rightPanelTab === 'queue' ? (
        <div className="np-scroll" role="tabpanel" aria-label="Queue">
          <div className="queue-section-label">Playing from {contextLabel}</div>
          <div className="queue-item current">
            <Artwork spec={currentTrack.artwork} size={36} className="track-thumb" />
            <div className="queue-item-text">
              <span className="queue-item-title">{currentTrack.title}</span>
              <span className="queue-item-artist">{currentTrack.artist}</span>
            </div>
          </div>

          <div className="queue-section-label" style={{ marginTop: 10 }}>
            Up next
          </div>

          {upNextEntries.length === 0 ? (
            <p style={{ margin: '4px 6px', fontSize: 13, color: 'var(--ink-muted)' }}>
              Nothing else queued. Pick a track to keep listening.
            </p>
          ) : (
            upNextEntries.map(({ id, idx, track }, pos) => {
              if (!track) return null;
              return (
                <div key={`${id}-${idx}`} className="queue-item">
                  <button
                    type="button"
                    style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}
                    onClick={() => playTrack(id)}
                  >
                    <Artwork spec={track.artwork} size={36} className="track-thumb" />
                    <div className="queue-item-text">
                      <span className="queue-item-title">{track.title}</span>
                      <span className="queue-item-artist">{track.artist}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="icon-btn sm"
                    aria-label={`Move ${track.title} up in queue`}
                    disabled={pos === 0}
                    onClick={() => moveQueueItem(idx, idx - 1)}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn sm"
                    aria-label={`Move ${track.title} down in queue`}
                    disabled={pos === upNextEntries.length - 1}
                    onClick={() => moveQueueItem(idx, idx + 1)}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn sm"
                    aria-label={`Remove ${track.title} from queue`}
                    onClick={() => removeFromQueue(idx)}
                  >
                    <X size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="np-scroll lyrics-fade" role="tabpanel" aria-label="Lyrics">
          {currentTrack.lyrics.length === 0 ? (
            <p style={{ margin: '12px 4px', fontSize: 13.5, color: 'var(--ink-muted)' }}>
              No synced lyrics available for this imported track.
            </p>
          ) : (
            <div className="lyrics-list">
              {currentTrack.lyrics.map((line, i) => {
                const state = i === activeLyricIdx ? 'active' : i < activeLyricIdx ? 'past' : '';
                return (
                  <button
                    key={line.time}
                    ref={i === activeLyricIdx ? activeLyricRef : null}
                    type="button"
                    className={`lyric-line ${state}`}
                    onClick={() => seek(line.time)}
                  >
                    {line.text}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
