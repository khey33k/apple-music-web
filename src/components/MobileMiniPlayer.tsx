import { Pause, Play, SkipForward } from 'lucide-react';
import { useMusic } from '../context/MusicContext';

export function MobileMiniPlayer() {
  const { currentTrack, isPlaying, togglePlay, nextTrack, setNowPlayingOpen } = useMusic();

  if (!currentTrack) return null;

  return (
    <div className="md:hidden fixed bottom-3 left-3 right-3 z-40">
      <div
        onClick={() => setNowPlayingOpen(true)}
        className="am-glass-popover rounded-[14px] px-3 py-2 flex items-center gap-3 cursor-pointer"
      >
        <img
          src={currentTrack.artworkUrl}
          alt={currentTrack.title}
          className="w-11 h-11 rounded-[8px] object-cover shadow-sm shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold truncate text-[var(--am-text)]">
            {currentTrack.title}
          </p>
          <p className="text-[12px] text-[var(--am-text-secondary)] truncate">
            {currentTrack.artist}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={togglePlay}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--am-text)] hover:bg-[var(--am-bg-hover)]"
            aria-label={isPlaying ? 'Pause' : 'Lecture'}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={nextTrack}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--am-text)] hover:bg-[var(--am-bg-hover)]"
            aria-label="Suivant"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>
        </div>
      </div>
    </div>
  );
}
