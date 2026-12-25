import { useEffect, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { COVER_PRESETS } from '../data/catalog';
import { usePlayer } from '../context/PlayerContext';
import type { ArtworkSpec } from '../types';
import { Artwork } from './Artwork';

export function PlaylistModal() {
  const {
    playlistModalState,
    closePlaylistModal,
    playlists,
    createPlaylist,
    updatePlaylist,
    setView,
  } = usePlayer();

  const editing = playlistModalState.editingId
    ? playlists.find((p) => p.id === playlistModalState.editingId)
    : undefined;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [artwork, setArtwork] = useState<ArtworkSpec>(COVER_PRESETS[0]);

  useEffect(() => {
    if (!playlistModalState.open) return;
    if (editing) {
      setName(editing.name);
      setDescription(editing.description);
      setArtwork(editing.artwork);
    } else {
      setName('');
      setDescription('');
      setArtwork(COVER_PRESETS[Math.floor(Math.random() * COVER_PRESETS.length)]);
    }
  }, [playlistModalState.open, editing]);

  useEffect(() => {
    if (!playlistModalState.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePlaylistModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playlistModalState.open, closePlaylistModal]);

  if (!playlistModalState.open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editing) {
      updatePlaylist(editing.id, { name: trimmed, description: description.trim(), artwork });
    } else {
      const seedIds = playlistModalState.seedTrackId ? [playlistModalState.seedTrackId] : [];
      const created = createPlaylist(trimmed, description.trim(), artwork, seedIds);
      setView({ kind: 'playlist', playlistId: created.id });
    }
    closePlaylistModal();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playlist-modal-title"
      onClick={closePlaylistModal}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 id="playlist-modal-title" className="modal-title" style={{ margin: 0 }}>
            {editing ? 'Edit playlist' : 'New playlist'}
          </h2>
          <button type="button" className="icon-btn sm" aria-label="Close dialog" onClick={closePlaylistModal}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="pl-name" className="form-label">
              Name
            </label>
            <input
              id="pl-name"
              type="text"
              className="form-input"
              placeholder="Rainy afternoon"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              autoFocus
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="pl-desc" className="form-label">
              Description
            </label>
            <textarea
              id="pl-desc"
              rows={2}
              className="form-textarea"
              placeholder="What kind of mood does this belong to?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={160}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Cover artwork</span>
            <div className="cover-picker-grid">
              {COVER_PRESETS.map((preset, idx) => {
                const selected = preset.style === artwork.style && preset.accent === artwork.accent;
                return (
                  <button
                    key={`${preset.style}-${idx}`}
                    type="button"
                    className={`cover-choice ${selected ? 'selected' : ''}`}
                    onClick={() => setArtwork(preset)}
                    aria-label={`Select cover style ${preset.style}`}
                    aria-pressed={selected}
                  >
                    <Artwork spec={preset} size="100%" />
                    {selected && (
                      <span
                        style={{
                          position: 'absolute',
                          right: 6,
                          bottom: 6,
                          width: 22,
                          height: 22,
                          borderRadius: 99,
                          background: 'var(--accent)',
                          color: 'var(--accent-ink)',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Check size={14} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={closePlaylistModal}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={!name.trim()}>
              {editing ? 'Save changes' : 'Create playlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
