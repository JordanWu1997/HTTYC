export interface ActionSoundConfig {
  cue?: 'meow' | 'chirp' | 'purr' | string;
  url?: string;
  volume: number;
  playbackRate: number;
  maxDurationMs: number;
  enabled: boolean;
}

export interface CatActionConfig {
  id: string;
  basePose: string;
  title: string;
  category: string;
  caption: string;
  emotes: string[];
  talkbackReply: string;
  keywords: string[];
  durationSec: number;
  autoWeight: number;
  enabled: boolean;
  sound: ActionSoundConfig;
  previewUrl?: string;
  custom?: boolean;
}

export interface CatActionPatch {
  title?: string;
  category?: string;
  caption?: string;
  emotes?: string[];
  talkbackReply?: string;
  keywords?: string[];
  durationSec?: number;
  autoWeight?: number;
  enabled?: boolean;
  sound?: Partial<ActionSoundConfig>;
  previewUrl?: string;
}

export const MAX_CUSTOM_AUDIO_DATA_URL_BYTES = 512 * 1024;

function clamp(v: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function cleanStringList(list: string[] | undefined): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const s = String(item ?? '').trim();
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function cloneConfig(c: CatActionConfig): CatActionConfig {
  return {
    ...c,
    emotes: c.emotes.slice(),
    keywords: c.keywords.slice(),
    sound: { ...c.sound },
  };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeSoundUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim();
  if (!s) return undefined;
  if (s.startsWith('data:') && s.length > MAX_CUSTOM_AUDIO_DATA_URL_BYTES) return undefined;
  return s;
}

/**
 * First-class OOP CatAction object representing a single LINE-sticker-style cat motion.
 * Holds immutable defaults alongside user-tunable sound, text, keywords, duration, and auto-roam weight.
 */
export class CatAction {
  readonly id: string;
  readonly basePose: string;
  readonly custom: boolean;
  private readonly defaults: CatActionConfig;

  title: string;
  category: string;
  caption: string;
  emotes: string[];
  talkbackReply: string;
  keywords: string[];
  durationSec: number;
  autoWeight: number;
  enabled: boolean;
  sound: ActionSoundConfig;
  previewUrl: string;

  constructor(config: CatActionConfig) {
    const normalized: CatActionConfig = {
      id: String(config.id || '').trim().slice(0, 64),
      basePose: String(config.basePose || config.id || '').trim().slice(0, 64),
      title: String(config.title || config.id || '').trim().slice(0, 36),
      category: String(config.category || 'Custom').trim().slice(0, 32),
      caption: String(config.caption || '').trim().slice(0, 140),
      emotes: cleanStringList(config.emotes).slice(0, 8),
      talkbackReply: String(config.talkbackReply || '').trim().slice(0, 180),
      keywords: cleanStringList(config.keywords).slice(0, 16),
      durationSec: clamp(Number(config.durationSec), 0.5, 30, 3.0),
      autoWeight: clamp(Number(config.autoWeight), 0, 5, 1.0),
      enabled: config.enabled !== false,
      sound: {
        cue: config.sound?.cue ? String(config.sound.cue).trim().slice(0, 32) : 'meow',
        url: sanitizeSoundUrl(config.sound?.url),
        volume: clamp(Number(config.sound?.volume ?? 0.4), 0, 1, 0.4),
        playbackRate: clamp(Number(config.sound?.playbackRate ?? 1.0), 0.5, 2.0, 1.0),
        maxDurationMs: Math.round(clamp(Number(config.sound?.maxDurationMs ?? 1500), 150, 6000, 1500)),
        enabled: config.sound?.enabled !== false,
      },
      previewUrl: config.previewUrl ? String(config.previewUrl).trim().slice(0, 512) : '',
      custom: Boolean(config.custom),
    };
    this.id = normalized.id;
    this.basePose = normalized.basePose;
    this.custom = Boolean(normalized.custom);
    this.defaults = cloneConfig(normalized);

    this.title = normalized.title;
    this.category = normalized.category;
    this.caption = normalized.caption;
    this.emotes = normalized.emotes.slice();
    this.talkbackReply = normalized.talkbackReply;
    this.keywords = normalized.keywords.slice();
    this.durationSec = normalized.durationSec;
    this.autoWeight = normalized.autoWeight;
    this.enabled = normalized.enabled;
    this.sound = { ...normalized.sound };
    this.previewUrl = normalized.previewUrl || '';
  }

  /** Pick an emote line safely — always falls back to title if emotes was emptied by user. */
  pickEmote(): string {
    if (!this.emotes.length) return this.title;
    return this.emotes[Math.floor(Math.random() * this.emotes.length)] || this.title;
  }

  /** Check whether a typed talkback phrase matches any non-empty keyword on this action. */
  matchesText(input: string): boolean {
    const clean = String(input || '').trim().toLowerCase();
    if (!clean || !this.keywords.length) return false;
    for (const kw of this.keywords) {
      const k = kw.trim().toLowerCase();
      if (!k) continue;
      // ASCII word-boundary match for short English words, substring match for CJK / multi-word
      if (/^[a-z0-9\s_-]+$/i.test(k)) {
        const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(k)}(?:$|[^a-z0-9])`, 'i');
        if (re.test(clean)) return true;
      } else if (clean.includes(k)) {
        return true;
      }
    }
    return false;
  }

  update(patch: CatActionPatch): void {
    if (!patch || typeof patch !== 'object') return;
    if (typeof patch.title === 'string') {
      const t = patch.title.trim().slice(0, 36);
      if (t) this.title = t;
    }
    if (typeof patch.category === 'string') {
      const c = patch.category.trim().slice(0, 32);
      if (c) this.category = c;
    }
    if (typeof patch.caption === 'string') {
      this.caption = patch.caption.trim().slice(0, 140);
    }
    if (Array.isArray(patch.emotes)) {
      this.emotes = cleanStringList(patch.emotes).slice(0, 8);
    }
    if (typeof patch.talkbackReply === 'string') {
      this.talkbackReply = patch.talkbackReply.trim().slice(0, 180);
    }
    if (Array.isArray(patch.keywords)) {
      this.keywords = cleanStringList(patch.keywords).slice(0, 16);
    }
    if (patch.durationSec !== undefined) {
      this.durationSec = clamp(Number(patch.durationSec), 0.5, 30, this.durationSec);
    }
    if (patch.autoWeight !== undefined) {
      this.autoWeight = clamp(Number(patch.autoWeight), 0, 5, this.autoWeight);
    }
    if (patch.enabled !== undefined) {
      this.enabled = Boolean(patch.enabled);
    }
    if (typeof patch.previewUrl === 'string') {
      this.previewUrl = patch.previewUrl.trim();
    }
    if (patch.sound && typeof patch.sound === 'object') {
      const s = patch.sound;
      if (typeof s.cue === 'string' && s.cue.trim()) this.sound.cue = s.cue.trim();
      if (s.url !== undefined) {
        const nextUrl = String(s.url ?? '').trim();
        if (!nextUrl) {
          delete this.sound.url;
        } else if (!nextUrl.startsWith('data:') || nextUrl.length <= MAX_CUSTOM_AUDIO_DATA_URL_BYTES) {
          this.sound.url = nextUrl;
        }
      }
      if (s.volume !== undefined) this.sound.volume = clamp(Number(s.volume), 0, 1, this.sound.volume);
      if (s.playbackRate !== undefined) {
        this.sound.playbackRate = clamp(Number(s.playbackRate), 0.5, 2.0, this.sound.playbackRate);
      }
      if (s.maxDurationMs !== undefined) {
        this.sound.maxDurationMs = Math.round(clamp(Number(s.maxDurationMs), 150, 6000, this.sound.maxDurationMs));
      }
      if (s.enabled !== undefined) this.sound.enabled = Boolean(s.enabled);
    }
  }

  reset(): void {
    const d = this.defaults;
    this.title = d.title;
    this.category = d.category;
    this.caption = d.caption;
    this.emotes = d.emotes.slice();
    this.talkbackReply = d.talkbackReply;
    this.keywords = d.keywords.slice();
    this.durationSec = d.durationSec;
    this.autoWeight = d.autoWeight;
    this.enabled = d.enabled;
    this.sound = { ...d.sound };
    this.previewUrl = d.previewUrl || '';
  }

  isCustomized(): boolean {
    if (this.custom) return true;
    const d = this.defaults;
    return (
      this.title !== d.title ||
      this.caption !== d.caption ||
      this.talkbackReply !== d.talkbackReply ||
      this.durationSec !== d.durationSec ||
      this.autoWeight !== d.autoWeight ||
      this.enabled !== d.enabled ||
      this.emotes.join('\n') !== d.emotes.join('\n') ||
      this.keywords.join(',') !== d.keywords.join(',') ||
      (this.sound.url || '') !== (d.sound.url || '') ||
      this.sound.volume !== d.sound.volume ||
      this.sound.playbackRate !== d.sound.playbackRate ||
      this.sound.maxDurationMs !== d.sound.maxDurationMs ||
      this.sound.enabled !== d.sound.enabled
    );
  }

  toJSON(): CatActionConfig {
    return {
      id: this.id,
      basePose: this.basePose,
      title: this.title,
      category: this.category,
      caption: this.caption,
      emotes: this.emotes.slice(),
      talkbackReply: this.talkbackReply,
      keywords: this.keywords.slice(),
      durationSec: this.durationSec,
      autoWeight: this.autoWeight,
      enabled: this.enabled,
      sound: { ...this.sound },
      previewUrl: this.previewUrl || undefined,
      custom: this.custom || undefined,
    };
  }
}
