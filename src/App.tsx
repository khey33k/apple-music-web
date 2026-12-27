import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, UploadCloud } from 'lucide-react';
import { MusicProvider, useMusic } from './context/MusicContext';
import { Sidebar } from './components/Sidebar';
import { TopPlayerBar } from './components/TopPlayerBar';
import { QueueDrawer } from './components/QueueDrawer';
import { MobileMiniPlayer } from './components/MobileMiniPlayer';
import { NowPlayingOverlay } from './components/NowPlayingOverlay';
import { HomeView } from './views/HomeView';
import { BrowseView } from './views/BrowseView';
import { RadioView } from './views/RadioView';
import { SearchView } from './views/SearchView';
import {
  LibraryAlbumsView,
  LibraryArtistsView,
  LibrarySongsView,
  LocalFilesView,
  PlaylistDetailView,
} from './views/LibraryViews';
import { AlbumDetailView, ArtistDetailView } from './views/DetailViews';
import { TelegramBridgeView } from './views/TelegramBridgeView';
import { MediaServerView } from './views/MediaServerView';
import { MobileLibraryHubView } from './views/MobileLibraryHubView';
import { ReplayView } from './views/ReplayView';
import { EditTrackModal } from './components/EditTrackModal';
import { AudioSettingsModal } from './components/AudioSettingsModal';

const ROOT_MOBILE_SECTIONS = new Set(['home', 'radio', 'library_hub', 'search']);

function AppShell() {
  const { nav, goBack, canGoBack, navigate, handleImportFiles, toastMessage, nowPlayingOpen } =
    useMusic();
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const viewKey = `${nav.section}:${nav.playlistId || ''}:${nav.albumId || ''}:${nav.artistName || ''}`;

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [viewKey]);

  const showMobileBackBar = !ROOT_MOBILE_SECTIONS.has(nav.section);

  const renderMainView = () => {
    switch (nav.section) {
      case 'home':
        return <HomeView />;
      case 'browse':
        return <BrowseView />;
      case 'radio':
        return <RadioView />;
      case 'search':
        return <SearchView />;
      case 'library_hub':
        return <MobileLibraryHubView />;
      case 'replay':
        return <ReplayView />;
      case 'recent':
        return <LibrarySongsView mode="recent" />;
      case 'songs':
        return <LibrarySongsView mode="songs" />;
      case 'favorites':
        return <LibrarySongsView mode="favorites" />;
      case 'albums':
        return <LibraryAlbumsView />;
      case 'artists':
        return <LibraryArtistsView />;
      case 'local':
        return <LocalFilesView />;
      case 'server':
        return <MediaServerView />;
      case 'telegram':
        return <TelegramBridgeView />;
      case 'playlist':
        return nav.playlistId ? <PlaylistDetailView playlistId={nav.playlistId} /> : <HomeView />;
      case 'album_detail':
        return nav.albumId ? (
          <AlbumDetailView albumId={nav.albumId} albumPreview={nav.albumPreview} />
        ) : (
          <HomeView />
        );
      case 'artist_detail':
        return nav.artistName ? <ArtistDetailView artistName={nav.artistName} /> : <HomeView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div
      className="fixed inset-0 w-full h-full overflow-hidden bg-[var(--am-bg)]"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDraggingFiles(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFiles(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        if (e.dataTransfer.files?.length) {
          handleImportFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Main App Shell — gently scales down with rounded corners behind the sliding Now Playing sheet (native iOS depth!) */}
      <div
        className={`h-full w-full flex overflow-hidden bg-[var(--am-bg)] text-[var(--am-text)] am-ios-spring transition-[transform,border-radius,opacity] duration-[380ms] will-change-transform ${
          nowPlayingOpen
            ? 'scale-[0.94] md:scale-[0.985] rounded-[24px] md:rounded-none opacity-65 md:opacity-90 pointer-events-none'
            : 'scale-100 rounded-none opacity-100'
        }`}
      >
        {/* Persistent Apple Music Translucent Sidebar */}
        <Sidebar />

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          {/* Authentic macOS Apple Music Top Transport + LCD Bar (Desktop/Tablet >= md) */}
          <TopPlayerBar />

          {/* Native iOS Top Safe-Area + Back Bar on Mobile Sub-Pages (< md) */}
          <div
            className="md:hidden shrink-0 bg-[var(--am-bg)]"
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            {showMobileBackBar && (
              <div className="px-3 pt-2 pb-1 flex items-center">
                <button
                  type="button"
                  onClick={() => (canGoBack ? goBack() : navigate({ section: 'library_hub' }))}
                  className="inline-flex items-center gap-0.5 text-[16px] font-medium text-[var(--am-accent)] active:opacity-60 transition-opacity cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 -ml-1" />
                  <span>Retour</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 flex min-h-0 overflow-hidden relative">
            <main ref={mainRef} className="flex-1 overflow-y-auto am-scroll min-w-0 pb-36 md:pb-0">
              <div key={viewKey} className="am-view-enter">
                {renderMainView()}
              </div>
            </main>

            {/* Smooth Slide-Over Up Next Queue Drawer */}
            <QueueDrawer />
          </div>
        </div>
      </div>

      {/* Mobile iOS 26 Liquid Glass Floating Mini Player + Bottom Tab Bar */}
      <MobileMiniPlayer />

      {/* Full-Screen Immersive Now Playing + Synced Lyrics */}
      <NowPlayingOverlay />

      {/* Track Metadata Editor & Audio Settings (EQ + Crossfade + Offline) */}
      <EditTrackModal />
      <AudioSettingsModal />

      {/* Global Drag & Drop Audio Overlay */}
      {isDraggingFiles && (
        <div
          onDragLeave={() => setIsDraggingFiles(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-6 pointer-events-none"
        >
          <div className="am-fade-scale rounded-3xl border-2 border-dashed border-[#FA233B] bg-[var(--am-bg-elevated)]/95 px-12 py-10 text-center shadow-2xl space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[var(--am-accent-soft)] text-[var(--am-accent)] flex items-center justify-center mx-auto">
              <UploadCloud className="w-8 h-8" />
            </div>
            <h2 className="text-[22px] font-bold">Déposez vos fichiers audio</h2>
            <p className="text-[14px] text-[var(--am-text-secondary)]">
              MP3, M4A, WAV, FLAC, OGG — ajout instantané à votre bibliothèque
            </p>
          </div>
        </div>
      )}

      {/* Subtle Apple Toast Notification */}
      {toastMessage && (
        <div className="am-toast-in fixed bottom-40 md:bottom-6 left-1/2 z-[60] pointer-events-none">
          <div className="am-glass-popover px-4 py-2.5 rounded-full text-[13px] font-medium text-[var(--am-text)] shadow-xl whitespace-nowrap max-w-[90vw] truncate">
            {toastMessage}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MusicProvider>
      <AppShell />
    </MusicProvider>
  );
}
