import { useEffect, useMemo, useState } from 'react';
import { Loader2, Play, Search as SearchIcon, X } from 'lucide-react';
import type { Album, ArtistSummary, Track } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { GENRE_CATEGORIES, searchITunesAll } from '../services/itunesApi';
import { searchMediaServer } from '../services/mediaServerApi';
import { TrackRow } from '../components/TrackRow';
import { AlbumCard } from '../components/AlbumCard';

export function SearchView() {
  const {
    searchQuery,
    setSearchQuery,
    allLibraryTracks,
    mediaServerConfig,
    playTrack,
    navigate,
  } = useMusic();

  const [songs, setSongs] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<ArtistSummary[]>([]);
  const [serverSearchSongs, setServerSearchSongs] = useState<Track[]>([]);
  const [serverSearchAlbums, setServerSearchAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(false);

  const trimmed = searchQuery.trim();

  // Instant local + Telegram matches
  const localMatches = useMemo(() => {
    if (!trimmed) return [];
    const q = trimmed.toLowerCase();
    return allLibraryTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [allLibraryTracks, trimmed]);

  // Debounced iTunes + Connected Media Server Search
  useEffect(() => {
    if (!trimmed) {
      setSongs([]);
      setAlbums([]);
      setArtists([]);
      setServerSearchSongs([]);
      setServerSearchAlbums([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      Promise.all([
        searchITunesAll(trimmed).catch(() => ({ songs: [], albums: [], artists: [] })),
        mediaServerConfig.connected
          ? searchMediaServer(mediaServerConfig, trimmed).catch(() => ({
              songs: [],
              albums: [],
              artists: [],
            }))
          : Promise.resolve({ songs: [], albums: [], artists: [] }),
      ]).then(([itunesRes, srvRes]) => {
        if (cancelled) return;
        setServerSearchSongs(srvRes.songs);
        setServerSearchAlbums(srvRes.albums);
        setSongs(itunesRes.songs);
        setAlbums([...srvRes.albums, ...itunesRes.albums]);
        setArtists([...srvRes.artists, ...itunesRes.artists]);
        setLoading(false);
      });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmed, mediaServerConfig]);

  const combinedPersonalMatches = useMemo(() => {
    const seen = new Set<string>();
    const out: Track[] = [];
    for (const t of [...serverSearchSongs, ...localMatches]) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        out.push(t);
      }
    }
    return out;
  }, [serverSearchSongs, localMatches]);

  const topResult = combinedPersonalMatches[0] || songs[0];

  return (
    <div className="px-5 md:px-10 pb-24 pt-3 md:pt-4 max-w-[1440px] mx-auto space-y-7">
      <header className="space-y-3.5">
        <h1 className="text-[34px] md:text-[36px] font-bold tracking-[-0.03em] leading-none md:leading-normal">
          Rechercher
        </h1>

        {/* Native iOS Rounded Search Pill */}
        <div className="relative max-w-2xl">
          <SearchIcon className="w-4 h-4 text-[var(--am-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Artistes, morceaux, paroles, etc."
            className="w-full pl-10 pr-10 py-2.5 rounded-full md:rounded-xl bg-[var(--am-bg-subtle)] border border-[var(--am-border)] text-[15px] text-[var(--am-text)] placeholder:text-[var(--am-text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--am-accent)]/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[var(--am-bg-hover)] text-[var(--am-text-tertiary)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Empty state: Apple Music Category Grid */}
      {!trimmed ? (
        <section>
          <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-4">
            Parcourir les catégories
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {GENRE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSearchQuery(cat.name)}
                className="relative h-28 sm:h-32 rounded-[12px] p-4 text-left text-white overflow-hidden transition-transform duration-200 hover:scale-[1.02] cursor-pointer shadow-sm"
                style={{ background: cat.gradient }}
              >
                <span className="relative z-10 text-[16px] font-bold tracking-[-0.015em] leading-tight block">
                  {cat.name}
                </span>
                <span className="absolute -right-4 -bottom-4 w-20 h-20 rounded-2xl bg-white/15 rotate-12" />
              </button>
            ))}
          </div>
        </section>
      ) : loading && localMatches.length === 0 && songs.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--am-text-secondary)]">
          <Loader2 className="w-7 h-7 animate-spin text-[var(--am-accent)]" />
          <p className="text-[14px]">Recherche dans le catalogue…</p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Top Result + Local Matches */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {topResult && (
              <div className="lg:col-span-5">
                <h2 className="text-[18px] font-bold tracking-[-0.02em] mb-3">Meilleur résultat</h2>
                <div
                  onClick={() => playTrack(topResult, songs.length > 0 ? songs : localMatches)}
                  className="group p-5 rounded-[14px] bg-[var(--am-bg-subtle)] border border-[var(--am-border)] hover:bg-[var(--am-bg-hover)] transition-colors cursor-pointer flex items-center gap-4"
                >
                  <div className="relative w-24 h-24 rounded-[10px] overflow-hidden shrink-0 shadow-md">
                    <img
                      src={topResult.artworkUrl}
                      alt={topResult.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Play className="w-7 h-7 text-white fill-white ml-0.5" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10.5px] font-bold uppercase tracking-[0.06em] px-2 py-0.5 rounded-full bg-[var(--am-accent-soft)] text-[var(--am-accent)] mb-1.5">
                      {topResult.source === 'subsonic' || topResult.source === 'jellyfin'
                        ? `Serveur • ${topResult.audioQuality || 'Complet'}`
                        : topResult.source === 'telegram'
                        ? 'Bot Telegram'
                        : topResult.source === 'local'
                        ? 'Fichier local'
                        : 'Morceau'}
                    </span>
                    <h3 className="text-[19px] font-bold truncate leading-tight">{topResult.title}</h3>
                    <p className="text-[14px] text-[var(--am-text-secondary)] truncate mt-0.5">
                      {topResult.artist}
                    </p>
                    <p className="text-[12px] text-[var(--am-text-tertiary)] truncate">
                      {topResult.album}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Songs list */}
            <div className={topResult ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <h2 className="text-[18px] font-bold tracking-[-0.02em] mb-3">
                Morceaux {loading && <Loader2 className="inline w-4 h-4 ml-1 animate-spin text-[var(--am-accent)]" />}
              </h2>
              {combinedPersonalMatches.length === 0 && songs.length === 0 ? (
                <p className="text-[14px] text-[var(--am-text-secondary)]">
                  Aucun résultat pour « {trimmed} ».
                </p>
              ) : (
                <div className="space-y-0.5">
                  {[
                    ...combinedPersonalMatches,
                    ...songs.filter((s) => !combinedPersonalMatches.some((l) => l.id === s.id)),
                  ]
                    .slice(0, 8)
                    .map((track, idx, arr) => (
                      <TrackRow
                        key={track.id}
                        track={track}
                        index={idx}
                        contextQueue={arr}
                        showAlbum={false}
                      />
                    ))}
                </div>
              )}
              {serverSearchAlbums.length > 0 && (
                <p className="mt-2 text-[12px] text-violet-500 font-medium">
                  + {serverSearchAlbums.length} album{serverSearchAlbums.length > 1 ? 's' : ''} complet
                  {serverSearchAlbums.length > 1 ? 's' : ''} sur votre serveur ci-dessous
                </p>
              )}
            </div>
          </div>

          {/* Artists */}
          {artists.length > 0 && (
            <section>
              <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-4">Artistes</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-5">
                {artists.slice(0, 6).map((artist) => (
                  <div
                    key={artist.id}
                    onClick={() => navigate({ section: 'artist_detail', artistName: artist.name })}
                    className="group cursor-pointer flex flex-col items-center text-center"
                  >
                    <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden shadow-md bg-[var(--am-bg-subtle)] group-hover:scale-[1.03] transition-transform">
                      <img
                        src={artist.artworkUrl}
                        alt={artist.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="mt-2.5 text-[14px] font-semibold truncate max-w-full">
                      {artist.name}
                    </p>
                    <p className="text-[12px] text-[var(--am-text-tertiary)]">Artiste</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Albums */}
          {albums.length > 0 && (
            <section>
              <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-4">Albums</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {albums.map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </div>
            </section>
          )}

          {/* Full Songs List */}
          {songs.length > 6 && (
            <section>
              <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-3">Plus de morceaux</h2>
              <div className="space-y-0.5">
                {songs.slice(6).map((track, idx) => (
                  <TrackRow key={track.id} track={track} index={idx} contextQueue={songs} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
