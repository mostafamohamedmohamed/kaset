import { useEffect, useRef } from 'react';
import {
  Heart,
  Home,
  Library,
  PanelRightOpen,
  Search,
  X,
} from 'lucide-react';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { FullscreenNowPlaying } from './components/FullscreenNowPlaying';
import { NowPlayingPanel } from './components/NowPlayingPanel';
import { PlaylistModal } from './components/PlaylistModal';
import { Sidebar } from './components/Sidebar';
import { TransportDock } from './components/TransportDock';
import { ExploreView, HomeView, LibraryView, LikedView, PlaylistView } from './components/Views';

function KasetShell() {
  const {
    view,
    setView,
    searchQuery,
    setSearchQuery,
    currentTrack,
    currentTime,
    rightPanelOpen,
    setRightPanelOpen,
    fullscreenOpen,
    setFullscreenOpen,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seek,
    toggleMute,
    toggleLike,
    toasts,
  } = usePlayer();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape' && fullscreenOpen) {
        setFullscreenOpen(false);
        return;
      }
      if (inInput) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'ArrowRight' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        nextTrack();
      } else if (e.key === 'ArrowLeft' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        prevTrack();
      } else if (e.key === 'ArrowRight') {
        seek(currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        seek(Math.max(0, currentTime - 5));
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'l' && currentTrack) {
        toggleLike(currentTrack.id);
      } else if (e.key.toLowerCase() === 'f') {
        setFullscreenOpen(!fullscreenOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    fullscreenOpen,
    setFullscreenOpen,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seek,
    currentTime,
    toggleMute,
    toggleLike,
    currentTrack,
  ]);

  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [view]);

  const washColor = currentTrack?.artwork.primary ?? '#303b54';

  return (
    <div className="app-shell">
      <div className={`app-body ${rightPanelOpen ? '' : 'panel-closed'}`}>
        <Sidebar />

        <main ref={mainRef} className="main-stage">
          <div
            className="main-stage-wash"
            style={{
              background: `radial-gradient(ellipse at 25% 0%, ${washColor}, transparent 72%)`,
            }}
          />

          <div className="main-stage-inner">
            <header className="topbar">
              <div className="search-box">
                <Search size={16} />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search tracks, artists, or playlists"
                  aria-label="Search music"
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (val.trim() && view.kind !== 'search') {
                      setView({ kind: 'search' });
                    }
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="icon-btn sm search-clear"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="topbar-actions">
                {!rightPanelOpen && currentTrack && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ height: 34, padding: '0 12px', fontSize: 13 }}
                    onClick={() => setRightPanelOpen(true)}
                  >
                    <PanelRightOpen size={15} />
                    Now playing
                  </button>
                )}
              </div>
            </header>

            {view.kind === 'home' && <HomeView />}
            {view.kind === 'search' && <ExploreView />}
            {view.kind === 'library' && <LibraryView />}
            {view.kind === 'liked' && <LikedView />}
            {view.kind === 'playlist' && <PlaylistView playlistId={view.playlistId} />}
          </div>
        </main>

        <NowPlayingPanel />
      </div>

      <TransportDock />

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-btn ${view.kind === 'home' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'home' })}
        >
          <Home size={19} />
          Home
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view.kind === 'search' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'search' })}
        >
          <Search size={19} />
          Explore
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view.kind === 'library' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'library' })}
        >
          <Library size={19} />
          Library
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${view.kind === 'liked' ? 'active' : ''}`}
          onClick={() => setView({ kind: 'liked' })}
        >
          <Heart size={19} />
          Liked
        </button>
      </nav>

      <FullscreenNowPlaying />
      <PlaylistModal />

      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <span>{t.text}</span>
            {t.actionLabel && t.onAction && (
              <button type="button" className="toast-action" onClick={t.onAction}>
                {t.actionLabel}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <PlayerProvider>
      <KasetShell />
    </PlayerProvider>
  );
}
