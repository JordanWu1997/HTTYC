// HTTYC (How To Train Your Cat) — Public TypeScript Declarations (apiVersion = 1)
export declare const apiVersion: 1;
export type HttycMood = 'idle' | 'thinking' | 'speaking' | 'working' | 'happy' | 'alert' | 'guiding';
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
}
export interface HttycGoToOptions {
  mark?: boolean;
  say?: string;
  ttlMs?: number;
}
export interface HttycHandle {
  readonly apiVersion: 1;
  readonly bodyLang: any;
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
  getState(): { behavior: string; energy: number; x: number; y: number; roam: boolean; laser: boolean };
  destroy(): void;
}
export declare function mountHttyc(opts?: HttycMountOptions): HttycHandle;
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
