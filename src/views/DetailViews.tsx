import { useEffect, useState } from 'react';
import { ArrowDownCircle, Loader2, Play, Shuffle } from 'lucide-react';
import type { Album, Track } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { lookupITunesAlbum, searchITunesAlbums, searchITunesSongs } from '../services/itunesApi';
import { fetchServerAlbumTracks, searchMediaServer } from '../services/mediaServerApi';
import { groupTracksIntoAlbums } from './LibraryViews';
import { stripFeaturing } from '../services/metadataEnricher';
import { TrackRow } from '../components/TrackRow';
import { AlbumCard } from '../components/AlbumCard';
import { formatTotalDuration } from '../utils/format';

export function AlbumDetailView({
  albumId,
  albumPreview,
}: {
  albumId: string;
  albumPreview?: Album;
}) {
  const { playQueue, downloadTracksOffline, navigate, mediaServerConfig } = useMusic();
  const [album, setAlbum] = useState<Album | null>(albumPreview || null);
  const [tracks, setTracks] = useState<Track[]>(albumPreview?.tracks || []);
  const [loading, setLoading] = useState(!albumPreview?.tracks?.length);

  useEffect(() => {
    if (albumPreview?.tracks && albumPreview.tracks.length > 0) {
      setAlbum(albumPreview);
      setTracks(albumPreview.tracks);
      setLoading(false);
      return;
    }

    if (albumId.startsWith('subsonic-album-') || albumId.startsWith('jellyfin-album-')) {
      let active = true;
      setLoading(true);
      fetchServerAlbumTracks(mediaServerConfig, albumId)
        .then((res) => {
          if (!active) return;
          if (res.album) setAlbum(res.album);
          setTracks(res.tracks);
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    if (!albumId.startsWith('itunes-album-')) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    lookupITunesAlbum(albumId)
      .then((res) => {
        if (!active) return;
        if (res.album) setAlbum(res.album);
        setTracks(res.tracks);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [albumId, albumPreview]);

  if (loading && !album) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--am-accent)]" />
      </div>
    );
  }

  if (!album) {
    return <div className="p-10 text-[var(--am-text-secondary)]">Album introuvable.</div>;
  }

  const totalDur = tracks.reduce((s, t) => s + (t.duration || 0), 0);

  return (
    <div className="px-6 md:px-10 pb-24 pt-6 max-w-[1440px] mx-auto space-y-8">
      {/* Authentic Apple Music Album Header */}
      <div className="flex flex-col md:flex-row items-center md:items-end gap-8">
        <div
          className="w-56 h-56 sm:w-64 sm:h-64 rounded-[12px] overflow-hidden shrink-0 bg-[var(--am-bg-subtle)]"
          style={{ boxShadow: 'var(--am-shadow-art)' }}
        >
          <img src={album.artworkUrl} alt={album.title} className="w-full h-full object-cover" />
        </div>

        <div className="flex-1 text-center md:text-left space-y-1.5 min-w-0">
          <h1 className="text-[26px] sm:text-[34px] font-bold tracking-[-0.03em] leading-tight">
            {album.title}
          </h1>
          <button
            type="button"
            onClick={() => navigate({ section: 'artist_detail', artistName: album.artist })}
            className="text-[20px] font-medium text-[var(--am-accent)] hover:underline cursor-pointer"
          >
            {album.artist}
          </button>
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--am-text-tertiary)] pt-0.5">
            {[album.genre, album.releaseYear, tracks.length > 0 ? `${tracks.length} morceaux` : null]
              .filter(Boolean)
              .join(' • ')}
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center md:justify-start gap-3">
            <button
              type="button"
              disabled={tracks.length === 0}
              onClick={() => playQueue(tracks, 0, false)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[var(--am-accent)] hover:bg-[var(--am-accent-hover)] disabled:opacity-40 text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Lecture
            </button>
            <button
              type="button"
              disabled={tracks.length === 0}
              onClick={() => playQueue(tracks, 0, true)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[var(--am-bg-subtle)] hover:bg-[var(--am-bg-active)] disabled:opacity-40 text-[var(--am-accent)] text-[14px] font-semibold transition-colors cursor-pointer border border-[var(--am-border)]"
            >
              <Shuffle className="w-4 h-4" />
              Aléatoire
            </button>
            {tracks.length > 0 && tracks[0]?.source !== 'local' && (
              <button
                type="button"
                onClick={() => downloadTracksOffline(tracks)}
                title="Télécharger l'album pour écoute hors-ligne"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[var(--am-bg-subtle)] hover:bg-[var(--am-bg-active)] text-[var(--am-text)] text-[13.5px] font-semibold transition-colors cursor-pointer border border-[var(--am-border)]"
              >
                <ArrowDownCircle className="w-4 h-4 text-[var(--am-accent)]" />
                Hors-ligne
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tracklist */}
      {loading ? (
        <div className="py-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--am-accent)]" />
        </div>
      ) : (
        <div className="space-y-1 border-t border-[var(--am-border)] pt-3">
          {tracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              contextQueue={tracks}
              showArtwork={false}
              showAlbum={false}
            />
          ))}
          {tracks.length > 0 && (
            <p className="pt-5 px-3 text-[12.5px] text-[var(--am-text-tertiary)]">
              {tracks.length} morceau{tracks.length > 1 ? 'x' : ''}, {formatTotalDuration(totalDur)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function ArtistDetailView({ artistName }: { artistName: string }) {
  const { allLibraryTracks, playQueue, mediaServerConfig } = useMusic();
  const [songs, setSongs] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  const localArtistTracks = allLibraryTracks.filter((t) => {
    const target = artistName.toLowerCase();
    const primary = stripFeaturing(t.artist).toLowerCase();
    return t.artist.toLowerCase() === target || primary === target;
  });
  const localArtistAlbums = groupTracksIntoAlbums(localArtistTracks);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      searchITunesSongs(artistName, 16).catch(() => [] as Track[]),
      searchITunesAlbums(artistName, 10).catch(() => [] as Album[]),
      mediaServerConfig.connected
        ? searchMediaServer(mediaServerConfig, artistName).catch(() => ({ songs: [], albums: [], artists: [] }))
        : Promise.resolve({ songs: [], albums: [], artists: [] }),
    ])
      .then(([s, a, srv]) => {
        if (!active) return;
        const mergedSongs = [...srv.songs, ...s.filter((x) => !srv.songs.some((y) => y.id === x.id))];
        const mergedAlbums = [...srv.albums, ...a.filter((x) => !srv.albums.some((y) => y.id === x.id))];
        setSongs(mergedSongs);
        setAlbums(mergedAlbums);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [artistName, mediaServerConfig]);

  const combinedTracks = [
    ...localArtistTracks,
    ...songs.filter((s) => !localArtistTracks.some((l) => l.id === s.id)),
  ];
  const heroArt = combinedTracks[0]?.artworkUrl || albums[0]?.artworkUrl;

  return (
    <div className="px-6 md:px-10 pb-24 pt-6 max-w-[1440px] mx-auto space-y-10">
      {/* Artist Hero */}
      <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-[var(--am-border)]">
        <div
          className="w-36 h-36 sm:w-44 sm:h-44 rounded-full overflow-hidden shrink-0 bg-[var(--am-bg-subtle)]"
          style={{ boxShadow: 'var(--am-shadow-art)' }}
        >
          {heroArt && <img src={heroArt} alt={artistName} className="w-full h-full object-cover" />}
        </div>
        <div className="text-center sm:text-left space-y-3">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[var(--am-accent)]">
            Artiste
          </p>
          <h1 className="text-[32px] sm:text-[42px] font-bold tracking-[-0.03em] leading-none">
            {artistName}
          </h1>
          <div className="flex items-center justify-center sm:justify-start gap-3 pt-1">
            <button
              type="button"
              disabled={combinedTracks.length === 0}
              onClick={() => playQueue(combinedTracks, 0)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[var(--am-accent)] hover:bg-[var(--am-accent-hover)] text-white text-[13.5px] font-semibold cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Lire les titres phares
            </button>
          </div>
        </div>
      </div>

      {/* Top Songs */}
      <section>
        <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-3">Titres populaires</h2>
        {loading && combinedTracks.length === 0 ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--am-accent)]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-0.5">
            {combinedTracks.slice(0, 12).map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                contextQueue={combinedTracks}
                showAlbum={false}
              />
            ))}
          </div>
        )}
      </section>

      {/* Albums */}
      {(localArtistAlbums.length > 0 || albums.length > 0) && (
        <section>
          <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-4">Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {localArtistAlbums.map((album) => (
              <AlbumCard
                key={album.id}
                album={album}
                onPlayAlbum={(a) => a.tracks && playQueue(a.tracks, 0)}
              />
            ))}
            {albums
              .filter(
                (a) =>
                  !localArtistAlbums.some(
                    (la) => la.title.toLowerCase() === a.title.toLowerCase()
                  )
              )
              .map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
