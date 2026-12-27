import type { AudioSettings, EqPresetId } from '../types/music';

const AUDIO_SETTINGS_KEY = 'am_audio_settings_v1';

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;
export const EQ_LABELS = ['60 Hz', '230 Hz', '910 Hz', '3.6 kHz', '14 kHz'] as const;

export const EQ_PRESETS: Record<
  EqPresetId,
  { label: string; bands: [number, number, number, number, number] }
> = {
  off: { label: 'Désactivé', bands: [0, 0, 0, 0, 0] },
  bass: { label: 'Amplificateur de basses', bands: [6, 4, 0, 0, 1] },
  hiphop: { label: 'Hip-Hop / Rap', bands: [5, 3, -1, 2, 4] },
  electronic: { label: 'Électronique', bands: [5, 2, -1, 3, 5] },
  vocal: { label: 'Vocal', bands: [-2, 1, 4, 4, 1] },
  acoustic: { label: 'Acoustique', bands: [3, 1, 2, 3, 2] },
  latenight: { label: 'Nuit (Doux)', bands: [3, 2, 1, -1, -2] },
  custom: { label: 'Personnalisé', bands: [0, 0, 0, 0, 0] },
};

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioSettings>;
      return {
        crossfadeSeconds: typeof parsed.crossfadeSeconds === 'number' ? parsed.crossfadeSeconds : 0,
        autoMix: Boolean(parsed.autoMix),
        autoMixSeconds: typeof parsed.autoMixSeconds === 'number' ? parsed.autoMixSeconds : 8,
        autoMixSkipIntro: parsed.autoMixSkipIntro !== undefined ? Boolean(parsed.autoMixSkipIntro) : true,
        eqPreset: parsed.eqPreset || 'off',
        eqBands:
          Array.isArray(parsed.eqBands) && parsed.eqBands.length === 5
            ? (parsed.eqBands as [number, number, number, number, number])
            : [0, 0, 0, 0, 0],
      };
    }
  } catch {
    // ignore
  }
  return {
    crossfadeSeconds: 0,
    autoMix: false,
    autoMixSeconds: 8,
    autoMixSkipIntro: true,
    eqPreset: 'off',
    eqBands: [0, 0, 0, 0, 0],
  };
}

export function saveAudioSettings(settings: AudioSettings): void {
  localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * Lightweight 5-band Web Audio API Equalizer + Smooth Crossfade Gain Controller
 * Attached lazily on first user play gesture so iOS Safari AudioContext stays unlocked.
 */
export class WebAudioEqChain {
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private gainNode: GainNode | null = null;
  private attachedEl: HTMLAudioElement | null = null;

  attach(audioEl: HTMLAudioElement, bands: [number, number, number, number, number]) {
    if (this.attachedEl === audioEl && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.applyBands(bands);
      return;
    }

    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audioEl);
      const filters: BiquadFilterNode[] = EQ_FREQUENCIES.map((freq, idx) => {
        const f = ctx.createBiquadFilter();
        f.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
        f.frequency.value = freq;
        f.Q.value = 1.0;
        f.gain.value = bands[idx] || 0;
        return f;
      });
      const gain = ctx.createGain();
      gain.gain.value = 1;

      source.connect(filters[0]);
      for (let i = 0; i < filters.length - 1; i++) {
        filters[i].connect(filters[i + 1]);
      }
      filters[filters.length - 1].connect(gain);
      gain.connect(ctx.destination);

      this.ctx = ctx;
      this.source = source;
      this.filters = filters;
      this.gainNode = gain;
      this.attachedEl = audioEl;
    } catch {
      // Gracefully fall back to native <audio> playback if AudioContext fails
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  applyBands(bands: [number, number, number, number, number]) {
    if (!this.ctx || this.filters.length !== 5) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      this.filters[i].gain.setTargetAtTime(bands[i] || 0, now, 0.04);
    }
  }

  setFadeGain(value: number, rampSec = 0.08) {
    if (!this.ctx || !this.gainNode) return;
    const clamped = Math.max(0.001, Math.min(1, value));
    const now = this.ctx.currentTime;
    this.gainNode.gain.cancelScheduledValues(now);
    this.gainNode.gain.setTargetAtTime(clamped, now, Math.max(0.02, rampSec / 3));
  }

  dispose() {
    try {
      this.source?.disconnect();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.source = null;
    this.filters = [];
    this.gainNode = null;
    this.attachedEl = null;
  }
}
