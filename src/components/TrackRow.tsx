import { ArrowDown, ArrowUp, Heart, Pause, Play } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types';
import { formatTime } from '../utils/format';
import { AddToPlaylistMenu } from './AddToPlaylistMenu';
import { Artwork } from './Artwork';

interface TrackRowProps {
  track: Track;
  index: number;
  queueIds: string[];
  contextName: string;
  onRemoveFromPlaylist?: () => void;
  canReorder?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  draggable?: boolean;
  onDragStart?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
  isDragging?: boolean;
  isDragOver?: boolean;
}

export function TrackRow({
  track,
  index,
  queueIds,
  contextName,
  onRemoveFromPlaylist,
  canReorder = false,
  isFirst = false,
  isLast = false,
  onMoveUp,
  onMoveDown,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragging = false,
  isDragOver = false,
}: TrackRowProps) {
  const { currentTrack, isPlaying, playTrack, togglePlayPause, toggleLike, isLiked } = usePlayer();
  const active = currentTrack?.id === track.id;
  const liked = isLiked(track.id);

  const handlePlayClick = () => {
    if (active) {
      togglePlayPause();
    } else {
      playTrack(track.id, queueIds, contextName);
    }
  };

  return (
    <div
      className={`track-row ${active ? 'active' : ''} ${canReorder ? 'with-actions' : ''} ${
        isDragging ? 'dragging' : ''
      } ${isDragOver ? 'drag-over' : ''}`}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onDoubleClick={handlePlayClick}
    >
      <div className="track-index-cell">
        {active && isPlaying ? (
          <div className="eq-bars playing" aria-label="Playing">
            <span />
            <span />
            <span />
          </div>
        ) : (
          <span className="row-index-num tabular">{index + 1}</span>
        )}
        <button
          type="button"
          className="row-play-btn"
          aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          onClick={handlePlayClick}
        >
          {active && isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
        </button>
      </div>

      <div className="track-main">
        <button
          type="button"
          className="track-thumb"
          onClick={handlePlayClick}
          aria-label={active && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        >
          <Artwork spec={track.artwork} size={40} />
        </button>
        <div className="track-text">
          <span className="track-title">{track.title}</span>
          <span className="track-artist">{track.artist}</span>
        </div>
      </div>

      <span className="track-album">{track.album}</span>

      <div className="track-end">
        {canReorder && (
          <>
            <button
              type="button"
              className="icon-btn sm row-hover-action"
              aria-label={`Move ${track.title} up`}
              disabled={isFirst}
              onClick={onMoveUp}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              className="icon-btn sm row-hover-action"
              aria-label={`Move ${track.title} down`}
              disabled={isLast}
              onClick={onMoveDown}
            >
              <ArrowDown size={14} />
            </button>
          </>
        )}

        <button
          type="button"
          className={`icon-btn sm ${liked ? 'active' : 'row-hover-action'}`}
          aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
          aria-pressed={liked}
          onClick={() => toggleLike(track.id)}
        >
          <Heart size={15} fill={liked ? 'currentColor' : 'none'} />
        </button>

        <AddToPlaylistMenu trackId={track.id} onRemoveFromPlaylist={onRemoveFromPlaylist} />

        <span className="track-duration tabular">{formatTime(track.duration)}</span>
      </div>
    </div>
  );
}
