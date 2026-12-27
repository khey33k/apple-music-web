import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Heart,
  ListMusic,
  Loader2,
  MessageSquareQuote,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { formatRemaining, formatTime } from '../utils/format';
import { upgradeArtwork } from '../services/itunesApi';

interface LyricLine {
  time: number | null; // seconds if synced
  text: string;
}

function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  for (const raw of lrc.split('\n')) {
    const match = raw.match(/^\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]\s*(.*)$/);
    if (match) {
      const mins = parseInt(match[1], 10);
      const secs = parseFloat(match[2]);
      const text = match[3].trim();
      if (text) lines.push({ time: mins * 60 + secs, text });
    }
  }
  return lines;
}

export function NowPlayingOverlay() {
  const {
    nowPlayingOpen,
    setNowPlayingOpen,
    lyricsOpen,
    setLyricsOpen,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    queue,
    queueIndex,
    togglePlay,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    favoriteIds,
    toggleFavorite,
    playQueue,
  } = useMusic();

  const [rightPanel, setRightPanel] = useState<'lyrics' | 'queue'>(lyricsOpen ? 'lyrics' : 'queue');
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const activeLineRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (lyricsOpen) setRightPanel('lyrics');
  }, [lyricsOpen]);

  // Fetch synced or plain lyrics from open lrclib.net when track changes
  useEffect(() => {
    if (!nowPlayingOpen || !currentTrack) return;
    let cancelled = false;
    setLyrics([]);
    setLyricsLoading(true);

    const url = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(
      currentTrack.artist
    )}&track_name=${encodeURIComponent(currentTrack.title)}`;

    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { syncedLyrics?: string; plainLyrics?: string } | null) => {
        if (cancelled) return;
        if (data?.syncedLyrics) {
          setLyrics(parseLrc(data.syncedLyrics));
        } else if (data?.plainLyrics) {
          setLyrics(
            data.plainLyrics
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean)
              .map((text) => ({ time: null, text }))
          );
        } else {
          setLyrics([]);
        }
        setLyricsLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setLyrics([]);
          setLyricsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [nowPlayingOpen, currentTrack?.id]);

  const activeLyricIndex = useMemo(() => {
    let activeIdx = -1;
    for (let i = 0; i < lyrics.length; i++) {
      const t = lyrics[i].time;
      if (t !== null && t <= currentTime + 0.25) {
        activeIdx = i;
      }
    }
    return activeIdx;
  }, [lyrics, currentTime]);

  useEffect(() => {
    if (activeLyricIndex >= 0 && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex]);

  if (!nowPlayingOpen || !currentTrack) return null;

  const hdArtwork = upgradeArtwork(currentTrack.artworkUrl, 1000);
  const isFav = favoriteIds.has(currentTrack.id);
  const effectiveVolume = isMuted ? 0 : volume;
  const upcoming = queueIndex >= 0 ? queue.slice(queueIndex + 1) : [];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#121214] text-white flex flex-col">
      {/* Dynamic Apple Music Blurred Artwork Ambient Mesh Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img
          src={hdArtwork}
          alt=""
          className="am-ambient-bg absolute inset-0 w-full h-full object-cover blur-[90px] saturate-[180%] brightness-[0.55] scale-125"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 25% 25%, rgba(0,0,0,0.12), rgba(0,0,0,0.68) 85%)',
          }}
        />
      </div>

      {/* Top Dismissal & Switcher Bar */}
      <div className="relative z-10 px-6 py-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setNowPlayingOpen(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md text-[13px] font-medium transition-colors cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
          Réduire
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setRightPanel('lyrics');
              setLyricsOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
              rightPanel === 'lyrics'
                ? 'bg-white text-black shadow-sm'
                : 'bg-white/12 text-white/85 hover:bg-white/20'
            }`}
          >
            <MessageSquareQuote className="w-4 h-4" />
            Paroles
          </button>
          <button
            type="button"
            onClick={() => {
              setRightPanel('queue');
              setLyricsOpen(false);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
              rightPanel === 'queue'
                ? 'bg-white text-black shadow-sm'
                : 'bg-white/12 text-white/85 hover:bg-white/20'
            }`}
          >
            <ListMusic className="w-4 h-4" />
            À suivre
          </button>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="relative z-10 flex-1 overflow-y-auto lg:overflow-hidden px-6 md:px-14 pb-8 pt-2 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center max-w-[1380px] w-full mx-auto">
        {/* Left: Floating Album Artwork & Tactile Controls */}
        <div className="lg:col-span-5 flex flex-col items-center max-w-[420px] w-full mx-auto">
          <div
            className={`w-full max-w-[360px] aspect-square rounded-[18px] overflow-hidden transition-all duration-500 ease-out ${
              isPlaying ? 'scale-100 shadow-[0_28px_70px_rgba(0,0,0,0.55)]' : 'scale-[0.88] shadow-[0_14px_34px_rgba(0,0,0,0.4)]'
            }`}
          >
            <img src={hdArtwork} alt={currentTrack.title} className="w-full h-full object-cover" />
          </div>

          {/* Track Meta */}
          <div className="w-full mt-7 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[22px] font-bold tracking-[-0.02em] truncate leading-tight">
                {currentTrack.title}
              </h2>
              <p className="text-[16px] text-white/70 truncate mt-0.5">{currentTrack.artist}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleFavorite(currentTrack)}
              className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              aria-label="Favori"
            >
              <Heart
                className={`w-5 h-5 ${isFav ? 'text-[#FA2D48] fill-[#FA2D48]' : 'text-white/85'}`}
              />
            </button>
          </div>

          {/* Scrubber */}
          <div className="w-full mt-5 space-y-1.5">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => seekTo(parseFloat(e.target.value))}
              className="am-slider w-full"
              style={{
                background: `linear-gradient(to right, rgba(255,255,255,0.92) ${
                  duration > 0 ? (currentTime / duration) * 100 : 0
                }%, rgba(255,255,255,0.22) ${duration > 0 ? (currentTime / duration) * 100 : 0}%)`,
                height: '5px',
                borderRadius: '999px',
              }}
            />
            <div className="flex items-center justify-between text-[11.5px] tabular-nums text-white/60">
              <span>{formatTime(currentTime)}</span>
              {currentTrack.audioQuality && (
                <span className="px-2 py-0.5 rounded bg-white/12 text-[10px] font-bold uppercase tracking-wider text-white/80">
                  {currentTrack.source === 'telegram' ? 'Telegram' : currentTrack.audioQuality}
                </span>
              )}
              <span>{formatRemaining(currentTime, duration)}</span>
            </div>
          </div>

          {/* Large Playback Controls */}
          <div className="w-full mt-5 flex items-center justify-between max-w-[310px]">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Lecture aléatoire"
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                shuffle ? 'text-[#FA2D48] bg-white/15' : 'text-white/65 hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={prevTrack}
              aria-label="Morceau précédent"
              className="p-2 text-white hover:scale-105 transition-transform cursor-pointer"
            >
              <SkipBack className="w-8 h-8 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Mettre en pause' : 'Lire'}
              className="w-16 h-16 rounded-full bg-white/18 hover:bg-white/26 backdrop-blur-md flex items-center justify-center text-white hover:scale-105 transition-all cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-8 h-8 fill-current" />
              ) : (
                <Play className="w-8 h-8 fill-current ml-1" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Morceau suivant"
              className="p-2 text-white hover:scale-105 transition-transform cursor-pointer"
            >
              <SkipForward className="w-8 h-8 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label="Mode répétition"
              className={`p-2 rounded-full transition-colors cursor-pointer ${
                repeat !== 'off' ? 'text-[#FA2D48] bg-white/15' : 'text-white/65 hover:text-white'
              }`}
            >
              {repeat === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </button>
          </div>

          {/* Volume */}
          <div className="w-full mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={effectiveVolume === 0 ? 'Réactiver le son' : 'Couper le son'}
              className="text-white/70 hover:text-white cursor-pointer"
            >
              {effectiveVolume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={effectiveVolume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="am-slider flex-1 min-w-0"
              style={{
                background: `linear-gradient(to right, rgba(255,255,255,0.88) ${
                  effectiveVolume * 100
                }%, rgba(255,255,255,0.22) ${effectiveVolume * 100}%)`,
                height: '4px',
                borderRadius: '999px',
              }}
            />
          </div>
        </div>

        {/* Right: Synchronized Apple Music Lyrics OR Up Next */}
        <div className="lg:col-span-7 min-h-[320px] lg:h-[75vh] lg:overflow-y-auto no-scrollbar px-2 md:px-6 pb-8">
          {rightPanel === 'lyrics' ? (
            lyricsLoading ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-white/65">
                <Loader2 className="w-7 h-7 animate-spin" />
                <p className="text-[15px]">Recherche des paroles synchronisées…</p>
              </div>
            ) : lyrics.length > 0 ? (
              <div className="py-12 space-y-5">
                {lyrics.map((line, i) => {
                  const isSynced = line.time !== null;
                  const isActive = isSynced && i === activeLyricIndex;
                  return (
                    <button
                      key={i}
                      ref={isActive ? activeLineRef : undefined}
                      type="button"
                      disabled={!isSynced}
                      onClick={() => {
                        if (line.time !== null) seekTo(line.time);
                      }}
                      className={`block text-left text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.28] transition-all duration-300 ${
                        isSynced ? 'cursor-pointer hover:text-white' : 'cursor-default'
                      } ${
                        isActive
                          ? 'text-white scale-[1.02] origin-left'
                          : isSynced
                          ? 'text-white/38 hover:text-white/75'
                          : 'text-white/80'
                      }`}
                    >
                      {line.text}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-2">
                <MessageSquareQuote className="w-10 h-10 text-white/35 mb-2" />
                <p className="text-[19px] font-bold text-white/85">Paroles indisponibles</p>
                <p className="text-[14px] text-white/55">
                  Les paroles synchronisées n’ont pas été trouvées pour ce morceau. Profitez du
                  mode immersif ou consultez votre file d’attente.
                </p>
              </div>
            )
          ) : (
            <div className="py-4 space-y-3">
              <h3 className="text-[18px] font-bold text-white/90">À suivre ({upcoming.length})</h3>
              {upcoming.length === 0 ? (
                <p className="text-white/55 text-[14px] py-8">
                  Aucun autre morceau dans la file d’attente.
                </p>
              ) : (
                <div className="space-y-1">
                  {upcoming.map((track, idx) => (
                    <div
                      key={`${track.id}-${idx}`}
                      onClick={() => playQueue(queue, queueIndex + 1 + idx)}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/12 cursor-pointer transition-colors"
                    >
                      <img
                        src={track.artworkUrl}
                        alt={track.title}
                        className="w-12 h-12 rounded-[8px] object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold truncate">{track.title}</p>
                        <p className="text-[13px] text-white/65 truncate">{track.artist}</p>
                      </div>
                      <span className="text-[12.5px] tabular-nums text-white/55">
                        {track.duration > 0 ? formatTime(track.duration) : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
