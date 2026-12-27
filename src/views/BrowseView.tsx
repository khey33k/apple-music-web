import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import type { Album, Track } from '../types/music';
import { GENRE_CATEGORIES, searchITunesMultiAlbums, searchITunesMultiSongs, searchITunesSongs } from '../services/itunesApi';
import { useMusic } from '../context/MusicContext';
import { AlbumCard } from '../components/AlbumCard';
import { EqualizerBars } from '../components/EqualizerBars';
import { TrackMenu } from '../components/TrackMenu';

const SPOTLIGHTS = [
  {
    id: 'spot-1',
    eyebrow: 'ESSENTIELS AUDIO SPATIAL',
    title: 'Random Access Memories',
    subtitle: 'Daft Punk — Chef-d’œuvre électronique',
    query: 'Daft Punk Random Access Memories',
    gradient: 'linear-gradient(135deg, #18181B 0%, #3F3F46 45%, #B45309 100%)',
  },
  {
    id: 'spot-2',
    eyebrow: 'SÉLECTION DE LA RÉDACTION',
    title: 'After Hours & Dawn FM',
    subtitle: 'The Weeknd — Synth-pop nocturne cinématique',
    query: 'The Weeknd Blinding Lights',
    gradient: 'linear-gradient(135deg, #7F1D1D 0%, #FA233B 55%, #18181B 100%)',
  },
];

export function BrowseView() {
  const { currentTrack, isPlaying, playTrack, playQueue, showToast } = useMusic();
  const [selectedGenreId, setSelectedGenreId] = useState(GENRE_CATEGORIES[0].id);
  const [chartTracks, setChartTracks] = useState<Track[]>([]);
  const [genreAlbums, setGenreAlbums] = useState<Album[]>([]);
  const [spotArts, setSpotArts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const activeGenre = GENRE_CATEGORIES.find((g) => g.id === selectedGenreId) || GENRE_CATEGORIES[0];

  useEffect(() => {
    let mounted = true;
    Promise.all(
      SPOTLIGHTS.map(async (s) => {
        try {
          const res = await searchITunesSongs(s.query, 1);
          return [s.id, res[0]?.artworkUrl || ''] as const;
        } catch {
          return [s.id, ''] as const;
        }
      })
    ).then((entries) => {
      if (!mounted) return;
      const map: Record<string, string> = {};
      for (const [id, art] of entries) {
        if (art) map[id] = art;
      }
      setSpotArts(map);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      searchITunesMultiSongs(activeGenre.queries, 5),
      searchITunesMultiAlbums(activeGenre.queries, 4),
    ])
      .then(([songs, albums]) => {
        if (!mounted) return;
        setChartTracks(songs);
        setGenreAlbums(albums);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeGenre]);

  const handleSpotlightPlay = async (query: string, title: string) => {
    try {
      const tracks = await searchITunesSongs(query, 12);
      if (tracks.length > 0) {
        playQueue(tracks, 0);
        showToast(`Lecture : ${title}`);
      }
    } catch {
      showToast('Erreur de lecture');
    }
  };

  return (
    <div className="px-6 md:px-10 pb-24 pt-4 max-w-[1440px] mx-auto space-y-9">
      <header className="border-b border-[var(--am-border)] pb-3">
        <h1 className="text-[32px] md:text-[36px] font-bold tracking-[-0.03em]">Nouveau</h1>
      </header>

      {/* Editorial 2-up Hero Banners */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {SPOTLIGHTS.map((spot) => (
          <div
            key={spot.id}
            onClick={() => handleSpotlightPlay(spot.query, spot.title)}
            className="group cursor-pointer select-none"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--am-text-tertiary)] mb-0.5">
              {spot.eyebrow}
            </p>
            <h2 className="text-[20px] font-semibold tracking-[-0.015em] leading-snug">
              {spot.title}
            </h2>
            <p className="text-[14px] text-[var(--am-text-secondary)] mb-3">{spot.subtitle}</p>
            <div
              className="relative h-[220px] sm:h-[250px] rounded-[12px] overflow-hidden flex items-end p-5"
              style={{
                background: spot.gradient,
                boxShadow: 'var(--am-shadow-card)',
              }}
            >
              {spotArts[spot.id] && (
                <img
                  src={spotArts[spot.id]}
                  alt={spot.title}
                  className="absolute right-6 top-1/2 -translate-y-1/2 w-40 h-40 sm:w-48 sm:h-48 rounded-xl object-cover shadow-2xl group-hover:scale-105 transition-transform duration-500"
                />
              )}
              <div className="relative z-10 max-w-[55%]">
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur-md text-white text-[13px] font-semibold group-hover:bg-white/30 transition-colors">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Écouter maintenant
                </span>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Genre Pills */}
      <section>
        <div className="flex flex-wrap items-center gap-2 pb-1">
          {GENRE_CATEGORIES.map((genre) => {
            const active = genre.id === activeGenre.id;
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => setSelectedGenreId(genre.id)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--am-accent)] text-white shadow-xs'
                    : 'bg-[var(--am-bg-subtle)] text-[var(--am-text-secondary)] hover:text-[var(--am-text)] hover:bg-[var(--am-bg-hover)]'
                }`}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Top Classement (Apple Music 3-column compact numbered chart) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[20px] font-bold tracking-[-0.02em]">
            Top Morceaux — {activeGenre.name}
          </h2>
          {chartTracks.length > 0 && (
            <button
              type="button"
              onClick={() => playQueue(chartTracks, 0)}
              className="text-[13.5px] font-medium text-[var(--am-accent)] hover:underline cursor-pointer"
            >
              Lire le classement
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 animate-pulse">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg bg-[var(--am-bg-subtle)]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-5 gap-y-1">
            {chartTracks.slice(0, 12).map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  onClick={() => playTrack(track, chartTracks)}
                  className={`group flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors border-b border-[var(--am-border)]/60 ${
                    isCurrent ? 'bg-[var(--am-accent-soft)]' : 'hover:bg-[var(--am-bg-hover)]'
                  }`}
                >
                  <div className="relative w-12 h-12 rounded-[7px] overflow-hidden shrink-0 bg-[var(--am-bg-subtle)]">
                    <img src={track.artworkUrl} alt={track.title} loading="lazy" className="w-full h-full object-cover" />
                    <div
                      className={`absolute inset-0 flex items-center justify-center transition-opacity ${
                        isCurrent ? 'bg-black/45 opacity-100' : 'bg-black/35 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isCurrent ? (
                        <EqualizerBars playing={isPlaying} color="#ffffff" size="sm" />
                      ) : (
                        <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                      )}
                    </div>
                  </div>
                  <span className="w-5 text-center text-[14px] font-bold tabular-nums text-[var(--am-text-secondary)]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[13.5px] font-medium truncate ${
                        isCurrent ? 'text-[var(--am-accent)]' : 'text-[var(--am-text)]'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="text-[12px] text-[var(--am-text-secondary)] truncate">{track.artist}</p>
                  </div>
                  <TrackMenu track={track} compact />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Genre Albums */}
      <section>
        <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-4">
          Albums populaires — {activeGenre.name}
        </h2>
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-[10px] bg-[var(--am-bg-subtle)]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {genreAlbums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
