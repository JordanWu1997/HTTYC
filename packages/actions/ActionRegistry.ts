import { CatAction, type CatActionConfig, type CatActionPatch } from './CatAction';
import { createDefaultActionConfigs } from './defaultActions';

export interface ActionRegistryOptions {
  /** localStorage key for user action overrides & custom stickers. Pass '' to disable persistence. */
  storageKey?: string;
  /** Base URL for animated sticker preview GIFs (e.g. '/images/httyc/stickers/' or '/dist/stickers/'). */
  stickerBaseUrl?: string;
  /** Default sound URL for built-in cues (e.g. '/sounds/httyc/meow.mp3'). */
  defaultSoundUrl?: string;
}

export interface ActionStickerPack {
  schema: 'httyc-sticker-pack-v1';
  packName: string;
  exportedAt: string;
  overrides: Record<string, CatActionPatch>;
  customActions: CatActionConfig[];
}

interface StoredActionState {
  overrides?: Record<string, CatActionPatch>;
  customActions?: CatActionConfig[];
}

/**
 * OOP Registry managing all 58 built-in CatActions plus user-cloned custom stickers.
 * Persists user tuning cleanly in localStorage and exports/imports portable LINE-style Sticker Packs!
 */
export class ActionRegistry {
  private readonly map = new Map<string, CatAction>();
  private readonly builtInIds = new Set<string>();
  private readonly listeners = new Set<() => void>();
  private readonly storageKey: string;
  private readonly stickerBaseUrl: string;
  private lastStorageError: string | null = null;
  readonly defaultSoundUrl: string;

  constructor(opts: ActionRegistryOptions = {}) {
    this.storageKey = opts.storageKey === undefined ? 'httyc_actions_v1' : opts.storageKey;
    this.stickerBaseUrl = opts.stickerBaseUrl === undefined ? '/images/httyc/stickers/' : opts.stickerBaseUrl;
    this.defaultSoundUrl = opts.defaultSoundUrl || '/sounds/httyc/meow.mp3';

    for (const cfg of createDefaultActionConfigs(this.stickerBaseUrl)) {
      const act = new CatAction(cfg);
      this.map.set(act.id, act);
      this.builtInIds.add(act.id);
    }

    this.loadFromStorage();
  }

  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(): void {
    this.saveToStorage();
    for (const cb of this.listeners) {
      try { cb(); } catch {}
    }
  }

  private loadFromStorage(): void {
    if (!this.storageKey || typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredActionState;
      this.applyStoredState(parsed, false);
    } catch {
      // Ignore corrupt storage gracefully — built-in 58 actions stay intact!
    }
  }

  isBuiltIn(id: string): boolean {
    return this.builtInIds.has(id);
  }

  getStorageError(): string | null {
    return this.lastStorageError;
  }

  private saveToStorage(): void {
    if (!this.storageKey || typeof localStorage === 'undefined') return;
    try {
      const pack = this.exportPack('Local');
      const state: StoredActionState = {
        overrides: pack.overrides,
        customActions: pack.customActions,
      };
      localStorage.setItem(this.storageKey, JSON.stringify(state));
      this.lastStorageError = null;
    } catch (err: any) {
      this.lastStorageError =
        'Browser storage quota reached — changes are active now, but use Export Pack or Audio URLs to persist more clips.';
    }
  }

  private applyStoredState(state: StoredActionState, clearExistingCustom: boolean): number {
    if (!state || typeof state !== 'object') return 0;
    let count = 0;

    if (clearExistingCustom) {
      for (const act of Array.from(this.map.values())) {
        if (act.custom) this.map.delete(act.id);
        else act.reset();
      }
    }

    if (state.overrides && typeof state.overrides === 'object' && !Array.isArray(state.overrides)) {
      for (const [id, patch] of Object.entries(state.overrides)) {
        const target = this.map.get(id);
        if (target && !target.custom && patch && typeof patch === 'object' && !Array.isArray(patch)) {
          target.update(patch);
          count++;
        }
      }
    }

    if (Array.isArray(state.customActions)) {
      for (const rawCfg of state.customActions.slice(0, 64)) {
        if (!rawCfg || typeof rawCfg !== 'object' || Array.isArray(rawCfg)) continue;
        if (typeof rawCfg.id !== 'string' || typeof rawCfg.basePose !== 'string') continue;
        const id = rawCfg.id.trim().slice(0, 64);
        const basePose = rawCfg.basePose.trim();
        if (!id || !basePose || this.builtInIds.has(id)) continue;
        const base = this.map.get(basePose);
        if (!base) continue; // Only allow known valid poses so anatomy never breaks!
        const preview = rawCfg.previewUrl || base.previewUrl;
        const act = new CatAction({ ...rawCfg, id, basePose: base.basePose, previewUrl: preview, custom: true });
        this.map.set(act.id, act);
        count++;
      }
    }

    return count;
  }

  list(category?: string): CatAction[] {
    const all = Array.from(this.map.values());
    if (!category || category === 'All') return all;
    if (category === 'Custom') return all.filter((a) => a.custom || a.isCustomized());
    return all.filter((a) => a.category === category);
  }

  categories(): string[] {
    const seen = new Set<string>();
    for (const a of this.map.values()) {
      if (!a.custom) seen.add(a.category);
    }
    return Array.from(seen);
  }

  get(id: string): CatAction | undefined {
    return this.map.get(id);
  }

  update(id: string, patch: CatActionPatch): CatAction | null {
    const act = this.map.get(id);
    if (!act) return null;
    act.update(patch);
    this.emit();
    return act;
  }

  reset(id?: string): void {
    if (id) {
      const act = this.map.get(id);
      if (act) {
        act.reset();
        this.emit();
      }
      return;
    }
    for (const act of Array.from(this.map.values())) {
      if (act.custom) this.map.delete(act.id);
      else act.reset();
    }
    this.emit();
  }

  clone(sourceId: string, overrides: CatActionPatch = {}): CatAction | null {
    const src = this.map.get(sourceId);
    if (!src) return null;
    const base = src.basePose;
    let suffix = 1;
    let newId = `custom_${base}_${Date.now().toString(36).slice(-4)}`;
    while (this.map.has(newId)) {
      newId = `custom_${base}_${Date.now().toString(36).slice(-4)}_${suffix++}`;
    }
    const baseCfg = src.toJSON();
    const cloned = new CatAction({
      ...baseCfg,
      id: newId,
      basePose: base,
      title: overrides.title || `${src.title} ★`,
      category: overrides.category || src.category,
      custom: true,
    });
    cloned.update(overrides);
    this.map.set(cloned.id, cloned);
    this.emit();
    return cloned;
  }

  removeCustom(id: string): boolean {
    const act = this.map.get(id);
    if (!act || !act.custom || this.builtInIds.has(id)) return false;
    this.map.delete(id);
    this.emit();
    return true;
  }

  /** Match user talkback input against custom stickers first, then customized built-ins, then defaults. */
  matchTalkback(text: string): CatAction | null {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const all = Array.from(this.map.values());
    const ordered = [
      ...all.filter((a) => a.custom),
      ...all.filter((a) => !a.custom && a.isCustomized()),
      ...all.filter((a) => !a.custom && !a.isCustomized()),
    ];
    for (const act of ordered) {
      if (act.matchesText(clean)) return act;
    }
    return null;
  }

  /** Weighted random pick among enabled candidate actions; returns null safely if none have positive weight. */
  pickWeightedAutoAction(candidateIds: string[]): string | null {
    const pool: Array<{ id: string; w: number }> = [];
    let total = 0;
    for (const id of candidateIds) {
      const act = this.map.get(id);
      if (!act || !act.enabled || act.autoWeight <= 0) continue;
      pool.push({ id: act.id, w: act.autoWeight });
      total += act.autoWeight;
    }
    if (!pool.length || total <= 0) return null;
    let r = Math.random() * total;
    for (const entry of pool) {
      r -= entry.w;
      if (r <= 0) return entry.id;
    }
    return pool[pool.length - 1].id;
  }

  exportPack(packName = 'Noir Sticker Pack'): ActionStickerPack {
    const overrides: Record<string, CatActionPatch> = {};
    const customActions: CatActionConfig[] = [];
    for (const act of this.map.values()) {
      if (act.custom) {
        customActions.push(act.toJSON());
      } else if (act.isCustomized()) {
        const j = act.toJSON();
        overrides[act.id] = {
          title: j.title,
          caption: j.caption,
          emotes: j.emotes,
          talkbackReply: j.talkbackReply,
          keywords: j.keywords,
          durationSec: j.durationSec,
          autoWeight: j.autoWeight,
          enabled: j.enabled,
          sound: j.sound,
        };
      }
    }
    return {
      schema: 'httyc-sticker-pack-v1',
      packName: String(packName || 'Noir Sticker Pack').trim().slice(0, 48),
      exportedAt: new Date().toISOString(),
      overrides,
      customActions,
    };
  }

  importPack(raw: string | ActionStickerPack): { ok: boolean; imported: number; error?: string } {
    try {
      if (typeof raw === 'string' && raw.length > 2 * 1024 * 1024) {
        return { ok: false, imported: 0, error: 'Sticker pack exceeds 2 MB limit.' };
      }
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { ok: false, imported: 0, error: 'Sticker pack must be a JSON object.' };
      }
      if (data.schema !== 'httyc-sticker-pack-v1') {
        return { ok: false, imported: 0, error: `Unsupported or missing sticker pack schema: ${String(data.schema || 'none')}` };
      }
      if (data.overrides !== undefined && (typeof data.overrides !== 'object' || data.overrides === null || Array.isArray(data.overrides))) {
        return { ok: false, imported: 0, error: 'Invalid overrides field (must be a plain object).' };
      }
      if (data.customActions !== undefined && !Array.isArray(data.customActions)) {
        return { ok: false, imported: 0, error: 'Invalid customActions field (must be an array).' };
      }
      if (!data.overrides && !Array.isArray(data.customActions)) {
        return { ok: false, imported: 0, error: 'Pack contains neither overrides nor customActions.' };
      }
      const imported = this.applyStoredState(data, false);
      this.emit();
      return { ok: true, imported };
    } catch (err: any) {
      return { ok: false, imported: 0, error: err?.message || 'Invalid JSON sticker pack.' };
    }
  }
}
