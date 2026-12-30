const SOUND_KEY = 'noir_sound_on_v1';

export interface HttycSoundSpec {
  url: string;
  volume?: number;
  playbackRate?: number;
  /** Optional clip length in milliseconds so longer tracks (like 5s meow.mp3) play as crisp bursts */
  maxDurationMs?: number;
}

export interface SoundAndTactileOptions {
  /** Base URL directory for audio assets (e.g. '/sounds/httyc/' or '/dist/sounds/'). */
  soundBaseUrl?: string;
  /** Default meow audio URL override (defaults to `${soundBaseUrl}meow.mp3`). */
  defaultMeowUrl?: string;
  /** Optional per-behavior or per-cue custom audio map (`{ hiss: '/sounds/hiss.mp3', ... }`). */
  soundMap?: Record<string, string | HttycSoundSpec>;
}

/**
 * Tactile Micro-Responses & Extensible Real Cat Audio Engine (MUTED BY DEFAULT).
 * Uses real `meow.mp3` (originally from jchen790/HowToTrainYourCat) as the default cat voice,
 * supports registering dedicated per-behavior audio files (`registerSound(behavior, url)`),
 * and degrades cleanly to gentle Web Audio synthesis if audio playback is blocked/unavailable.
 */
export class SoundAndTactile {
  private enabled = false;
  private ctx: AudioContext | null = null;
  private petStreak = 0;
  private lastPetTs = 0;
  private lastSoundTs = 0;
  private soundBaseUrl: string;
  private defaultMeowUrl: string;
  private registry = new Map<string, HttycSoundSpec>();
  private activeAudio: HTMLAudioElement | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: SoundAndTactileOptions = {}) {
    this.soundBaseUrl = (opts.soundBaseUrl || '/sounds/httyc/').replace(/\/?$/, '/');
    this.defaultMeowUrl = opts.defaultMeowUrl || `${this.soundBaseUrl}meow.mp3`;

    // Default extensible cue map backed by meow.mp3 (easily overridden per behavior!)
    this.registerSound('meow', { url: this.defaultMeowUrl, volume: 0.42, playbackRate: 1.0, maxDurationMs: 1900 });
    this.registerSound('chirp', { url: this.defaultMeowUrl, volume: 0.34, playbackRate: 1.18, maxDurationMs: 950 });
    this.registerSound('purr', { url: this.defaultMeowUrl, volume: 0.28, playbackRate: 0.88, maxDurationMs: 1350 });

    if (opts.soundMap) {
      for (const [k, v] of Object.entries(opts.soundMap)) {
        this.registerSound(k, v);
      }
    }

    try {
      this.enabled = typeof localStorage !== 'undefined' && localStorage.getItem(SOUND_KEY) === '1';
    } catch {
      this.enabled = false;
    }
  }

  /** Register or override a sound clip for any behavior ID (e.g., 'hiss', 'yawn', 'ekekek', 'eat') or cue ('meow', 'chirp', 'purr'). */
  registerSound(cueOrBehavior: string, spec: string | HttycSoundSpec): void {
    if (!cueOrBehavior) return;
    if (typeof spec === 'string') {
      this.registry.set(cueOrBehavior, { url: spec, volume: 0.42, playbackRate: 1.0, maxDurationMs: 2400 });
    } else {
      this.registry.set(cueOrBehavior, { ...spec });
    }
  }

  listRegisteredSounds(): string[] {
    return Array.from(this.registry.keys());
  }

  getDefaultMeowUrl(): string {
    return this.defaultMeowUrl;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(on: boolean): boolean {
    this.enabled = Boolean(on);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SOUND_KEY, this.enabled ? '1' : '0');
      }
    } catch {}
    if (this.enabled) {
      this.playMeow(true);
    } else {
      this.stopActiveAudio();
    }
    return this.enabled;
  }

  private stopActiveAudio(): void {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {}
      this.activeAudio = null;
    }
  }

  /** Play an explicit HttycSoundSpec directly (used by OOP CatAction tuned audio settings). */
  playSpec(spec: HttycSoundSpec, force = false, fallbackCue = 'meow'): boolean {
    if (!this.enabled || typeof window === 'undefined') return false;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && nowMs - this.lastSoundTs < 550) return false;
    this.lastSoundTs = nowMs;

    const url = spec.url || this.defaultMeowUrl;
    if (typeof Audio === 'undefined') {
      this.playSynthFallback(fallbackCue);
      return false;
    }

    try {
      this.stopActiveAudio();
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, spec.volume ?? 0.42));
      audio.playbackRate = Math.max(0.5, Math.min(2.0, spec.playbackRate ?? 1.0));
      this.activeAudio = audio;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (this.activeAudio === audio) this.activeAudio = null;
          this.playSynthFallback(fallbackCue);
        });
      }
      if (spec.maxDurationMs && spec.maxDurationMs > 0) {
        this.stopTimer = setTimeout(() => {
          if (this.activeAudio === audio) this.stopActiveAudio();
        }, spec.maxDurationMs);
      }
      return true;
    } catch {
      this.playSynthFallback(fallbackCue);
      return false;
    }
  }

  /** Play the audio registered for a specific behavior or cue, falling back to default meow.mp3. */
  playBehaviorSound(behaviorOrCue: string, force = false): boolean {
    const spec =
      this.registry.get(behaviorOrCue) ||
      this.registry.get('meow') || {
        url: this.defaultMeowUrl,
        volume: 0.4,
        playbackRate: 1.0,
        maxDurationMs: 1800,
      };
    return this.playSpec(spec, force, behaviorOrCue);
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Record a pet interaction, returning current streak & triggering gentle haptics + cat voice */
  onPet(): { streak: number; emote: string } {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastPetTs < 12000) this.petStreak = Math.min(10, this.petStreak + 1);
    else this.petStreak = 1;
    this.lastPetTs = now;

    this.vibrate(this.petStreak >= 3 ? [12, 45, 16] : 12);
    this.playPurr();

    if (this.petStreak >= 4) return { streak: this.petStreak, emote: '♥ purrrrrr~ ♥' };
    if (this.petStreak >= 2) return { streak: this.petStreak, emote: '◡ ◡ *happy purr~*' };
    return { streak: this.petStreak, emote: '◡ ◡ *slow blink~ ♥*' };
  }

  vibrate(pattern: number | number[]): void {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {}
  }

  playChirp(): void {
    this.playBehaviorSound('chirp');
  }

  playPurr(): void {
    this.playBehaviorSound('purr');
  }

  playMeow(force = false): void {
    this.playBehaviorSound('meow', force);
  }

  /** Lightweight Web Audio fallback if the MP3 asset cannot be fetched or played */
  private playSynthFallback(cue: string): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startHz = cue === 'purr' ? 220 : cue === 'chirp' ? 540 : 520;
    const peakHz = cue === 'purr' ? 280 : cue === 'chirp' ? 820 : 720;
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(peakHz, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.3);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.032, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.34);
  }
}
