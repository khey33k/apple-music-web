import { useEffect, useMemo, useState } from 'react';
import { Play, Sparkles, HardDrive, Send, Server, ChevronRight, Trophy } from 'lucide-react';
import type { Album, Track } from '../types/music';
import { useMusic } from '../context/MusicContext';
import { searchITunesMultiAlbums, searchITunesMultiSongs, searchITunesSongs } from '../services/itunesApi';
import { AlbumCard } from '../components/AlbumCard';
import { TrackRow } from '../components/TrackRow';

interface EditorialMix {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  query: string;
  gradient: string;
}

const EDITORIAL_MIXES: EditorialMix[] = [
  {
    id: 'mix-discovery',
    eyebrow: 'FAIT POUR VOUS',
    title: 'Mix Découverte',
    subtitle: 'Daft Punk, Tame Impala, Parcels et plus',
    query: 'Daft Punk',
    gradient: 'linear-gradient(155deg, #FA233B 0%, #C71546 55%, #1E1B4B 100%)',
  },
  {
    id: 'mix-new',
    eyebrow: 'MIS À JOUR VENDREDI',
    title: 'Mix Nouveautés',
    subtitle: 'The Weeknd, Billie Eilish, Dua Lipa, SZA',
    query: 'The Weeknd',
    gradient: 'linear-gradient(155deg, #5E5CE6 0%, #BF5AF2 55%, #1C1C1E 100%)',
  },
  {
    id: 'mix-fr',
    eyebrow: 'ESSENTIELS FR',
    title: 'Scène Francophone',
    subtitle: 'Stromae, Angèle, Damso, Orelsan',
    query: 'Stromae',
    gradient: 'linear-gradient(155deg, #FF9F0A 0%, #FA233B 58%, #3B0764 100%)',
  },
  {
    id: 'mix-chill',
    eyebrow: 'AMBIANCE & FOCUS',
    title: 'Mix Détente',
    subtitle: 'Frank Ocean, Bonobo, Kaytranada',
    query: 'Frank Ocean',
    gradient: 'linear-gradient(155deg, #0A84FF 0%, #00C7BE 55%, #0F172A 100%)',
  },
];

export function HomeView() {
  const {
    playQueue,
    recentlyPlayed,
    localTracks,
    telegramTracks,
    allLibraryTracks,
    favoriteIds,
    listeningStats,
    mediaServerConfig,
    serverAlbums,
    serverSongs,
    navigate,
    showToast,
  } = useMusic();

  // Build real personalized mixes from the user's own library (465+ Telegram/Local/Server tracks!)
  const personalLibrary = useMemo(
    () => [...telegramTracks, ...localTracks, ...serverSongs],
    [telegramTracks, localTracks, serverSongs]
  );

  const personalMixCards = useMemo(() => {
    if (personalLibrary.length < 4) return null;

    const favTracks = allLibraryTracks.filter((t) => favoriteIds.has(t.id));
    const mostPlayed = [...personalLibrary]
      .filter((t) => (listeningStats.trackPlays[t.id] || 0) > 0)
      .sort(
        (a, b) => (listeningStats.trackPlays[b.id] || 0) - (listeningStats.trackPlays[a.id] || 0)
      );
    const unplayed = personalLibrary.filter((t) => !(listeningStats.trackPlays[t.id] || 0));

    const artistSample = (list: Track[]) => {
      const names = Array.from(new Set(list.map((t) => t.artist))).slice(0, 4);
      return names.join(', ');
    };

    const mixStation = personalLibrary;
    const mixFavs = favTracks.length >= 2 ? favTracks : mostPlayed.length >= 2 ? mostPlayed : personalLibrary.slice(0, 30);
    const mixTop = mostPlayed.length >= 2 ? mostPlayed : personalLibrary.slice(0, 40);
    const mixRediscover = unplayed.length >= 4 ? unplayed : personalLibrary;

    return [
      {
        id: 'pm-station',
        eyebrow: `VOTRE BIBLIOTHÈQUE • ${personalLibrary.length} TITRES`,
        title: 'Ma Station',
        subtitle: artistSample(mixStation),
        artwork: mixStation[0]?.artworkUrl,
        gradient: 'linear-gradient(155deg, #FA233B 0%, #C71546 55%, #1E1B4B 100%)',
        tracks: mixStation,
        shuffled: true,
      },
      {
        id: 'pm-favs',
        eyebrow: favTracks.length > 0 ? `${favTracks.length} FAVORIS` : 'SÉLECTION PERSO',
        title: 'Mix Favoris',
        subtitle: artistSample(mixFavs),
        artwork: mixFavs[0]?.artworkUrl,
        gradient: 'linear-gradient(155deg, #5E5CE6 0%, #BF5AF2 55%, #1C1C1E 100%)',
        tracks: mixFavs,
        shuffled: true,
      },
      {
        id: 'pm-replay',
        eyebrow: 'REPLAY • LES PLUS ÉCOUTÉS',
        title: 'Mix Replay',
        subtitle: artistSample(mixTop),
        artwork: mixTop[0]?.artworkUrl,
        gradient: 'linear-gradient(155deg, #FF9F0A 0%, #FA233B 58%, #3B0764 100%)',
        tracks: mixTop,
        shuffled: false,
      },
      {
        id: 'pm-rediscover',
        eyebrow: 'REDÉCOUVERTE',
        title: 'Pépites cachées',
        subtitle: artistSample(mixRediscover),
        artwork: mixRediscover[Math.min(2, mixRediscover.length - 1)]?.artworkUrl,
        gradient: 'linear-gradient(155deg, #0A84FF 0%, #00C7BE 55%, #0F172A 100%)',
        tracks: mixRediscover,
        shuffled: true,
      },
    ];
  }, [personalLibrary, allLibraryTracks, favoriteIds, listeningStats.trackPlays]);

  const [featuredTracks, setFeaturedTracks] = useState<Track[]>([]);
  const [recommendedAlbums, setRecommendedAlbums] = useState<Album[]>([]);
  const [mixArtworks, setMixArtworks] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [launchingMixId, setLaunchingMixId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      searchITunesMultiSongs(['The Weeknd', 'Daft Punk', 'Stromae', 'Dua Lipa'], 4),
      searchITunesMultiAlbums(['Daft Punk', 'The Weeknd', 'Dua Lipa', 'Stromae', 'Billie Eilish'], 3),
    ])
      .then(([tracks, albums]) => {
        if (!active) return;
        setFeaturedTracks(tracks);
        setRecommendedAlbums(albums);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    // Fetch crisp cover artwork for editorial cards
    Promise.all(
      EDITORIAL_MIXES.map(async (mix) => {
        try {
          const songs = await searchITunesSongs(mix.query, 1);
          return [mix.id, songs[0]?.artworkUrl || ''] as const;
        } catch {
          return [mix.id, ''] as const;
        }
      })
    ).then((entries) => {
      if (!active) return;
      const map: Record<string, string> = {};
      for (const [id, art] of entries) {
        if (art) map[id] = art;
      }
      setMixArtworks(map);
    });

    return () => {
      active = false;
    };
  }, []);

  const handlePlayMix = async (mix: EditorialMix) => {
    setLaunchingMixId(mix.id);
    try {
      const songs = await searchITunesSongs(mix.query, 20);
      if (songs.length > 0) {
        playQueue(songs, 0);
        showToast(`Lecture : ${mix.title}`);
      } else {
        showToast('Impossible de charger ce mix');
      }
    } catch {
      showToast('Erreur de connexion au catalogue');
    } finally {
      setLaunchingMixId(null);
    }
  };

  const personalTracks = [...telegramTracks, ...localTracks].slice(0, 6);

  return (
    <div className="px-5 md:px-10 pb-24 pt-3 md:pt-4 max-w-[1440px] mx-auto space-y-8 md:space-y-10">
      {/* Page Title */}
      <header className="md:border-b md:border-[var(--am-border)] pb-1 md:pb-3 flex items-end justify-between">
        <h1 className="text-[34px] md:text-[36px] font-bold tracking-[-0.03em] text-[var(--am-text)] leading-none md:leading-normal">
          Accueil
        </h1>
        <span className="text-[12.5px] text-[var(--am-text-tertiary)] hidden sm:inline">
          Catalogue iTunes + Fichiers locaux &amp; Bot Telegram
        </span>
      </header>

      {/* Section 1: Apple Music Tall Editorial Cards (Real Personal Mixes when user has tracks!) */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[21px] md:text-[20px] font-bold tracking-[-0.02em]">
            Sélection pour vous
          </h2>
          <button
            type="button"
            onClick={() => navigate({ section: 'replay' })}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--am-accent)] hover:underline cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
            Replay
          </button>
        </div>

        <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-5 px-5 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 xl:grid-cols-4 sm:gap-5">
          {personalMixCards
            ? personalMixCards.map((mix) => (
                <div
                  key={mix.id}
                  onClick={() => {
                    playQueue(mix.tracks, 0, mix.shuffled);
                    showToast(`Lecture : ${mix.title}`);
                  }}
                  className="group relative rounded-[14px] overflow-hidden cursor-pointer shrink-0 w-[74vw] sm:w-auto snap-start aspect-[4/4.5] flex flex-col justify-between p-5 text-white transition-transform duration-300 hover:scale-[1.015] active:scale-[0.97]"
                  style={{
                    background: mix.gradient,
                    boxShadow: 'var(--am-shadow-card)',
                  }}
                >
                  {mix.artwork && (
                    <img
                      src={mix.artwork}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover opacity-55 mix-blend-luminosity group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.15) 45%, rgba(0,0,0,0.74) 100%)',
                    }}
                  />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="text-[10.5px] font-bold tracking-[0.08em] uppercase text-white/85">
                      {mix.eyebrow}
                    </span>
                    <Sparkles className="w-4 h-4 text-white/75" />
                  </div>

                  <div className="relative z-10 space-y-1.5">
                    <h3 className="text-[23px] font-bold tracking-[-0.025em] leading-tight">
                      {mix.title}
                    </h3>
                    <p className="text-[12.5px] text-white/80 line-clamp-2 leading-snug">
                      {mix.subtitle}
                    </p>
                    <div className="pt-2">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md text-[12px] font-semibold group-hover:bg-white/30 transition-colors">
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Écouter
                      </span>
                    </div>
                  </div>
                </div>
              ))
            : EDITORIAL_MIXES.map((mix) => {
                const art = mixArtworks[mix.id];
                const isBusy = launchingMixId === mix.id;
                return (
                  <div
                    key={mix.id}
                    onClick={() => handlePlayMix(mix)}
                    className="group relative rounded-[14px] overflow-hidden cursor-pointer shrink-0 w-[74vw] sm:w-auto snap-start aspect-[4/4.5] flex flex-col justify-between p-5 text-white transition-transform duration-300 hover:scale-[1.015] active:scale-[0.97]"
                    style={{
                      background: mix.gradient,
                      boxShadow: 'var(--am-shadow-card)',
                    }}
                  >
                    {art && (
                      <img
                        src={art}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover opacity-55 mix-blend-luminosity group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.15) 45%, rgba(0,0,0,0.72) 100%)',
                      }}
                    />

                    <div className="relative z-10 flex items-center justify-between">
                      <span className="text-[10.5px] font-bold tracking-[0.08em] uppercase text-white/85">
                        {mix.eyebrow}
                      </span>
                      <Sparkles className="w-4 h-4 text-white/75" />
                    </div>

                    <div className="relative z-10 space-y-1.5">
                      <h3 className="text-[23px] font-bold tracking-[-0.025em] leading-tight">
                        {mix.title}
                      </h3>
                      <p className="text-[12.5px] text-white/80 line-clamp-2 leading-snug">
                        {mix.subtitle}
                      </p>
                      <div className="pt-2">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md text-[12px] font-semibold group-hover:bg-white/30 transition-colors">
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {isBusy ? 'Chargement…' : 'Écouter'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
        </div>
      </section>

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[20px] font-bold tracking-[-0.02em]">Écoutés récemment</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
            {recentlyPlayed.slice(0, 6).map((track) => (
              <div
                key={track.id}
                onClick={() => playQueue(recentlyPlayed, recentlyPlayed.findIndex((t) => t.id === track.id))}
                className="group cursor-pointer select-none"
              >
                <div className="relative aspect-square rounded-[10px] overflow-hidden bg-[var(--am-bg-subtle)] shadow-sm">
                  <img
                    src={track.artworkUrl}
                    alt={track.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                  <span className="absolute bottom-2.5 left-2.5 w-9 h-9 rounded-full bg-white/85 dark:bg-black/65 backdrop-blur-md text-[var(--am-accent)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>
                <p className="mt-2 text-[13.5px] font-medium truncate">{track.title}</p>
                <p className="text-[12.5px] text-[var(--am-text-secondary)] truncate">{track.artist}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Personal Sources Banner (Media Server + Local + Telegram Bot) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          onClick={() => navigate({ section: 'server' })}
          className="rounded-[14px] p-5 border border-[var(--am-border)] bg-[var(--am-bg-subtle)] hover:border-violet-500/45 transition-all cursor-pointer flex items-center justify-between gap-4 group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0">
              <Server className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-semibold truncate">Serveur Navidrome / Jellyfin</h3>
              <p className="text-[12.5px] text-[var(--am-text-secondary)] line-clamp-2">
                {mediaServerConfig.connected
                  ? `Connecté (${serverAlbums.length} albums, ${serverSongs.length} titres complets Lossless).`
                  : 'Streamez toute votre bibliothèque MP3/FLAC en intégralité sans limite.'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--am-text-tertiary)] group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>

        <div
          onClick={() => navigate({ section: 'local' })}
          className="rounded-[14px] p-5 border border-[var(--am-border)] bg-[var(--am-bg-subtle)] hover:border-emerald-500/40 transition-all cursor-pointer flex items-center justify-between gap-4 group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-semibold truncate">Fichiers &amp; Dossier local</h3>
              <p className="text-[12.5px] text-[var(--am-text-secondary)] line-clamp-2">
                {localTracks.length > 0
                  ? `${localTracks.length} fichier${localTracks.length > 1 ? 's' : ''} stocké${localTracks.length > 1 ? 's' : ''} localement.`
                  : 'Importez un dossier entier ou glissez vos MP3, M4A, WAV et FLAC.'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--am-text-tertiary)] group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>

        <div
          onClick={() => navigate({ section: 'telegram' })}
          className="rounded-[14px] p-5 border border-[var(--am-border)] bg-[var(--am-bg-subtle)] hover:border-sky-500/40 transition-all cursor-pointer flex items-center justify-between gap-4 group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
              <Send className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-semibold truncate">Bot &amp; Canal Telegram</h3>
              <p className="text-[12.5px] text-[var(--am-text-secondary)] line-clamp-2">
                {telegramTracks.length > 0
                  ? `${telegramTracks.length} morceau${telegramTracks.length > 1 ? 'x' : ''} importé${telegramTracks.length > 1 ? 's' : ''} depuis Telegram.`
                  : 'Importez les audios de votre bot ou l’historique de votre canal.'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--am-text-tertiary)] group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>
      </section>

      {/* Connected Server Albums Shelf */}
      {mediaServerConfig.connected && serverAlbums.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[20px] font-bold tracking-[-0.02em]">
              Sur votre serveur ({mediaServerConfig.serverName || 'Navidrome'})
            </h2>
            <button
              type="button"
              onClick={() => navigate({ section: 'server' })}
              className="text-[13.5px] font-medium text-[var(--am-accent)] hover:underline cursor-pointer"
            >
              Ouvrir le serveur
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {serverAlbums.slice(0, 5).map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}

      {/* Personal Tracks Preview if any */}
      {personalTracks.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[20px] font-bold tracking-[-0.02em]">
              Vos morceaux (Locaux &amp; Telegram)
            </h2>
            <button
              type="button"
              onClick={() => navigate({ section: 'songs' })}
              className="text-[13.5px] font-medium text-[var(--am-accent)] hover:underline cursor-pointer"
            >
              Tout afficher
            </button>
          </div>
          <div className="space-y-0.5">
            {personalTracks.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} contextQueue={personalTracks} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended Albums */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[20px] font-bold tracking-[-0.02em]">Albums incontournables</h2>
          <button
            type="button"
            onClick={() => navigate({ section: 'browse' })}
            className="text-[13.5px] font-medium text-[var(--am-accent)] hover:underline cursor-pointer"
          >
            Explorer
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2 animate-pulse">
                <div className="aspect-square rounded-[10px] bg-[var(--am-bg-subtle)]" />
                <div className="h-3.5 w-3/4 rounded bg-[var(--am-bg-subtle)]" />
                <div className="h-3 w-1/2 rounded bg-[var(--am-bg-subtle)]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {recommendedAlbums.slice(0, 10).map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        )}
      </section>

      {/* Top Picks Songs */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[20px] font-bold tracking-[-0.02em]">Titres tendance</h2>
          {featuredTracks.length > 0 && (
            <button
              type="button"
              onClick={() => playQueue(featuredTracks, 0)}
              className="text-[13.5px] font-medium text-[var(--am-accent)] hover:underline cursor-pointer"
            >
              Tout lire
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-2 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg bg-[var(--am-bg-subtle)]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-0.5">
            {featuredTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                contextQueue={featuredTracks}
                showAlbum={false}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
