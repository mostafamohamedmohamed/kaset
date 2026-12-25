import { useRef } from 'react';
import {
  Disc3,
  Heart,
  Home,
  Library,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { pluralize } from '../utils/format';
import { Artwork } from './Artwork';

export function Sidebar() {
  const {
    view,
    setView,
    playlists,
    likedIds,
    openCreatePlaylist,
    importLocalFiles,
    contextLabel,
    isPlaying,
  } = usePlayer();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="brand-row">
        <button
          type="button"
          className="brand-mark"
          onClick={() => setView({ kind: 'home' })}
        >
          <span className="brand-icon" aria-hidden="true">
            <Disc3 size={17} />
          </span>
          Kaset
        </button>
      </div>

      <nav className="nav-group" aria-label="Primary">
        <button
          type="button"
          className={`nav-item ${view.kind === 'home' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'home' })}
        >
          <Home size={18} />
          Home
        </button>
        <button
          type="button"
          className={`nav-item ${view.kind === 'search' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'search' })}
        >
          <Search size={18} />
          Explore
        </button>
        <button
          type="button"
          className={`nav-item ${view.kind === 'library' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'library' })}
        >
          <Library size={18} />
          Library
        </button>
        <button
          type="button"
          className={`nav-item ${view.kind === 'liked' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'liked' })}
        >
          <Heart size={18} />
          Liked tracks
          <span className="nav-count tabular">{likedIds.length}</span>
        </button>
      </nav>

      <div className="sidebar-divider" />

      <div className="sidebar-section-head">
        <span className="sidebar-section-title">Playlists</span>
        <button
          type="button"
          className="icon-btn sm"
          aria-label="Create playlist"
          title="New playlist"
          onClick={() => openCreatePlaylist()}
        >
          <Plus size={17} />
        </button>
      </div>

      <div className="playlist-nav-list">
        {playlists.map((pl) => {
          const active = view.kind === 'playlist' && view.playlistId === pl.id;
          const playingHere = isPlaying && contextLabel === pl.name;
          return (
            <button
              key={pl.id}
              type="button"
              className={`playlist-nav-item ${active ? 'active' : ''}`}
              onClick={() => setView({ kind: 'playlist', playlistId: pl.id })}
            >
              <Artwork spec={pl.artwork} size={38} className="track-thumb" />
              <div className="playlist-nav-meta">
                <span className="playlist-nav-name" style={playingHere ? { color: 'var(--accent)' } : undefined}>
                  {pl.name}
                </span>
                <span className="playlist-nav-sub tabular">{pluralize(pl.trackIds.length, 'track')}</span>
              </div>
              {playingHere && (
                <div className="eq-bars playing" aria-label="Playing this playlist" style={{ marginRight: 4 }}>
                  <span />
                  <span />
                  <span />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              importLocalFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          className="import-btn"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={15} />
          Import audio
        </button>
      </div>
    </aside>
  );
}
