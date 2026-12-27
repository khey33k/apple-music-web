import { useMemo } from 'react';
import {
  ChevronRight,
  Disc3,
  HardDrive,
  Heart,
  ListMusic,
  Mic2,
  Moon,
  Music2,
  Plus,
  Send,
  Server,
  SlidersHorizontal,
  Sun,
  Trophy,
} from 'lucide-react';
import type { NavSection } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { AlbumCard } from '../components/AlbumCard';
import { groupTracksIntoAlbums } from './LibraryViews';

export function MobileLibraryHubView() {
  const {
    navigate,
    allLibraryTracks,
    telegramTracks,
    localTracks,
    favoriteIds,
    playlists,
    mediaServerConfig,
    createPlaylist,
    playQueue,
    setAudioSettingsOpen,
    theme,
    toggleTheme,
  } = useMusic();

  const recentAlbums = useMemo(
    () => groupTracksIntoAlbums(allLibraryTracks).slice(0, 12),
    [allLibraryTracks]
  );

  const mainRows: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    count?: number | string;
    onClick?: () => void;
  }[] = [
    {
      id: 'playlist',
      label: 'Playlists',
      icon: <ListMusic className="w-[22px] h-[22px]" strokeWidth={1.85} />,
      count: playlists.length > 0 ? playlists.length : undefined,
      onClick: () => {
        if (playlists[0]) navigate({ section: 'playlist', playlistId: playlists[0].id });
        else {
          const created = createPlaylist('Ma Playlist');
          navigate({ section: 'playlist', playlistId: created.id });
        }
      },
    },
    {
      id: 'artists',
      label: 'Artistes',
      icon: <Mic2 className="w-[22px] h-[22px]" strokeWidth={1.85} />,
    },
    {
      id: 'albums',
      label: 'Albums',
      icon: <Disc3 className="w-[22px] h-[22px]" strokeWidth={1.85} />,
      count: recentAlbums.length > 0 ? recentAlbums.length : undefined,
    },
    {
      id: 'songs',
      label: 'Morceaux',
      icon: <Music2 className="w-[22px] h-[22px]" strokeWidth={1.85} />,
      count: allLibraryTracks.length > 0 ? allLibraryTracks.length : undefined,
    },
    {
      id: 'favorites',
      label: 'Favoris',
      icon: <Heart className="w-[22px] h-[22px]" strokeWidth={1.85} />,
      count: favoriteIds.size > 0 ? favoriteIds.size : undefined,
    },
    {
      id: 'replay',
      label: 'Replay',
      icon: <Trophy className="w-[22px] h-[22px]" strokeWidth={1.85} />,
    },
  ];

  const sourceRows: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    badge?: string;
    color: string;
  }[] = [
    {
      id: 'telegram',
      label: 'Bot Telegram',
      icon: <Send className="w-[20px] h-[20px]" strokeWidth={1.9} />,
      badge: telegramTracks.length > 0 ? `${telegramTracks.length}` : 'Lier',
      color: 'text-sky-500',
    },
    {
      id: 'server',
      label: 'Serveur Musical',
      icon: <Server className="w-[20px] h-[20px]" strokeWidth={1.9} />,
      badge: mediaServerConfig.connected ? 'Connecté' : 'Lossless',
      color: 'text-violet-500',
    },
    {
      id: 'local',
      label: 'Fichiers locaux',
      icon: <HardDrive className="w-[20px] h-[20px]" strokeWidth={1.9} />,
      badge: localTracks.length > 0 ? `${localTracks.length}` : undefined,
      color: 'text-emerald-500',
    },
  ];

  return (
    <div className="px-5 pb-40 pt-3 max-w-[900px] mx-auto space-y-7">
      {/* Native iOS Bibliothèque Header */}
      <header className="flex items-center justify-between pt-1">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] leading-none text-[var(--am-text)]">
          Bibliothèque
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAudioSettingsOpen(true)}
            aria-label="Égaliseur et réglages audio"
            className="w-9 h-9 rounded-full bg-[var(--am-bg-subtle)] border border-[var(--am-border)] flex items-center justify-center text-[var(--am-accent)] active:scale-90 transition-transform"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const pl = createPlaylist(`Playlist ${playlists.length + 1}`);
              navigate({ section: 'playlist', playlistId: pl.id });
            }}
            aria-label="Nouvelle playlist"
            className="w-9 h-9 rounded-full bg-[var(--am-bg-subtle)] border border-[var(--am-border)] flex items-center justify-center text-[var(--am-accent)] active:scale-90 transition-transform"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Changer de thème"
            className="w-9 h-9 rounded-full bg-[var(--am-bg-subtle)] border border-[var(--am-border)] flex items-center justify-center text-[var(--am-text)] active:scale-90 transition-transform"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--am-accent)]" />
            )}
          </button>
        </div>
      </header>

      {/* Authentic iOS Apple Music List Rows */}
      <section className="divide-y divide-[var(--am-border)] border-b border-[var(--am-border)]">
        {mainRows.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => (row.onClick ? row.onClick() : navigate({ section: row.id }))}
            className="w-full py-3.5 flex items-center gap-3.5 text-left active:opacity-65 transition-opacity cursor-pointer"
          >
            <span className="text-[var(--am-accent)] shrink-0">{row.icon}</span>
            <span className="flex-1 text-[19px] font-normal tracking-[-0.01em] text-[var(--am-text)]">
              {row.label}
            </span>
            {row.count !== undefined && (
              <span className="text-[14px] tabular-nums text-[var(--am-text-tertiary)]">
                {row.count}
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-[var(--am-text-tertiary)] shrink-0" />
          </button>
        ))}
      </section>

      {/* Sources Section (Telegram, Navidrome, Local) */}
      <section className="space-y-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--am-text-tertiary)] pb-1">
          Sources
        </p>
        <div className="divide-y divide-[var(--am-border)] border-t border-b border-[var(--am-border)]">
          {sourceRows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => navigate({ section: row.id })}
              className="w-full py-3 flex items-center gap-3.5 text-left active:opacity-65 transition-opacity cursor-pointer"
            >
              <span className={`${row.color} shrink-0`}>{row.icon}</span>
              <span className="flex-1 text-[17px] font-normal text-[var(--am-text)]">
                {row.label}
              </span>
              {row.badge && (
                <span className="text-[12.5px] font-medium px-2 py-0.5 rounded-full bg-[var(--am-bg-subtle)] text-[var(--am-text-secondary)]">
                  {row.badge}
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-[var(--am-text-tertiary)] shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* Ajouts récents 2-column grid (classic iPhone Apple Music Library) */}
      {recentAlbums.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[21px] font-bold tracking-[-0.02em]">Ajouts récents</h2>
            <button
              type="button"
              onClick={() => navigate({ section: 'albums' })}
              className="text-[14px] font-medium text-[var(--am-accent)]"
            >
              Tout voir
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {recentAlbums.map((album) => (
              <AlbumCard
                key={album.id}
                album={album}
                onPlayAlbum={(a) => a.tracks && playQueue(a.tracks, 0)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
