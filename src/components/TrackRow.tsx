import { CheckCircle2, Heart, Pause, Play, Send, HardDrive, Server } from 'lucide-react';
import type { Track } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { formatTime } from '../utils/format';
import { EqualizerBars } from './EqualizerBars';
import { TrackMenu } from './TrackMenu';

interface TrackRowProps {
  track: Track;
  index: number;
  contextQueue: Track[];
  showArtwork?: boolean;
  showAlbum?: boolean;
  zebra?: boolean;
  playlistId?: string;
}

export function TrackRow({
  track,
  index,
  contextQueue,
  showArtwork = true,
  showAlbum = true,
  zebra = true,
  playlistId,
}: TrackRowProps) {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    favoriteIds,
    offlineIds,
    toggleFavorite,
    navigate,
    allLibraryTracks,
  } = useMusic();

  const isCurrent = currentTrack?.id === track.id;
  const isFav = favoriteIds.has(track.id);
  const isOffline = offlineIds.has(track.id);

  return (
    <div
      onClick={() => playTrack(track, contextQueue)}
      className={`group flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all duration-150 active:scale-[0.985] select-none ${
        isCurrent
          ? 'bg-[var(--am-accent-soft)]'
          : zebra && index % 2 === 1
          ? 'bg-[var(--am-zebra)] hover:bg-[var(--am-bg-hover)]'
          : 'hover:bg-[var(--am-bg-hover)]'
      }`}
    >
      {/* Index or Artwork */}
      {showArtwork ? (
        <div className="relative w-10 h-10 rounded-[6px] overflow-hidden shrink-0 shadow-xs bg-[var(--am-bg-subtle)]">
          <img
            src={track.artworkUrl}
            alt={track.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
          <div
            className={`absolute inset-0 flex items-center justify-center transition-opacity ${
              isCurrent
                ? 'bg-black/45 opacity-100'
                : 'bg-black/40 opacity-0 group-hover:opacity-100'
            }`}
          >
            {isCurrent ? (
              <EqualizerBars playing={isPlaying} color="#ffffff" size="sm" />
            ) : (
              <Play className="w-4 h-4 text-white fill-white ml-0.5" />
            )}
          </div>
        </div>
      ) : (
        <div className="w-7 flex items-center justify-center shrink-0 text-[13px] tabular-nums text-[var(--am-text-tertiary)]">
          {isCurrent ? (
            <EqualizerBars playing={isPlaying} color="var(--am-accent)" size="sm" />
          ) : (
            <>
              <span className="group-hover:hidden">{track.trackNumber || index + 1}</span>
              <span className="hidden group-hover:inline-flex text-[var(--am-accent)]">
                {isCurrent && isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </span>
            </>
          )}
        </div>
      )}

      {/* Title & Artist */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`text-[14px] font-medium truncate ${
              isCurrent ? 'text-[var(--am-accent)]' : 'text-[var(--am-text)]'
            }`}
          >
            {track.title}
          </span>
          {track.explicit && (
            <span className="shrink-0 inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] bg-[var(--am-text-tertiary)]/25 text-[9px] font-bold text-[var(--am-text-secondary)]">
              E
            </span>
          )}
          {(track.source === 'subsonic' || track.source === 'jellyfin') && (
            <span
              title={`Streamé en intégralité depuis votre serveur (${track.audioFormat || track.audioQuality || 'Audio'})`}
              className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-500/15 text-violet-500"
            >
              <Server className="w-2.5 h-2.5" />
              {track.audioQuality === 'Lossless' ? 'Lossless' : track.audioFormat || 'Serveur'}
            </span>
          )}
          {track.source === 'telegram' && (
            <span
              title="Streamé depuis votre Bot Telegram"
              className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-500/15 text-sky-500"
            >
              <Send className="w-2.5 h-2.5" />
              TG
            </span>
          )}
          {track.source === 'local' && (
            <span
              title="Fichier audio local"
              className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-500"
            >
              <HardDrive className="w-2.5 h-2.5" />
              Local
            </span>
          )}
          {isOffline && (
            <span title="Téléchargé hors-ligne" className="shrink-0 text-emerald-500">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigate({ section: 'artist_detail', artistName: track.artist });
          }}
          className="text-[12.5px] text-[var(--am-text-secondary)] hover:underline truncate max-w-full block text-left"
        >
          {track.artist}
        </button>
      </div>

      {/* Album column (Desktop) */}
      {showAlbum && (
        <div className="hidden md:block w-[28%] min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (track.albumId) {
                navigate({ section: 'album_detail', albumId: track.albumId });
              } else if (track.album) {
                const matchingTracks = allLibraryTracks
                  .filter((t) => t.album.toLowerCase() === track.album.toLowerCase())
                  .sort((a, b) => (a.trackNumber || 999) - (b.trackNumber || 999));
                navigate({
                  section: 'album_detail',
                  albumId: `lib-album-${encodeURIComponent(track.album.toLowerCase())}`,
                  albumPreview: {
                    id: `lib-album-${encodeURIComponent(track.album.toLowerCase())}`,
                    title: track.album,
                    artist: track.artist,
                    artworkUrl: track.artworkUrl,
                    genre: track.genre,
                    releaseYear: track.releaseYear,
                    source: track.source,
                    trackCount: matchingTracks.length || 1,
                    tracks: matchingTracks.length > 0 ? matchingTracks : [track],
                  },
                });
              }
            }}
            className="text-[13px] text-[var(--am-text-secondary)] truncate max-w-full block text-left hover:underline cursor-pointer"
          >
            {track.album}
          </button>
        </div>
      )}

      {/* Right actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(track);
          }}
          title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
            isFav
              ? 'text-[var(--am-accent)] opacity-100'
              : 'text-[var(--am-text-tertiary)] opacity-0 group-hover:opacity-100 hover:text-[var(--am-accent)]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
        </button>

        <span className="w-11 text-right text-[12.5px] tabular-nums text-[var(--am-text-tertiary)]">
          {track.duration > 0 ? formatTime(track.duration) : '—'}
        </span>

        <TrackMenu track={track} playlistId={playlistId} compact />
      </div>
    </div>
  );
}
