import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
fs.mkdirSync(DIST, { recursive: true });

const require = createRequire(import.meta.url);
let esbuild;
try {
  esbuild = require('esbuild');
} catch {
  esbuild = require(path.resolve(ROOT, '../Web/node_modules/esbuild'));
}

await esbuild.build({
  entryPoints: [path.join(ROOT, 'apps/embed/index.ts')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  minify: true,
  outfile: path.join(DIST, 'httyc.es.js'),
  logLevel: 'info',
});

// Optional Three.js 3D Renderer bundle (lazy-loaded on demand so core 2.5D SDK stays zero-dependency!)
if (fs.existsSync(path.join(ROOT, 'node_modules/three'))) {
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'packages/renderer-3d/index.ts')],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    minify: true,
    outfile: path.join(DIST, 'httyc-3d.es.js'),
    logLevel: 'info',
  });
}

// Copy audio assets (real meow.mp3 from jchen790/HowToTrainYourCat + future per-behavior clips)
const soundsSrc = path.join(ROOT, 'assets/sounds');
const soundsDst = path.join(DIST, 'sounds');
if (fs.existsSync(soundsSrc)) {
  fs.mkdirSync(soundsDst, { recursive: true });
  for (const fn of fs.readdirSync(soundsSrc)) {
    fs.copyFileSync(path.join(soundsSrc, fn), path.join(soundsDst, fn));
  }
}

// Copy 58 animated 2.5D action sticker GIFs into dist/stickers/ for the LINE-Sticker Studio UI
const gifsSrc = path.join(ROOT, 'docs/gifs');
const stickersDst = path.join(DIST, 'stickers');
if (fs.existsSync(gifsSrc)) {
  fs.mkdirSync(stickersDst, { recursive: true });
  for (const fn of fs.readdirSync(gifsSrc)) {
    if (fn.endsWith('.gif') && !fn.startsWith('3d_')) {
      fs.copyFileSync(path.join(gifsSrc, fn), path.join(stickersDst, fn));
    }
  }
}

// Combine standalone 2D sprite/physics CSS + framework-free UI & objects layer CSS
const combinedCss =
  fs.readFileSync(path.join(ROOT, 'packages/renderer-2d/httyc.css'), 'utf8') +
  '\n' +
  fs.readFileSync(path.join(ROOT, 'packages/ui/httyc-ui.css'), 'utf8');
fs.writeFileSync(path.join(DIST, 'httyc.css'), combinedCss, 'utf8');

const dts = `// HTTYC (How To Train Your Cat) — Public TypeScript Declarations (apiVersion = 1)
export declare const apiVersion: 1;
export type HttycMood = 'idle' | 'thinking' | 'speaking' | 'working' | 'happy' | 'alert' | 'guiding';
export type HttycCareMode = 'instant' | 'objects';
export type HttycCoat = 'calico' | 'obsidian';
export interface HttycSoundSpec {
  url: string;
  volume?: number;
  playbackRate?: number;
  maxDurationMs?: number;
}
export interface HttycFeedbackEntry {
  id: number;
  from: 'cat' | 'user';
  text: string;
  behavior?: string;
  ts: number;
}
export interface ActionSoundConfig {
  cue?: string;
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
export type CatActionPatch = Partial<Omit<CatActionConfig, 'id' | 'basePose' | 'custom' | 'sound'>> & {
  sound?: Partial<ActionSoundConfig>;
};
export interface ActionStickerPack {
  schema: 'httyc-sticker-pack-v1';
  packName: string;
  exportedAt: string;
  overrides: Record<string, CatActionPatch>;
  customActions: CatActionConfig[];
}
export declare class CatAction {
  readonly id: string;
  readonly basePose: string;
  readonly custom: boolean;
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
  constructor(config: CatActionConfig);
  pickEmote(): string;
  matchesText(input: string): boolean;
  update(patch: CatActionPatch): void;
  reset(): void;
  isCustomized(): boolean;
  toJSON(): CatActionConfig;
}
export declare class ActionRegistry {
  readonly defaultSoundUrl: string;
  constructor(opts?: { storageKey?: string; stickerBaseUrl?: string; defaultSoundUrl?: string });
  onChange(cb: () => void): () => void;
  list(category?: string): CatAction[];
  categories(): string[];
  get(id: string): CatAction | undefined;
  isBuiltIn(id: string): boolean;
  getStorageError(): string | null;
  update(id: string, patch: CatActionPatch): CatAction | null;
  reset(id?: string): void;
  clone(sourceId: string, overrides?: CatActionPatch): CatAction | null;
  removeCustom(id: string): boolean;
  matchTalkback(text: string): CatAction | null;
  pickWeightedAutoAction(candidateIds: string[]): string | null;
  exportPack(packName?: string): ActionStickerPack;
  importPack(raw: string | ActionStickerPack): { ok: boolean; imported: number; error?: string };
}
export interface HttycWorldObject {
  readonly id: string;
  readonly domId: string;
  readonly label: string;
  readonly icon: string;
  readonly kind: 'toy' | 'prop' | 'pointer' | 'care';
  readonly desktopOnly?: boolean;
  readonly showInToybox?: boolean;
  mount(layer: HTMLElement): void;
  unmount(): void;
  isActive(): boolean;
  toggle(on?: boolean): boolean;
  step(dt: number, surfaces: any[]): void;
  getPosition(): { x: number; y: number } | null;
}
export declare class ObjectRegistry {
  mount(rootEl: HTMLElement): void;
  register<T extends HttycWorldObject>(obj: T): T;
  unregister(id: string): void;
  get<T extends HttycWorldObject = HttycWorldObject>(id: string): T | undefined;
  list(): HttycWorldObject[];
  toggle(id: string, on?: boolean): boolean;
  stepAll(dt: number, surfaces: any[]): void;
  onChange(cb: () => void): () => void;
  emit(): void;
  destroy(): void;
}
export declare class PaperBoxObject implements HttycWorldObject {
  readonly id: 'paper_box'; readonly domId: string; readonly label: string; readonly icon: string; readonly kind: 'toy';
  active: boolean; x: number; y: number; vy: number; readonly width: number; readonly height: number; onGround: boolean; occupied: boolean;
  mount(layer: HTMLElement): void; unmount(): void; isActive(): boolean; toggle(on?: boolean): boolean; step(dt: number, surfaces: any[]): void; getPosition(): { x: number; y: number } | null;
}
export declare class YarnBallObject implements HttycWorldObject {
  readonly id: 'yarn_ball'; readonly domId: string; readonly label: string; readonly icon: string; readonly kind: 'toy';
  active: boolean; x: number; y: number; vx: number; vy: number; readonly radius: number; rot: number; dragging: boolean;
  mount(layer: HTMLElement): void; unmount(): void; isActive(): boolean; toggle(on?: boolean): boolean; bat(dirX: number, strength?: number): void; step(dt: number, surfaces: any[]): void; getPosition(): { x: number; y: number } | null;
}
export interface ConfigPanelOptions {
  expanded?: boolean;
  showToybox?: boolean;
  showTricks?: boolean;
  showVisibleToggle?: boolean;
}
export interface HttycMountOptions {
  rootEl?: HTMLElement | null;
  stageArenaEl?: HTMLElement | null;
  dockedCatEl?: HTMLElement | null;
  careStationEl?: HTMLElement | null;
  sizeDownBtn?: HTMLButtonElement | null;
  sizeUpBtn?: HTMLButtonElement | null;
  sizeLabelEl?: HTMLElement | null;
  roamToggleBtn?: HTMLButtonElement | null;
  isPhone?: () => boolean;
  isWindowOpen?: () => boolean;
  isChatArenaActive?: () => boolean;
  getArenaHeight?: () => number;
  getCatName?: () => string;
  applyBigCatUI?: () => void;
  applyDesktopWindowLayout?: () => void;
  syncMobileViewport?: () => void;
  setSettingsOpen?: (open: boolean) => void;
  setOpen?: (open: boolean) => void;
  narrate?: (text: string, mood?: HttycMood) => void;
  onActivate?: () => void;
  storagePrefix?: string;
  soundBaseUrl?: string;
  stickerBaseUrl?: string;
  soundMap?: Record<string, string | HttycSoundSpec>;
  defaultCoat?: HttycCoat;
}
export interface HttycGoToOptions {
  mark?: boolean;
  say?: string;
  ttlMs?: number;
}
export interface HttycHandle {
  readonly apiVersion: 1;
  readonly bodyLang: any;
  readonly objects: ObjectRegistry;
  readonly actions: ActionRegistry;
  exportActionPack(packName?: string): ActionStickerPack;
  importActionPack(raw: string | ActionStickerPack): { ok: boolean; imported: number; error?: string };
  getName(): string;
  setName(name: string): void;
  getCoat(): HttycCoat;
  setCoat(coat: HttycCoat): void;
  isTestMode(): boolean;
  setTestMode(on: boolean): void;
  getTestBehavior(): string;
  talkToCat(text: string): string;
  getFeedbackLog(): HttycFeedbackEntry[];
  getLastFeedback(): string;
  registerSound(cueOrBehavior: string, spec: string | HttycSoundSpec): void;
  playSound(cueOrBehavior?: string, force?: boolean): boolean;
  getCareMode(): HttycCareMode;
  setCareMode(mode: HttycCareMode): void;
  isCursorTrackEnabled(): boolean;
  setCursorTrackEnabled(on: boolean): void;
  toggleObject(id: string, force?: boolean): boolean;
  subscribe(cb: () => void): () => void;
  mountPlaygroundArena(container: HTMLElement | null, arenaOpts?: { load3DRenderer?: () => Promise<any> }): () => void;
  mountConfigPanel(container: HTMLElement | null, panelOpts?: ConfigPanelOptions): () => void;
  mountCareDock(container: HTMLElement | null): () => void;
  mountTrickBar(container: HTMLElement | null): () => void;
  syncArena(preservePos?: boolean): void;
  applyCareDockUI(): void;
  syncCareUI(force?: boolean): void;
  applyCatClasses(): void;
  applyCatSize(): void;
  updateRoamBtnUI(): void;
  startBehavior(act: string): void;
  playSpecificTrick(act: string): void;
  playRandomTrick(): void;
  triggerChatCommand(text: string): void;
  setLaserActive(on: boolean): void;
  isLaserActive(): boolean;
  isRoamEnabled(): boolean;
  setRoamEnabled(on: boolean): void;
  setTheme(theme: 'light' | 'dark'): void;
  setVisible(visible: boolean): void;
  showEmote(text: string, durationMs?: number): void;
  setMood(mood: HttycMood): void;
  goTo(target: Element | Range | null, goOpts?: HttycGoToOptions): Promise<boolean>;
  onWindowStateChange(open: boolean): void;
  getState(): { behavior: string; energy: number; x: number; y: number; roam: boolean; laser: boolean; coat: HttycCoat; testMode: boolean };
  destroy(): void;
}
export declare function mountHttyc(opts?: HttycMountOptions): HttycHandle;
export interface CoatPaletteSpec {
  readonly label: string;
  readonly primary: string;
  readonly secondary: string;
  readonly accent: string;
  readonly innerEar: string;
  readonly eyeColor: string;
  readonly closedLid: string;
  readonly pawPad: string;
  readonly cheekBlush: string;
}
export declare const HTTYC_COAT_PALETTE: Record<HttycCoat, CoatPaletteSpec>;
export declare const HTTYC_PROP_PALETTE: Readonly<Record<string, string>>;
export declare function resolveCoatPalette(coat: HttycCoat | 'light' | 'dark'): CoatPaletteSpec;
export interface OpenAiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }>;
}
export declare class HttycLlmClient {
  constructor(opts: { baseUrl: string; apiKey?: string; model?: string; fetchImpl?: typeof fetch });
  listModels(): Promise<Array<{ id: string; object?: string; owned_by?: string }>>;
  chat(messages: OpenAiChatMessage[], opts?: { model?: string; temperature?: number; maxTokens?: number; signal?: AbortSignal }): Promise<string>;
  streamChat(messages: OpenAiChatMessage[], onToken: (delta: string) => void, opts?: { model?: string; temperature?: number; maxTokens?: number; signal?: AbortSignal }): Promise<string>;
}
export declare function parseOpenAiSseLine(line: string): { done?: boolean; delta?: string } | null;
`;
fs.writeFileSync(path.join(DIST, 'index.d.ts'), dts, 'utf8');
console.log('Built HTTYC dist/httyc.es.js, dist/httyc.css, dist/index.d.ts');
