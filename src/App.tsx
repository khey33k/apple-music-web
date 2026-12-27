import { useEffect, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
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

function AppShell() {
  const { nav, handleImportFiles, toastMessage } = useMusic();
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [nav.section, nav.playlistId, nav.albumId, nav.artistName]);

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
      className="h-screen w-screen flex overflow-hidden bg-[var(--am-bg)] text-[var(--am-text)] relative"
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
      {/* Persistent Apple Music Translucent Sidebar */}
      <Sidebar />

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Authentic macOS Apple Music Top Transport + LCD Bar */}
        <TopPlayerBar />

        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          <main ref={mainRef} className="flex-1 overflow-y-auto am-scroll min-w-0">
            {renderMainView()}
          </main>

          {/* Optional Slide-Over Up Next Queue Drawer */}
          <QueueDrawer />
        </div>
      </div>

      {/* Mobile Floating Mini Player */}
      <MobileMiniPlayer />

      {/* Full-Screen Immersive Now Playing + Synced Lyrics */}
      <NowPlayingOverlay />

      {/* Global Drag & Drop Audio Overlay */}
      {isDraggingFiles && (
        <div
          onDragLeave={() => setIsDraggingFiles(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-6 pointer-events-none"
        >
          <div className="rounded-3xl border-2 border-dashed border-[#FA233B] bg-[var(--am-bg-elevated)]/95 px-12 py-10 text-center shadow-2xl space-y-3">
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
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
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
