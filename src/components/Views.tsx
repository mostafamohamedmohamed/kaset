import { useMemo, useRef, useState } from 'react';
import {
  Clock,
  Heart,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Shuffle,
  Trash2,
  Upload,
} from 'lucide-react';
import { GENRES } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { Playlist, Track } from '../types';
import { formatTime, formatTotalDuration, getGreeting, pluralize } from '../utils/format';
import { Artwork } from './Artwork';
import { TrackRow } from './TrackRow';

function PlaylistCard({ playlist }: { playlist: Playlist }) {
  const { setView, playPlaylist, isPlaying, contextLabel } = usePlayer();
  const active = isPlaying && contextLabel === playlist.name;

  return (
    <div
      className={`playlist-card ${active ? 'active' : ''}`}
      role="button"
      tabIndex={0}
      onClick={() => setView({ kind: 'playlist', playlistId: playlist.id })}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setView({ kind: 'playlist', playlistId: playlist.id });
        }
      }}
    >
      <div className="playlist-card-art">
        <Artwork spec={playlist.artwork} size="100%" />
        <button
          type="button"
          className="card-play-fab"
          aria-label={`Play ${playlist.name}`}
          onClick={(e) => {
            e.stopPropagation();
            playPlaylist(playlist.id);
          }}
        >
          {active ? (
            <Pause size={17} fill="currentColor" />
          ) : (
            <Play size={17} fill="currentColor" style={{ marginLeft: 2 }} />
          )}
        </button>
      </div>
      <span className="playlist-card-title">{playlist.name}</span>
      <span className="playlist-card-desc">
        {playlist.description || pluralize(playlist.trackIds.length, 'track')}
      </span>
    </div>
  );
}

export function HomeView() {
  const {
    playlists,
    tracks,
    recentIds,
    trackMap,
    setView,
    playTrack,
    playPlaylist,
    togglePlayPause,
    openCreatePlaylist,
    isPlaying,
    contextLabel,
  } = usePlayer();
  const [selectedGenre, setSelectedGenre] = useState('All');

  const featured = playlists[0];
  const featuredTracks = featured
    ? featured.trackIds.map((id) => trackMap.get(id)).filter((t): t is Track => Boolean(t))
    : [];
  const featuredDur = featuredTracks.reduce((sum, t) => sum + t.duration, 0);
  const featuredActive = featured && isPlaying && contextLabel === featured.name;

  const recentTracks = useMemo(
    () => recentIds.map((id) => trackMap.get(id)).filter((t): t is Track => Boolean(t)),
    [recentIds, trackMap]
  );

  const filteredTracks = useMemo(() => {
    if (selectedGenre === 'All') return tracks;
    return tracks.filter((t) => t.genre === selectedGenre);
  }, [tracks, selectedGenre]);

  const queueIds = useMemo(() => filteredTracks.map((t) => t.id), [filteredTracks]);

  return (
    <div>
      <h1 className="page-title">{getGreeting()}</h1>

      {featured && (
        <section className="home-hero" aria-label="Featured playlist">
          <div style={{ borderRadius: 12, overflow: 'hidden', boxShadow: '0 16px 38px rgba(0,0,0,0.4)' }}>
            <Artwork spec={featured.artwork} size="100%" />
          </div>
          <div className="home-hero-copy">
            <div className="home-hero-meta tabular">
              Featured playlist, {pluralize(featuredTracks.length, 'track')}, {formatTotalDuration(featuredDur)}
            </div>
            <h2 className="home-hero-title">{featured.name}</h2>
            <p className="home-hero-desc">{featured.description}</p>
            <div className="btn-row">
              <button
                type="button"
                className="btn-primary"
                onClick={() => (featuredActive ? togglePlayPause() : playPlaylist(featured.id))}
              >
                {featuredActive ? (
                  <>
                    <Pause size={17} fill="currentColor" />
                    Playing
                  </>
                ) : (
                  <>
                    <Play size={17} fill="currentColor" />
                    Play playlist
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => playPlaylist(featured.id, true)}
              >
                <Shuffle size={16} />
                Shuffle
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setView({ kind: 'playlist', playlistId: featured.id })}
              >
                Open list
              </button>
            </div>
          </div>
        </section>
      )}

      {recentTracks.length > 0 && (
        <>
          <div className="section-header" style={{ marginTop: 26, marginBottom: 10 }}>
            <h2 className="section-title">Jump back in</h2>
          </div>
          <div className="quick-grid" style={{ marginTop: 0 }}>
            {recentTracks.slice(0, 6).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`quick-tile ${isPlaying && contextLabel === t.album ? 'playing' : ''}`}
                onClick={() =>
                  playTrack(
                    t.id,
                    recentTracks.map((r) => r.id),
                    'Recently played'
                  )
                }
              >
                <Artwork spec={t.artwork} size={54} />
                <span className="quick-tile-title">{t.title}</span>
                <span className="quick-play-dot" aria-hidden="true">
                  <Play size={14} fill="currentColor" style={{ marginLeft: 1 }} />
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section-header">
        <h2 className="section-title">Your playlists</h2>
        <button type="button" className="section-link" onClick={() => openCreatePlaylist()}>
          New playlist
        </button>
      </div>
      <div className="playlist-grid">
        {playlists.map((pl) => (
          <PlaylistCard key={pl.id} playlist={pl} />
        ))}
      </div>

      <div className="section-header">
        <h2 className="section-title">Browse tracks</h2>
      </div>
      <div className="chip-row" style={{ marginTop: 0, marginBottom: 16 }}>
        {GENRES.map((genre) => (
          <button
            key={genre}
            type="button"
            className={`chip ${selectedGenre === genre ? 'active' : ''}`}
            onClick={() => setSelectedGenre(genre)}
          >
            {genre}
          </button>
        ))}
      </div>

      <div className="track-table-head">
        <span>#</span>
        <span>Title</span>
        <span>Album</span>
        <span style={{ justifySelf: 'end' }}>
          <Clock size={14} aria-label="Duration" />
        </span>
      </div>
      <div className="track-list">
        {filteredTracks.map((track, idx) => (
          <TrackRow
            key={track.id}
            track={track}
            index={idx}
            queueIds={queueIds}
            contextName={selectedGenre === 'All' ? 'All tracks' : selectedGenre}
          />
        ))}
      </div>
    </div>
  );
}

export function ExploreView() {
  const { tracks, playlists, searchQuery, setSearchQuery } = usePlayer();
  const [genre, setGenre] = useState('All');

  const q = searchQuery.trim().toLowerCase();

  const matchingPlaylists = useMemo(() => {
    if (!q) return playlists;
    return playlists.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    );
  }, [playlists, q]);

  const matchingTracks = useMemo(() => {
    return tracks.filter((t) => {
      const matchesGenre = genre === 'All' || t.genre === genre;
      if (!matchesGenre) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    });
  }, [tracks, genre, q]);

  const queueIds = useMemo(() => matchingTracks.map((t) => t.id), [matchingTracks]);

  return (
    <div>
      <h1 className="page-title">Explore</h1>
      <div className="chip-row">
        {GENRES.map((g) => (
          <button
            key={g}
            type="button"
            className={`chip ${genre === g ? 'active' : ''}`}
            onClick={() => setGenre(g)}
          >
            {g}
          </button>
        ))}
      </div>

      {q && matchingPlaylists.length > 0 && (
        <>
          <div className="section-header">
            <h2 className="section-title">Matching playlists</h2>
          </div>
          <div className="playlist-grid">
            {matchingPlaylists.map((pl) => (
              <PlaylistCard key={pl.id} playlist={pl} />
            ))}
          </div>
        </>
      )}

      <div className="section-header">
        <h2 className="section-title">{q ? `Results for "${searchQuery}"` : 'Catalog'}</h2>
        <span style={{ fontSize: 13, color: 'var(--ink-muted)' }} className="tabular">
          {pluralize(matchingTracks.length, 'track')}
        </span>
      </div>

      {matchingTracks.length === 0 ? (
        <div className="empty-state">
          <Search size={28} color="var(--ink-muted)" />
          <h3>No matching tracks</h3>
          <p>Try a different artist, album, or clear the search box to view the whole catalog.</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSearchQuery('');
              setGenre('All');
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="track-table-head">
            <span>#</span>
            <span>Title</span>
            <span>Album</span>
            <span style={{ justifySelf: 'end' }}>
              <Clock size={14} aria-label="Duration" />
            </span>
          </div>
          <div className="track-list">
            {matchingTracks.map((t, idx) => (
              <TrackRow
                key={t.id}
                track={t}
                index={idx}
                queueIds={queueIds}
                contextName={q ? `Search: ${searchQuery}` : genre === 'All' ? 'Explore' : genre}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function LibraryView() {
  const { playlists, likedIds, tracks, openCreatePlaylist, setView, importLocalFiles } = usePlayer();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const localTracks = tracks.filter((t) => t.isLocal);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <h1 className="page-title">Library</h1>
        <div className="btn-row">
          <input
            ref={fileRef}
            type="file"
            accept="audio/*"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files?.length) {
                importLocalFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} />
            Import audio
          </button>
          <button type="button" className="btn-primary" onClick={() => openCreatePlaylist()}>
            <Plus size={17} />
            New playlist
          </button>
        </div>
      </div>

      <div className="section-header" style={{ marginTop: 22 }}>
        <h2 className="section-title">Saved collections</h2>
      </div>

      <div className="playlist-grid">
        <div
          className="playlist-card"
          role="button"
          tabIndex={0}
          onClick={() => setView({ kind: 'liked' })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setView({ kind: 'liked' });
            }
          }}
        >
          <div
            className="playlist-card-art"
            style={{
              background: 'linear-gradient(135deg, #2d2326, #5e3836)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Heart size={44} color="#e8b86d" fill="#e8b86d" />
          </div>
          <span className="playlist-card-title">Liked tracks</span>
          <span className="playlist-card-desc tabular">{pluralize(likedIds.length, 'saved track')}</span>
        </div>

        {playlists.map((pl) => (
          <PlaylistCard key={pl.id} playlist={pl} />
        ))}
      </div>

      {localTracks.length > 0 && (
        <>
          <div className="section-header">
            <h2 className="section-title">Imported audio</h2>
            <span style={{ fontSize: 13, color: 'var(--ink-muted)' }} className="tabular">
              {pluralize(localTracks.length, 'file')}
            </span>
          </div>
          <div className="track-list">
            {localTracks.map((t, idx) => (
              <TrackRow
                key={t.id}
                track={t}
                index={idx}
                queueIds={localTracks.map((x) => x.id)}
                contextName="Imported audio"
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function LikedView() {
  const { likedIds, trackMap, playLiked, setView } = usePlayer();
  const tracks = useMemo(
    () => likedIds.map((id) => trackMap.get(id)).filter((t): t is Track => Boolean(t)),
    [likedIds, trackMap]
  );
  const totalDur = tracks.reduce((sum, t) => sum + t.duration, 0);

  return (
    <div>
      <section className="playlist-hero">
        <div
          className="playlist-hero-art"
          style={{
            background: 'linear-gradient(135deg, #2d2326, #5e3836)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Heart size={64} color="#e8b86d" fill="#e8b86d" />
        </div>
        <div className="playlist-hero-info">
          <div className="playlist-hero-kind">Collection</div>
          <h1 className="playlist-hero-title">Liked tracks</h1>
          <p className="playlist-hero-desc">Songs you hearted across playlists and listening sessions.</p>
          <div className="playlist-hero-stats tabular">
            {pluralize(tracks.length, 'track')}, {formatTotalDuration(totalDur)}
          </div>
          <div className="btn-row">
            <button type="button" className="btn-primary" disabled={tracks.length === 0} onClick={() => playLiked(false)}>
              <Play size={17} fill="currentColor" />
              Play
            </button>
            <button type="button" className="btn-secondary" disabled={tracks.length === 0} onClick={() => playLiked(true)}>
              <Shuffle size={16} />
              Shuffle
            </button>
          </div>
        </div>
      </section>

      {tracks.length === 0 ? (
        <div className="empty-state">
          <Heart size={28} color="var(--ink-muted)" />
          <h3>No liked tracks yet</h3>
          <p>Click the heart icon on any track to keep your favorites together here.</p>
          <button type="button" className="btn-secondary" onClick={() => setView({ kind: 'home' })}>
            Browse music
          </button>
        </div>
      ) : (
        <>
          <div className="track-table-head">
            <span>#</span>
            <span>Title</span>
            <span>Album</span>
            <span style={{ justifySelf: 'end' }}>
              <Clock size={14} aria-label="Duration" />
            </span>
          </div>
          <div className="track-list">
            {tracks.map((t, idx) => (
              <TrackRow
                key={t.id}
                track={t}
                index={idx}
                queueIds={tracks.map((x) => x.id)}
                contextName="Liked tracks"
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function PlaylistView({ playlistId }: { playlistId: string }) {
  const {
    playlists,
    tracks: allTracks,
    trackMap,
    playPlaylist,
    togglePlayPause,
    isPlaying,
    contextLabel,
    openEditPlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    setView,
  } = usePlayer();

  const [addFilter, setAddFilter] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const playlist = playlists.find((p) => p.id === playlistId);

  const playlistTracks = useMemo(() => {
    if (!playlist) return [];
    return playlist.trackIds.map((id) => trackMap.get(id)).filter((t): t is Track => Boolean(t));
  }, [playlist, trackMap]);

  const availableTracks = useMemo(() => {
    if (!playlist) return [];
    const q = addFilter.trim().toLowerCase();
    return allTracks.filter((t) => {
      if (playlist.trackIds.includes(t.id)) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    });
  }, [playlist, allTracks, addFilter]);

  if (!playlist) {
    return (
      <div className="empty-state">
        <h3>Playlist not found</h3>
        <p>This playlist may have been deleted.</p>
        <button type="button" className="btn-secondary" onClick={() => setView({ kind: 'library' })}>
          Go to library
        </button>
      </div>
    );
  }

  const totalDur = playlistTracks.reduce((sum, t) => sum + t.duration, 0);
  const queueIds = playlistTracks.map((t) => t.id);
  const isPlayingThis = isPlaying && contextLabel === playlist.name;

  return (
    <div>
      <section className="playlist-hero">
        <div className="playlist-hero-art">
          <Artwork spec={playlist.artwork} size="100%" />
        </div>
        <div className="playlist-hero-info">
          <div className="playlist-hero-kind">Playlist</div>
          <h1 className="playlist-hero-title">{playlist.name}</h1>
          {playlist.description && <p className="playlist-hero-desc">{playlist.description}</p>}
          <div className="playlist-hero-stats tabular">
            {pluralize(playlistTracks.length, 'track')}, {formatTotalDuration(totalDur)}
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn-primary"
              disabled={playlistTracks.length === 0}
              onClick={() => (isPlayingThis ? togglePlayPause() : playPlaylist(playlist.id, false))}
            >
              {isPlayingThis ? (
                <>
                  <Pause size={17} fill="currentColor" />
                  Playing
                </>
              ) : (
                <>
                  <Play size={17} fill="currentColor" />
                  Play
                </>
              )}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={playlistTracks.length === 0}
              onClick={() => playPlaylist(playlist.id, true)}
            >
              <Shuffle size={16} />
              Shuffle
            </button>
            <button type="button" className="btn-secondary" onClick={() => openEditPlaylist(playlist.id)}>
              <Pencil size={15} />
              Edit
            </button>
            {confirmDelete ? (
              <button
                type="button"
                className="btn-danger"
                onClick={() => deletePlaylist(playlist.id)}
              >
                Confirm delete
              </button>
            ) : (
              <button
                type="button"
                className="icon-btn"
                aria-label="Delete playlist"
                title="Delete playlist"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        </div>
      </section>

      {playlistTracks.length === 0 ? (
        <div className="empty-state">
          <h3>Your playlist is empty</h3>
          <p>Pick a few tracks from the suggestions below to get started.</p>
        </div>
      ) : (
        <>
          <div className="track-table-head with-actions">
            <span>#</span>
            <span>Title</span>
            <span>Album</span>
            <span style={{ justifySelf: 'end' }}>
              <Clock size={14} aria-label="Duration" />
            </span>
          </div>
          <div className="track-list">
            {playlistTracks.map((t, idx) => (
              <TrackRow
                key={t.id}
                track={t}
                index={idx}
                queueIds={queueIds}
                contextName={playlist.name}
                canReorder
                isFirst={idx === 0}
                isLast={idx === playlistTracks.length - 1}
                onMoveUp={() => reorderPlaylistTrack(playlist.id, idx, idx - 1)}
                onMoveDown={() => reorderPlaylistTrack(playlist.id, idx, idx + 1)}
                onRemoveFromPlaylist={() => removeTrackFromPlaylist(playlist.id, t.id)}
                draggable
                isDragging={dragIndex === idx}
                isDragOver={dragOverIndex === idx && dragIndex !== idx}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIndex(idx);
                }}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    reorderPlaylistTrack(playlist.id, dragIndex, idx);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
              />
            ))}
          </div>
        </>
      )}

      <section className="add-tracks-panel" aria-label="Add tracks to playlist">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Add tracks</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--ink-muted)' }}>
              Drag rows above or use arrows to change playback order.
            </p>
          </div>
          <div className="search-box" style={{ maxWidth: 260 }}>
            <Search size={15} />
            <input
              type="text"
              className="search-input"
              placeholder="Filter catalog"
              value={addFilter}
              onChange={(e) => setAddFilter(e.target.value)}
            />
          </div>
        </div>

        {availableTracks.length === 0 ? (
          <p style={{ fontSize: 13.5, color: 'var(--ink-muted)' }}>
            {addFilter ? 'No unused tracks match that filter.' : 'Every track in your catalog is already in this playlist.'}
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {availableTracks.slice(0, 6).map((t) => (
              <div key={t.id} className="add-tracks-row">
                <div className="track-main">
                  <Artwork spec={t.artwork} size={38} className="track-thumb" />
                  <div className="track-text">
                    <span className="track-title">{t.title}</span>
                    <span className="track-artist">
                      {t.artist}, {formatTime(t.duration)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: 34, padding: '0 14px', fontSize: 13 }}
                  onClick={() => addTrackToPlaylist(playlist.id, t.id)}
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
