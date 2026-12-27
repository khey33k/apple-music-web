import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownCircle,
  Check,
  CheckCircle2,
  Disc3,
  Heart,
  ListEnd,
  ListPlus,
  ListStart,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  UserRound,
} from 'lucide-react';
import type { Track } from '../types/music';
import { useMusic } from '../context/MusicContext';

interface TrackMenuProps {
  track: Track;
  playlistId?: string;
  compact?: boolean;
}

export function TrackMenu({ track, playlistId, compact = false }: TrackMenuProps) {
  const [open, setOpen] = useState(false);
  const [showPlaylists, setShowPlaylists] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const {
    favoriteIds,
    toggleFavorite,
    addToQueueNext,
    addToQueueEnd,
    saveTrackToLibrary,
    isTrackInLibrary,
    playlists,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    createPlaylist,
    removeLocalTrack,
    removeTelegramTrack,
    offlineIds,
    downloadingIds,
    downloadTrackOffline,
    deleteOfflineTrack,
    setEditingTrack,
    navigate,
  } = useMusic();

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowPlaylists(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const isFav = favoriteIds.has(track.id);
  const inLib = isTrackInLibrary(track.id);
  const isOffline = offlineIds.has(track.id) || track.source === 'local';
  const isDownloading = downloadingIds.has(track.id);

  return (
    <div className="relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setShowPlaylists(false);
        }}
        title="Plus d'options"
        className={`flex items-center justify-center rounded-full transition-colors ${
          compact ? 'w-7 h-7' : 'w-8 h-8'
        } hover:bg-[var(--am-bg-active)] text-[var(--am-accent)]`}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="am-glass-popover absolute right-0 top-full mt-1.5 z-50 w-56 rounded-xl py-1.5 text-[13px] select-none"
          style={{ color: 'var(--am-text)' }}
        >
          <button
            type="button"
            onClick={() => {
              addToQueueNext(track);
              setOpen(false);
            }}
            className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
          >
            <ListStart className="w-4 h-4 text-[var(--am-accent)]" />
            <span>Lire ensuite</span>
          </button>

          <button
            type="button"
            onClick={() => {
              addToQueueEnd(track);
              setOpen(false);
            }}
            className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
          >
            <ListEnd className="w-4 h-4 text-[var(--am-accent)]" />
            <span>Lire en dernier</span>
          </button>

          <div className="my-1 border-t border-[var(--am-border)]" />

          {!inLib && (
            <button
              type="button"
              onClick={() => {
                saveTrackToLibrary(track);
                setOpen(false);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
            >
              <Plus className="w-4 h-4 text-[var(--am-accent)]" />
              <span>Ajouter à la bibliothèque</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              toggleFavorite(track);
              setOpen(false);
            }}
            className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
          >
            <Heart className={`w-4 h-4 text-[var(--am-accent)] ${isFav ? 'fill-current' : ''}`} />
            <span>{isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}</span>
          </button>

          {track.source !== 'local' && (
            <button
              type="button"
              onClick={() => {
                if (isOffline) deleteOfflineTrack(track.id);
                else downloadTrackOffline(track);
                setOpen(false);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
            >
              {isDownloading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[var(--am-accent)]" />
              ) : isOffline ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <ArrowDownCircle className="w-4 h-4 text-[var(--am-accent)]" />
              )}
              <span>{isOffline ? 'Retirer du hors-ligne' : 'Télécharger hors-ligne'}</span>
            </button>
          )}

          {(track.source === 'telegram' || track.source === 'local') && (
            <button
              type="button"
              onClick={() => {
                setEditingTrack(track);
                setOpen(false);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
            >
              <Pencil className="w-4 h-4 text-[var(--am-text-secondary)]" />
              <span>Modifier les infos…</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowPlaylists((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between hover:bg-[var(--am-bg-hover)] text-left"
          >
            <span className="flex items-center gap-2.5">
              <ListPlus className="w-4 h-4 text-[var(--am-accent)]" />
              <span>Ajouter à une playlist</span>
            </span>
            <span className="text-[11px] text-[var(--am-text-tertiary)]">{showPlaylists ? '▾' : '▸'}</span>
          </button>

          {showPlaylists && (
            <div className="mx-2 my-1 rounded-lg bg-[var(--am-bg-subtle)] p-1 max-h-40 overflow-y-auto">
              {playlists.map((pl) => {
                const already = pl.trackIds.includes(track.id);
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      addTrackToPlaylist(pl.id, track);
                      setOpen(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-md flex items-center justify-between text-[12px] hover:bg-[var(--am-bg-hover)] text-left"
                  >
                    <span className="truncate">{pl.name}</span>
                    {already && <Check className="w-3.5 h-3.5 text-[var(--am-accent)] shrink-0" />}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  createPlaylist(`Mix ${track.artist}`, '', track);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-[12px] text-[var(--am-accent)] hover:bg-[var(--am-bg-hover)] font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nouvelle playlist…</span>
              </button>
            </div>
          )}

          {(track.albumId || track.artist) && (
            <>
              <div className="my-1 border-t border-[var(--am-border)]" />
              {track.albumId && (
                <button
                  type="button"
                  onClick={() => {
                    navigate({ section: 'album_detail', albumId: track.albumId });
                    setOpen(false);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
                >
                  <Disc3 className="w-4 h-4 text-[var(--am-text-secondary)]" />
                  <span>Afficher l’album</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  navigate({ section: 'artist_detail', artistName: track.artist });
                  setOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-[var(--am-bg-hover)] text-left"
              >
                <UserRound className="w-4 h-4 text-[var(--am-text-secondary)]" />
                <span>Afficher l’artiste</span>
              </button>
            </>
          )}

          {playlistId && (
            <>
              <div className="my-1 border-t border-[var(--am-border)]" />
              <button
                type="button"
                onClick={() => {
                  removeTrackFromPlaylist(playlistId, track.id);
                  setOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-red-500/10 text-red-500 text-left"
              >
                <Trash2 className="w-4 h-4" />
                <span>Retirer de la playlist</span>
              </button>
            </>
          )}

          {(track.source === 'local' || track.source === 'telegram') && (
            <>
              <div className="my-1 border-t border-[var(--am-border)]" />
              <button
                type="button"
                onClick={() => {
                  if (track.source === 'local') removeLocalTrack(track.id);
                  else removeTelegramTrack(track.id);
                  setOpen(false);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-red-500/10 text-red-500 text-left"
              >
                <Trash2 className="w-4 h-4" />
                <span>Supprimer de la bibliothèque</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
