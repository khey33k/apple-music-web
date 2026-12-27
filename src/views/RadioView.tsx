import { useState } from 'react';
import { Play, Radio as RadioIcon } from 'lucide-react';
import { RADIO_STATIONS, searchITunesSongs } from '../services/itunesApi';
import { useMusic } from '../context/MusicContext';
import { EqualizerBars } from '../components/EqualizerBars';

export function RadioView() {
  const { playQueue, showToast, isPlaying } = useMusic();
  const [activeStationId, setActiveStationId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const launchStation = async (stationId: string, title: string, query: string) => {
    setLoadingId(stationId);
    try {
      const tracks = await searchITunesSongs(query, 24);
      if (tracks.length > 0) {
        setActiveStationId(stationId);
        playQueue(tracks, 0, true);
        showToast(`Station lancée : ${title}`);
      } else {
        showToast('Impossible de démarrer cette station');
      }
    } catch {
      showToast('Erreur de connexion au flux radio');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="px-6 md:px-10 pb-24 pt-4 max-w-[1440px] mx-auto space-y-8">
      <header className="border-b border-[var(--am-border)] pb-3">
        <h1 className="text-[32px] md:text-[36px] font-bold tracking-[-0.03em]">Radio</h1>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {RADIO_STATIONS.map((station) => {
          const isActive = activeStationId === station.id;
          const isLoading = loadingId === station.id;
          return (
            <div
              key={station.id}
              onClick={() => launchStation(station.id, station.title, station.query)}
              className="group relative rounded-[16px] overflow-hidden p-6 text-white cursor-pointer flex flex-col justify-between min-h-[230px] transition-transform duration-300 hover:scale-[1.015]"
              style={{
                background: station.gradient,
                boxShadow: 'var(--am-shadow-card)',
              }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10.5px] font-bold tracking-[0.07em] uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    {station.badge}
                  </span>
                  <p className="mt-2 text-[11px] font-semibold tracking-[0.06em] uppercase text-white/75">
                    {station.subtitle}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center">
                  {isActive && isPlaying ? (
                    <EqualizerBars playing color="#ffffff" size="md" />
                  ) : (
                    <RadioIcon className="w-5 h-5 text-white" />
                  )}
                </div>
              </div>

              <div className="mt-8 space-y-2">
                <h2 className="text-[26px] font-bold tracking-[-0.025em] leading-none">
                  {station.title}
                </h2>
                <p className="text-[13px] text-white/80 leading-snug max-w-[92%]">
                  {station.description}
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/22 backdrop-blur-md text-[12.5px] font-semibold group-hover:bg-white/32 transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {isLoading ? 'Syntonisation…' : isActive ? 'En cours' : 'Écouter en direct'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
