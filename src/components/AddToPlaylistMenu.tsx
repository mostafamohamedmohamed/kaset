import { useEffect, useRef, useState } from 'react';
import { Check, ListPlus, Plus, Trash2 } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';

interface AddToPlaylistMenuProps {
  trackId: string;
  direction?: 'up' | 'down';
  alwaysVisible?: boolean;
  onRemoveFromPlaylist?: () => void;
}

export function AddToPlaylistMenu({
  trackId,
  direction = 'down',
  alwaysVisible = false,
  onRemoveFromPlaylist,
}: AddToPlaylistMenuProps) {
  const {
    playlists,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    addToQueue,
    playNext,
    openCreatePlaylist,
  } = usePlayer();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div ref={wrapRef} className={`menu-anchor ${alwaysVisible ? '' : 'row-hover-action'} ${open ? 'visible' : ''}`}>
      <button
        type="button"
        className="icon-btn sm"
        aria-label="More track actions"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        <ListPlus size={16} />
      </button>

      {open && (
        <div
          className={`popover-menu ${direction === 'up' ? 'up' : ''}`}
          role="menu"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="popover-item"
            role="menuitem"
            onClick={() => {
              playNext(trackId);
              setOpen(false);
            }}
          >
            Play next
          </button>
          <button
            type="button"
            className="popover-item"
            role="menuitem"
            onClick={() => {
              addToQueue(trackId);
              setOpen(false);
            }}
          >
            Add to queue
          </button>

          <div className="popover-sep" />
          <div className="popover-header">Add to playlist</div>

          <button
            type="button"
            className="popover-item"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openCreatePlaylist(trackId);
            }}
          >
            <Plus size={15} />
            New playlist
          </button>

          {playlists.map((pl) => {
            const included = pl.trackIds.includes(trackId);
            return (
              <button
                key={pl.id}
                type="button"
                className="popover-item"
                role="menuitem"
                onClick={() => {
                  if (included) {
                    removeTrackFromPlaylist(pl.id, trackId);
                  } else {
                    addTrackToPlaylist(pl.id, trackId);
                  }
                  setOpen(false);
                }}
              >
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {pl.name}
                </span>
                {included && <Check size={15} color="var(--accent)" />}
              </button>
            );
          })}

          {onRemoveFromPlaylist && (
            <>
              <div className="popover-sep" />
              <button
                type="button"
                className="popover-item danger"
                role="menuitem"
                onClick={() => {
                  onRemoveFromPlaylist();
                  setOpen(false);
                }}
              >
                <Trash2 size={15} />
                Remove from playlist
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
