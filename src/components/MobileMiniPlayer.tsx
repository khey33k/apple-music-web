import { useRef, useState } from 'react';
import {
  Home,
  Library,
  Loader2,
  Pause,
  Play,
  Radio,
  Search,
  SkipForward,
} from 'lucide-react';
import type { NavSection } from '../types/music';
import { useMusic } from '../context/MusicContext';

const LIBRARY_SECTIONS: NavSection[] = [
  'library_hub',
  'replay',
  'recent',
  'artists',
  'albums',
  'songs',
  'favorites',
  'local',
  'telegram',
  'server',
  'playlist',
];

export function MobileMiniPlayer() {
  const {
    nav,
    navigate,
    currentTrack,
    isPlaying,
    isLoadingAudio,
    togglePlay,
    nextTrack,
    prevTrack,
    nowPlayingOpen,
    setNowPlayingOpen,
  } = useMusic();

  // Smooth horizontal swipe on the mini-player (Left = Next, Right = Previous, exact iOS Apple Music gesture!)
  const [swipeX, setSwipeX] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);

  const handleMiniTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    swipedRef.current = false;
  };

  const handleMiniTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      swipedRef.current = true;
      setSwipeX(Math.max(-68, Math.min(68, dx * 0.55)));
    }
  };

  const handleMiniTouchEnd = () => {
    if (swipeX <= -30) {
      nextTrack();
    } else if (swipeX >= 30) {
      prevTrack();
    }
    setSwipeX(0);
    touchStartRef.current = null;
  };

  const isLibraryActive = LIBRARY_SECTIONS.includes(nav.section);

  const tabs: {
    id: string;
    label: string;
    section: NavSection;
    active: boolean;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'home',
      label: 'Accueil',
      section: 'home',
      active: nav.section === 'home' || nav.section === 'browse',
      icon: <Home className="w-[21px] h-[21px]" strokeWidth={2.1} />,
    },
    {
      id: 'radio',
      label: 'Radio',
      section: 'radio',
      active: nav.section === 'radio',
      icon: <Radio className="w-[21px] h-[21px]" strokeWidth={2.1} />,
    },
    {
      id: 'library',
      label: 'Bibliothèque',
      section: 'library_hub',
      active: isLibraryActive,
      icon: <Library className="w-[21px] h-[21px]" strokeWidth={2.1} />,
    },
    {
      id: 'search',
      label: 'Recherche',
      section: 'search',
      active: nav.section === 'search',
      icon: <Search className="w-[21px] h-[21px]" strokeWidth={2.1} />,
    },
  ];

  return (
    <div
      className={`md:hidden fixed inset-x-0 bottom-0 z-40 px-3 pt-2 pointer-events-none am-ios-spring transition-[transform,opacity] duration-[340ms] ${
        nowPlayingOpen ? 'translate-y-8 opacity-0' : 'translate-y-0 opacity-100'
      }`}
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="max-w-[440px] mx-auto space-y-2.5">
        {/* Floating iOS 26 Liquid Glass Mini-Player Pill (Swipe Left/Right to skip tracks!) */}
        {currentTrack && (
          <div
            onClick={() => {
              if (!swipedRef.current) setNowPlayingOpen(true);
            }}
            onTouchStart={handleMiniTouchStart}
            onTouchMove={handleMiniTouchMove}
            onTouchEnd={handleMiniTouchEnd}
            style={{
              transform: swipeX !== 0 ? `translate3d(${swipeX}px, 0, 0)` : undefined,
              transition: swipeX !== 0 ? 'none' : 'transform 260ms cubic-bezier(0.32, 0.72, 0, 1)',
            }}
            className="am-liquid-glass am-miniplayer-enter pointer-events-auto rounded-full pl-2.5 pr-3 py-2 flex items-center gap-3 cursor-pointer active:scale-[0.97]"
          >
            <img
              src={currentTrack.artworkUrl}
              alt={currentTrack.title}
              className="w-10 h-10 rounded-[10px] object-cover shadow-sm shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-semibold truncate text-[var(--am-text)] leading-tight">
                {currentTrack.title}
              </p>
              <p className="text-[12.5px] text-[var(--am-text-secondary)] truncate leading-tight mt-0.5">
                {currentTrack.artist}
              </p>
            </div>
            <div
              className="flex items-center gap-0.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={togglePlay}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--am-text)] active:scale-90 transition-transform"
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
              >
                {isLoadingAudio ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--am-accent)]" />
                ) : isPlaying ? (
                  <Pause className="w-[21px] h-[21px] fill-current" />
                ) : (
                  <Play className="w-[21px] h-[21px] fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--am-text)] active:scale-90 transition-transform"
                aria-label="Suivant"
              >
                <SkipForward className="w-[21px] h-[21px] fill-current" />
              </button>
            </div>
          </div>
        )}

        {/* Floating iOS 26 Liquid Glass Bottom Tab Bar Pill */}
        <nav
          aria-label="Navigation principale"
          className="am-liquid-glass pointer-events-auto rounded-full p-1.5 grid grid-cols-4 gap-1"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate({ section: tab.section })}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-full transition-all select-none ${
                tab.active
                  ? 'bg-black/[0.08] dark:bg-white/[0.15] text-[var(--am-accent)]'
                  : 'text-[var(--am-text)]/80 active:scale-95'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] font-semibold tracking-[-0.01em] mt-0.5 truncate max-w-full">
                {tab.label}
              </span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
