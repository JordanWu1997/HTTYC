/**
 * HTTYC (How To Train Your Cat) — Standalone 2.5D Autonomous Kitty Runtime (apiVersion = 1)
 * Extracted cleanly from Purrfolio's Noir engine with zero Astro/Tailwind/website-write coupling.
 */

import { PhysicsEngine, PHYSICS } from '../../packages/core/PhysicsEngine';
import { EnvironmentScanner } from '../../packages/core/EnvironmentScanner';
import { NavigationSystem } from '../../packages/core/NavigationSystem';
import { KittyBrain } from '../../packages/core/NeedsAndPersonality';
import { PerceptionSystem } from '../../packages/core/PerceptionSystem';
import { BodyLanguageController, type NoirEventType } from '../../packages/core/BodyLanguage';
import { LivingEnvironment } from '../../packages/core/LivingEnvironment';
import { SoundAndTactile, type HttycSoundSpec } from '../../packages/core/SoundAndTactile';
import { ActionRegistry, type ActionStickerPack, type CatAction } from '../../packages/actions/index';
import { createDefaultObjectRegistry, ObjectRegistry } from '../../packages/objects/ObjectRegistry';
import { invalidateViewportFloorCache, type HttycCareMode, type HttycCoat } from '../../packages/objects/types';
import { mountCareDockPanel } from '../../packages/ui/CareDockPanel';
import { mountTrickBarPanel } from '../../packages/ui/TrickBarPanel';
import { mountConfigPanel, type ConfigPanelOptions } from '../../packages/ui/ConfigPanel';
import { mountPlaygroundArena, type PlaygroundArenaOptions } from '../../packages/ui/PlaygroundArena';
import type { JumpPlan, PlaygroundSurface } from '../../packages/core/types';
import { injectHttycDom } from '../../packages/renderer-2d/spriteTemplate';

export const apiVersion = 1 as const;

export type HttycMood = 'idle' | 'thinking' | 'speaking' | 'working' | 'happy' | 'alert' | 'guiding';

export interface HttycFeedbackEntry {
  id: number;
  from: 'cat' | 'user';
  text: string;
  behavior?: string;
  ts: number;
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
  /** Base URL for audio files (defaults to '/sounds/httyc/'). */
  soundBaseUrl?: string;
  /** Base URL for animated LINE-sticker preview GIFs (defaults to '/images/httyc/stickers/'). */
  stickerBaseUrl?: string;
  /** Optional custom per-behavior or per-cue audio clips. */
  soundMap?: Record<string, string | HttycSoundSpec>;
  /** Initial coat color, independent of website light/dark theme ('calico' | 'obsidian'). */
  defaultCoat?: HttycCoat;
}

export interface HttycGoToOptions {
  mark?: boolean;
  say?: string;
  ttlMs?: number;
}

export interface HttycHandle {
  readonly apiVersion: 1;
  readonly bodyLang: BodyLanguageController;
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
  mountPlaygroundArena(container: HTMLElement | null, arenaOpts?: PlaygroundArenaOptions): () => void;
  mountConfigPanel(container: HTMLElement | null, panelOpts?: ConfigPanelOptions): () => void;
  mountCareDock(container: HTMLElement | null): () => void;
  mountTrickBar(container: HTMLElement | null): () => void;
  subscribe(cb: () => void): () => void;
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

function readTargetRect(target: Element | Range | null): DOMRect | null {
  if (!target) return null;
  try {
    const r = (target as any).getBoundingClientRect?.();
    if (!r || (!r.width && !r.height)) return null;
    return r as DOMRect;
  } catch {
    return null;
  }
}

export function mountHttyc(opts: HttycMountOptions = {}): HttycHandle {
  const rootEl = opts.rootEl ?? document.body;
  injectHttycDom(rootEl);

  const uiListeners = new Set<() => void>();
  const notifyUi = () => {
    for (const cb of uiListeners) {
      try { cb(); } catch {}
    }
  };

  // Dedicated, website-independent World Objects layer (#httyc-objects-layer)
  const {
    registry: objectRegistry,
    yarn: yarnObj,
    box: boxObj,
    feather: featherObj,
    catnip: catnipObj,
    cup: cupObj,
    laser: laserObj,
    foodBowl: foodBowlObj,
    waterDish: waterDishObj,
    litterBox: litterBoxObj,
    catBed: catBedObj,
  } = createDefaultObjectRegistry();
  objectRegistry.mount(rootEl);
  objectRegistry.onChange(notifyUi);

  const CAT_NAME_KEY = opts.storagePrefix ? `${opts.storagePrefix}_name_v1` : 'nyx_cat_name_v1';
  const CAT_SIZE_KEY = opts.storagePrefix ? `${opts.storagePrefix}_size_v1` : 'nyx_cat_size_v1';
  const ROAM_KEY = opts.storagePrefix ? `${opts.storagePrefix}_roam_v1` : 'nyx_cat_roam_v1';
  const CARE_MODE_KEY = opts.storagePrefix ? `${opts.storagePrefix}_care_mode_v1` : 'httyc_care_mode_v1';
  const CURSOR_TRACK_KEY = opts.storagePrefix ? `${opts.storagePrefix}_cursor_track_v1` : 'httyc_cursor_track_v1';
  const COAT_KEY = opts.storagePrefix ? `${opts.storagePrefix}_coat_v1` : 'httyc_coat_v1';
  const TEST_MODE_KEY = opts.storagePrefix ? `${opts.storagePrefix}_test_mode_v1` : 'httyc_test_mode_v1';
  const ACTIONS_KEY = opts.storagePrefix ? `${opts.storagePrefix}_actions_v1` : 'httyc_actions_v1';

  let catNameState = 'Noir';
  try {
    const savedName = (localStorage.getItem(CAT_NAME_KEY) || '').trim();
    if (savedName) catNameState = savedName.slice(0, 18);
  } catch {}

  let coatState: HttycCoat = opts.defaultCoat === 'obsidian' ? 'obsidian' : 'calico';
  try {
    const savedCoat = localStorage.getItem(COAT_KEY);
    if (savedCoat === 'calico' || savedCoat === 'obsidian') coatState = savedCoat;
  } catch {}

  let testMode = false;
  try {
    if (localStorage.getItem(TEST_MODE_KEY) === '1') testMode = true;
  } catch {}
  let testBehavior: string = 'blep';
  let activeActionId: string = 'idle';

  // Kitty Talkback / Feedback Log (live emote feed + interactive text responses)
  const feedbackLog: HttycFeedbackEntry[] = [];
  let feedbackSeq = 0;
  let lastEmoteLogText = '';
  let lastEmoteLogTs = 0;

  function pushFeedback(from: 'cat' | 'user', text: string, act?: string) {
    const clean = String(text || '').trim();
    if (!clean) return;
    feedbackLog.push({ id: ++feedbackSeq, from, text: clean, behavior: act, ts: Date.now() });
    if (feedbackLog.length > 24) feedbackLog.shift();
    notifyUi();
  }

  function setCatName(next: string) {
    const clean = (next || '').trim().slice(0, 18) || 'Noir';
    catNameState = clean;
    try { localStorage.setItem(CAT_NAME_KEY, clean); } catch {}
    if (launcher) launcher.setAttribute('aria-label', `Open ${clean} AI Hub (Ask, Search, Actions & AI CRUD)`);
    window.dispatchEvent(new CustomEvent('httyc:name-changed', { detail: { name: clean } }));
    pushFeedback('cat', `🏷️ Meow! You can call me ${clean} now~`);
  }

  const launcher = document.getElementById('fa-launcher') as HTMLElement | null;
  const emoteEl = document.getElementById('fa-emote') as HTMLElement | null;
  let stageArenaEl = opts.stageArenaEl ?? document.getElementById('fa-stage-arena');

  function applyCoatAttr() {
    rootEl?.setAttribute?.('data-httyc-coat', coatState);
    launcher?.setAttribute?.('data-httyc-coat', coatState);
  }
  applyCoatAttr();

  function setCoat(next: HttycCoat) {
    coatState = next === 'obsidian' ? 'obsidian' : 'calico';
    try { localStorage.setItem(COAT_KEY, coatState); } catch {}
    applyCoatAttr();
    window.dispatchEvent(new CustomEvent('httyc:coat-changed', { detail: { coat: coatState } }));
    const msg = coatState === 'obsidian'
      ? '🖤 *fluffs sleek Obsidian coat~* (independent of page theme!)'
      : '🧡 *fluffs warm Calico coat~* (independent of page theme!)';
    showEmote(coatState === 'obsidian' ? '🖤 Obsidian coat!' : '🧡 Calico coat!', 1800);
    pushFeedback('cat', msg);
  }

  function setTestMode(on: boolean) {
    testMode = Boolean(on);
    try { localStorage.setItem(TEST_MODE_KEY, testMode ? '1' : '0'); } catch {}
    if (testMode) {
      if (activeActionId && activeActionId !== 'idle' && activeActionId !== 'walk' && activeActionId !== 'go_station') {
        testBehavior = activeActionId;
      } else if (behavior && behavior !== 'idle' && behavior !== 'walk' && behavior !== 'go_station') {
        testBehavior = behavior;
      }
      const lbl = actionRegistry.get(testBehavior)?.title || testBehavior;
      showEmote(`🧪 Test Loop: ${lbl}`, 2000);
      pushFeedback('cat', `🧪 Test Loop ON — repeating "${lbl}" continuously (random motion paused).`, testBehavior);
      startBehavior(testBehavior, true);
    } else {
      showEmote('🎲 Auto behavior ON!', 1800);
      pushFeedback('cat', '🎲 Auto behavior resumed — I will roam and pick motions naturally again!');
    }
    notifyUi();
  }
  const dockedCatEl = opts.dockedCatEl ?? document.getElementById('fa-docked-cat');
  const sizeDownBtn = opts.sizeDownBtn ?? (document.getElementById('fa-size-down') as HTMLButtonElement | null);
  const sizeUpBtn = opts.sizeUpBtn ?? (document.getElementById('fa-size-up') as HTMLButtonElement | null);
  const sizeLabelEl = opts.sizeLabelEl ?? document.getElementById('fa-size-label');
  const roamToggleBtn = opts.roamToggleBtn ?? (document.getElementById('fa-roam-toggle') as HTMLButtonElement | null);

  const bodyLang = new BodyLanguageController();
  const isPhone = opts.isPhone ?? (() => window.innerWidth < 640);
  const _isWindowOpen = opts.isWindowOpen ?? (() => false);
  let playgroundStageConfined = false;
  const isChatArenaActive = () => Boolean((opts.isChatArenaActive?.() || playgroundStageConfined) && stageArenaEl);
  const _getArenaHeight = opts.getArenaHeight ?? (() => 132);
  const getCatName = opts.getCatName ?? (() => catNameState);
  const applyBigCatUI = opts.applyBigCatUI ?? (() => {});
  const applyDesktopWindowLayout = opts.applyDesktopWindowLayout ?? (() => {});
  const syncMobileViewport = opts.syncMobileViewport ?? (() => {});
  const setSettingsOpen = opts.setSettingsOpen ?? (() => {});
  const setOpen = opts.setOpen ?? ((open: boolean) => {
    if (open) opts.onActivate?.();
  });
  const narrate = opts.narrate ?? ((text: string, _mood?: HttycMood) => {
    if (text) showEmote(text, 2200);
  });

  // Guided pointing ring state for goTo(Element | Range, { mark, say })
  let guideRingEl: HTMLElement | null = null;
  let guideTarget: Element | Range | null = null;
  let guideRaf = 0;

  function clearGuideRing() {
    guideTarget = null;
    if (guideRaf) {
      cancelAnimationFrame(guideRaf);
      guideRaf = 0;
    }
    if (guideRingEl) {
      guideRingEl.remove();
      guideRingEl = null;
    }
  }

  function ensureGuideRing(rect: DOMRect) {
    if (typeof document.createElement !== 'function') return;
    if (!guideRingEl) {
      guideRingEl = document.createElement('div');
      guideRingEl.className = 'httyc-guide-ring';
      guideRingEl.setAttribute('aria-hidden', 'true');
      document.body?.appendChild?.(guideRingEl);
    }
    const pad = 5;
    guideRingEl.style.left = `${Math.max(2, Math.round(rect.left - pad))}px`;
    guideRingEl.style.top = `${Math.max(2, Math.round(rect.top - pad))}px`;
    guideRingEl.style.width = `${Math.max(12, Math.round(rect.width + pad * 2))}px`;
    guideRingEl.style.height = `${Math.max(12, Math.round(rect.height + pad * 2))}px`;
  }

  function keepGuideRingSynced() {
    if (!guideTarget) return;
    const r = readTargetRect(guideTarget);
    if (!r) {
      clearGuideRing();
      return;
    }
    ensureGuideRing(r);
    guideRaf = requestAnimationFrame(keepGuideRingSynced);
  }

  // -------------------------------------------------------------------------
  // 60 FPS GPU-Composited Kitty Physics:
  // Cursor Chase + Jump Trial + Cling & Shake-Off + Graph Yarn Play +
  // Shy Image Peek + Energy/Eat/Drink/Nap + 8-Way 3/4 Angles + Fall Flip + Stairs + Lucky Cat!
  // -------------------------------------------------------------------------
  const SIZE_PRESETS: { label: string; h: number }[] = [
    { label: 'S', h: 54 },
    { label: 'M', h: 74 },
    { label: 'L', h: 98 },
    { label: 'XL', h: 124 },
    { label: '2XL', h: 156 },
    { label: '3XL', h: 196 },
    { label: 'MEGA', h: 244 },
  ];
  let sizeIdx = 1;
  try {
    const savedH = Number(localStorage.getItem(CAT_SIZE_KEY) || 0);
    const foundIdx = SIZE_PRESETS.findIndex((p) => p.h === savedH);
    if (foundIdx >= 0) sizeIdx = foundIdx;
  } catch {}
  let catH = SIZE_PRESETS[sizeIdx].h;
  let catW = Math.round(catH * 1.2);

  function applyCatSize() {
    const arenaFitH = Math.max(54, Math.min(108, Math.round(_getArenaHeight() * 0.52)));
    const rawH = isChatArenaActive() ? Math.min(arenaFitH, SIZE_PRESETS[sizeIdx].h) : SIZE_PRESETS[sizeIdx].h;
    const maxSafeH = Math.max(54, Math.floor(window.innerHeight * 0.44));
    catH = Math.min(rawH, maxSafeH);
    catW = Math.round(catH * 1.2);
    if (launcher) {
      launcher.style.width = `${catW}px`;
      launcher.style.height = `${catH}px`;
    }
    if (sizeLabelEl) sizeLabelEl.textContent = SIZE_PRESETS[sizeIdx].label;
    catY = Math.min(catY, floorY());
    renderCatPosition(1);
  }

  let cachedDockClearance = 8;
  function refreshDockClearance() {
    let clearance = 8;
    try {
      const dock = document.getElementById('mobile-bottom-dock') || document.getElementById('studio-mobile-dock');
      if (dock && !dock.classList.contains('hidden')) {
        const rect = typeof dock.getBoundingClientRect === 'function' ? dock.getBoundingClientRect() : null;
        if (rect && rect.height > 20) clearance = Math.round(rect.height + 10);
      }
    } catch {}
    cachedDockClearance = clearance;
  }
  refreshDockClearance();

  let cachedArenaRect: DOMRect | null = null;
  let cachedArenaRectTs = 0;

  function getArenaRect(force = false): DOMRect | null {
    if (!isChatArenaActive() || !stageArenaEl) {
      cachedArenaRect = null;
      return null;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && cachedArenaRect && now - cachedArenaRectTs < 240) return cachedArenaRect;
    const r = stageArenaEl.getBoundingClientRect();
    cachedArenaRect = r && r.width > 40 && r.height > 40 ? r : null;
    cachedArenaRectTs = now;
    return cachedArenaRect;
  }

  function floorY() {
    const ar = getArenaRect();
    if (ar) return Math.max(ar.top + 4, ar.bottom - catH - 4);
    return Math.max(72, window.innerHeight - catH - cachedDockClearance);
  }

  function catBounds() {
    const ar = getArenaRect();
    if (ar) {
      const minX = ar.left + 8;
      const maxX = Math.max(minX, ar.right - catW - 8);
      const minY = ar.top + 4;
      const maxY = Math.max(minY, ar.bottom - catH - 4);
      return { minX, minY, maxX, maxY };
    }
    const minX = 8;
    const minY = 64;
    const maxX = Math.max(minX, window.innerWidth - catW - 8);
    const maxY = floorY();
    return { minX, minY, maxX, maxY };
  }

  type Ledge = PlaygroundSurface;

  // Modular 2.5D Autonomous Kitty Simulator Engines (See KITTY_AGENT.md!)
  const kittyPhysics = new PhysicsEngine();
  const envScanner = new EnvironmentScanner(() => ({ w: catW, h: catH, floorY: floorY() }));
  envScanner.attach();
  const navSystem = new NavigationSystem(kittyPhysics);
  const kittyBrain = new KittyBrain();
  const perception = new PerceptionSystem();
  const livingEnv = new LivingEnvironment();
  // Unified proxy view over the self-contained pluggable ObjectRegistry objects
  const propsSim = {
    box: boxObj,
    feather: featherObj,
    catnip: catnipObj,
    cup: cupObj,
    toggleBox: (on?: boolean) => objectRegistry.toggle('paper_box', on),
    toggleFeather: (on?: boolean) => objectRegistry.toggle('feather_wand', on),
    aimFeather: (mx: number, my: number) => featherObj.aim(mx, my),
    dropCatnip: (x: number, y: number) => { catnipObj.drop(x, y); objectRegistry.emit(); },
    spawnKnockedCup: (x: number, y: number, dirX: number) => { cupObj.spawn(x, y, dirX); objectRegistry.emit(); },
    step: (_dt: number, _surfaces: PlaygroundSurface[]) => {},
  };
  const soundTactile = new SoundAndTactile({
    soundBaseUrl: opts.soundBaseUrl,
    soundMap: opts.soundMap,
  });

  // OOP ActionRegistry: single source of truth for all 58 built-in actions + cloned custom stickers
  const actionRegistry = new ActionRegistry({
    storageKey: ACTIONS_KEY,
    stickerBaseUrl: opts.stickerBaseUrl ?? '/images/httyc/stickers/',
    defaultSoundUrl: soundTactile.getDefaultMeowUrl(),
  });
  actionRegistry.onChange(() => {
    // Guard deletion of an active or test-locked custom sticker cleanly
    if (activeActionId.startsWith('custom_') && !actionRegistry.get(activeActionId)) {
      activeActionId = 'idle';
      if (behavior !== 'idle') startBehavior('idle', true);
    }
    if (testBehavior.startsWith('custom_') && !actionRegistry.get(testBehavior)) {
      testBehavior = 'blep';
    }
    notifyUi();
  });

  function playActionSound(act: CatAction, force = false): boolean {
    if (!act.sound.enabled) return false;
    return soundTactile.playSpec(
      {
        url: act.sound.url || soundTactile.getDefaultMeowUrl(),
        volume: act.sound.volume,
        playbackRate: act.sound.playbackRate,
        maxDurationMs: act.sound.maxDurationMs,
      },
      force,
      act.sound.cue || act.basePose
    );
  }
  let lastAttentionTickTs = 0;
  let lastUserActivityTs = performance.now();
  let userIdleNotified = false;
  let typingTwitchTimer: number | null = null;
  let yarnToyBatCooldown = 0;
  let lastScrollY = window.scrollY || 0;
  let lastScrollTs = 0;
  let readingBuddyOn = false;

  // Interactive Props UI Toggles (Cardboard Box Trap, Feather Wand, Catnip)
  const stationBoxBtn = document.getElementById('fa-station-box');
  const popBoxBtn = document.getElementById('fa-box-toggle');
  const popFeatherBtn = document.getElementById('fa-feather-toggle');
  const popCatnipBtn = document.getElementById('fa-catnip-btn');

  function toggleBoxTrap(force?: boolean) {
    const on = propsSim.toggleBox(force);
    stationBoxBtn?.classList.toggle('border-[var(--accent)]', on);
    stationBoxBtn?.classList.toggle('bg-[var(--accent-tint)]', on);
    if (popBoxBtn) popBoxBtn.textContent = on ? '📦 Box: ON' : '📦 Box Trap';
    if (on) {
      if (_isWindowOpen()) setOpen(false);
      setSettingsOpen(false);
      soundTactile.playChirp();
      window.setTimeout(() => startBehavior('box_trap'), 280);
    } else if (behavior === 'box_trap') {
      startBehavior('idle');
    }
  }
  stationBoxBtn?.addEventListener('click', () => toggleBoxTrap());
  popBoxBtn?.addEventListener('click', () => toggleBoxTrap());

  function toggleFeatherWand(force?: boolean) {
    const on = propsSim.toggleFeather(force);
    if (popFeatherBtn) popFeatherBtn.textContent = on ? '🪶 Feather: ON' : '🪶 Feather Wand';
    if (on) {
      if (laserActive) setLaserActive(false);
      if (_isWindowOpen()) setOpen(false);
      setSettingsOpen(false);
      soundTactile.playChirp();
      startBehavior('chase_feather');
    } else if (behavior === 'chase_feather') {
      startBehavior('idle');
    }
  }
  popFeatherBtn?.addEventListener('click', () => toggleFeatherWand());

  popCatnipBtn?.addEventListener('click', () => {
    if (_isWindowOpen()) setOpen(false);
    setSettingsOpen(false);
    const nx = Math.max(80, Math.min(window.innerWidth - 80, catX + (Math.random() < 0.5 ? -90 : 90)));
    const ny = activeLedge ? activeLedge.top : floorY() + catH - 12;
    propsSim.dropCatnip(nx, ny);
    soundTactile.playChirp();
    startBehavior('catnip_rush');
  });

  // Opt-in Soft Cat Sound Toggle (MUTED BY DEFAULT!)
  const soundToggleBtn = document.getElementById('fa-sound-toggle');
  function syncSoundBtnUI() {
    if (!soundToggleBtn) return;
    const on = soundTactile.isEnabled();
    soundToggleBtn.textContent = on ? '🔊 ON' : '🔇 OFF';
    soundToggleBtn.setAttribute('aria-pressed', String(on));
    soundToggleBtn.classList.toggle('border-[var(--accent)]', on);
    soundToggleBtn.classList.toggle('bg-[var(--accent-tint)]', on);
  }
  syncSoundBtnUI();
  soundToggleBtn?.addEventListener('click', () => {
    const next = soundTactile.setEnabled(!soundTactile.isEnabled());
    syncSoundBtnUI();
    narrate(next ? '🐾 Soft cat sounds ON (purr & mrrp~).' : '🐾 Cat sounds muted.', 'idle');
  });

  // Physics-Governed Draggable Yarn Ball Toy Toggle
  const stationYarnBtn = document.getElementById('fa-station-yarn');
  const popYarnBtn = document.getElementById('fa-yarn-toggle');
  function toggleYarnBallToy(force?: boolean) {
    const on = objectRegistry.toggle('yarn_ball', force);
    stationYarnBtn?.classList.toggle('border-[var(--accent)]', on);
    stationYarnBtn?.classList.toggle('bg-[var(--accent-tint)]', on);
    if (popYarnBtn) popYarnBtn.textContent = on ? '🧶 Yarn: ON' : '🧶 Yarn Ball';
    if (on) {
      if (_isWindowOpen()) setOpen(false);
      setSettingsOpen(false);
      soundTactile.playChirp();
      startBehavior('chase_yarn_toy');
    } else if (behavior === 'chase_yarn_toy') {
      startBehavior('idle');
    }
  }
  stationYarnBtn?.addEventListener('click', () => toggleYarnBallToy());
  popYarnBtn?.addEventListener('click', () => toggleYarnBallToy());

  function refreshLedges(force = false): Ledge[] {
    // Keep kitty cleanly inside the confined mini stage when active; otherwise scan real surfaces (lines, buttons, cards, bottom dock) on BOTH PC and Phone!
    if (isChatArenaActive()) return [];
    return envScanner.getSurfaces(force);
  }

  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let storedRoam = localStorage.getItem(ROAM_KEY);
  let roamEnabled = storedRoam !== null ? storedRoam === '1' : !prefersReduced;
  let cursorTrackEnabled = true;
  try {
    const savedCursor = localStorage.getItem(CURSOR_TRACK_KEY);
    if (savedCursor !== null) cursorTrackEnabled = savedCursor === '1';
  } catch {}

  function setCursorTrackEnabled(on: boolean) {
    cursorTrackEnabled = Boolean(on);
    try { localStorage.setItem(CURSOR_TRACK_KEY, cursorTrackEnabled ? '1' : '0'); } catch {}
    if (!cursorTrackEnabled) {
      resetHeadAim();
      if (
        behavior === 'chase_mouse' ||
        behavior === 'jump_cursor_try' ||
        behavior === 'jump_cursor_catch' ||
        behavior === 'cling_cursor' ||
        (behavior === 'predator_stare' && stareTargetKind === 'mouse') ||
        (behavior === 'sprint_attack' && stareTargetKind === 'mouse')
      ) {
        startBehavior('idle');
      }
      narrate('🚫 Trace Mouse OFF — Noir ignores your mouse pointer (toys & laser still work!).', 'idle');
    } else {
      narrate('🖱️ Trace Mouse ON — Noir watches and playfully chases your cursor!', 'happy');
    }
    notifyUi();
  }

  // -------------------------------------------------------------------------
  // Real Cat Owner Care Station (Optional Toggle: ON by default on PC, OFF by default on Phone!)
  // -------------------------------------------------------------------------
  const CARE_KEY = 'nyx_care_v1';
  const CARE_DOCK_KEY = 'nyx_care_dock_v1';
  const careStationEl = opts.careStationEl ?? document.getElementById('fa-care-station');
  const careDockToggleBtn = document.getElementById('fa-care-dock-toggle');
  const storedCareDock = localStorage.getItem(CARE_DOCK_KEY);
  let careDockOn = storedCareDock !== null ? storedCareDock === '1' : !isPhone();

  function applyCareDockUI() {
    // Nested inside #fa-stage-arena corner so it shows ONLY in Original Playground mode (2 compact rows: Care + Toys)!
    careStationEl?.classList.toggle('hidden', !careDockOn);
    careStationEl?.classList.toggle('flex', careDockOn);
    const liveCareStation = opts.careStationEl ?? document.getElementById('fa-care-station');
    liveCareStation?.classList.toggle('hidden', !careDockOn);
    const liveCareToggle = document.getElementById('fa-care-dock-toggle');
    if (liveCareToggle) {
      liveCareToggle.textContent = careDockOn ? 'ON' : 'OFF';
      liveCareToggle.setAttribute('aria-pressed', String(careDockOn));
    }
    notifyUi();
    if (careDockToggleBtn) {
      careDockToggleBtn.textContent = careDockOn ? 'ON' : 'OFF';
      careDockToggleBtn.setAttribute('aria-pressed', String(careDockOn));
      careDockToggleBtn.classList.toggle('border-[var(--accent)]', careDockOn);
      careDockToggleBtn.classList.toggle('bg-[var(--accent-tint)]', careDockOn);
    }
  }
  careStationEl?.addEventListener('pointerdown', (e) => e.stopPropagation());
  careStationEl?.addEventListener('click', (e) => e.stopPropagation());
  careDockToggleBtn?.addEventListener('click', () => {
    careDockOn = !careDockOn;
    try { localStorage.setItem(CARE_DOCK_KEY, careDockOn ? '1' : '0'); } catch {}
    applyCareDockUI();
    if (!careDockOn && behavior === 'mad_demand') startBehavior('idle');
    narrate(careDockOn ? '🐾 Care Dock ON (Food, Water & Litter active!)' : '🐾 Care Dock hidden.', 'idle');
  });

  const foodBtn = document.getElementById('fa-station-food');
  const waterBtn = document.getElementById('fa-station-water');
  const litterBtn = document.getElementById('fa-station-litter');
  const stationLaserBtn = document.getElementById('fa-station-laser');
  const popLaserBtn = document.getElementById('fa-laser-toggle');
  laserObj.setOnBannerClick(() => setLaserActive(false));
  const pawTrailEl = document.getElementById('fa-paw-trail');
  const scratchLayerEl = document.getElementById('fa-scratch-layer');
  let lastScarTs = 0;
  const SCAR_SVG =
    '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="46" height="46"><path d="M10 8 Q18 22 22 40" opacity="0.92"/><path d="M20 5 Q27 21 31 42" opacity="1"/><path d="M30 9 Q35 22 38 38" opacity="0.86"/></svg>';

  /** Leave 3 crisp diagonal claw-scratch scars on nearby text/card without modifying actual DOM text! */
  function stampScratchScars(x: number, y: number) {
    if (!scratchLayerEl || _isWindowOpen()) return;
    const now = performance.now();
    if (now - lastScarTs < 700) return;
    lastScarTs = now;
    const scar = document.createElement('span');
    scar.className = 'fa-scratch-scar';
    const rot = Math.round(-28 + Math.random() * 56);
    scar.style.left = `${Math.round(Math.max(24, Math.min(window.innerWidth - 24, x)))}px`;
    scar.style.top = `${Math.round(Math.max(76, Math.min(window.innerHeight - 24, y)))}px`;
    scar.style.setProperty('--scar-rot', `${rot}deg`);
    scar.innerHTML = SCAR_SVG;
    scratchLayerEl.appendChild(scar);
    while (scratchLayerEl.childElementCount > 10) {
      scratchLayerEl.firstElementChild?.remove();
    }
    window.setTimeout(() => scar.remove(), 18200);
  }

  const foodBarEl = document.getElementById('fa-food-bar');
  const waterBarEl = document.getElementById('fa-water-bar');
  const litterBarEl = document.getElementById('fa-litter-bar');
  const foodPileEl = document.getElementById('fa-food-pile');
  const waterPoolEl = document.getElementById('fa-water-pool');
  const litterMessEl = document.getElementById('fa-litter-mess');

  let care = { food: 82, water: 82, litter: 88, ateCount: 0 };
  try {
    const savedCare = JSON.parse(sessionStorage.getItem(CARE_KEY) || 'null');
    if (savedCare && typeof savedCare.food === 'number') {
      care = {
        food: Math.max(0, Math.min(100, savedCare.food)),
        water: Math.max(0, Math.min(100, savedCare.water)),
        litter: Math.max(0, Math.min(100, savedCare.litter)),
        ateCount: Number(savedCare.ateCount || 0),
      };
    }
  } catch {}
  let lastCareKey = '';
  let madReason: 'food' | 'water' | 'litter' | null = null;
  let careTargetGoal: 'eat' | 'drink' | 'use_litter' | 'nap' | 'mad_demand' | null = null;

  let careMode: HttycCareMode = 'instant';
  try {
    const savedMode = localStorage.getItem(CARE_MODE_KEY);
    if (savedMode === 'objects' || savedMode === 'instant') careMode = savedMode;
  } catch {}

  function setCareMode(nextMode: HttycCareMode) {
    careMode = nextMode === 'objects' ? 'objects' : 'instant';
    try { localStorage.setItem(CARE_MODE_KEY, careMode); } catch {}
    if (careMode === 'objects') {
      if (!foodBowlObj.isActive()) foodBowlObj.toggle(true);
      if (!waterDishObj.isActive()) waterDishObj.toggle(true);
      if (!litterBoxObj.isActive()) litterBoxObj.toggle(true);
      if (!catBedObj.isActive()) catBedObj.toggle(true);
      syncCareUI(true);
      objectRegistry.emit();
      narrate('🏠 World Objects Care Mode: Noir eats, drinks, uses litter & naps only at the corresponding objects!', 'happy');
    } else {
      if (foodBowlObj.isActive()) foodBowlObj.toggle(false);
      if (waterDishObj.isActive()) waterDishObj.toggle(false);
      if (litterBoxObj.isActive()) litterBoxObj.toggle(false);
      if (catBedObj.isActive()) catBedObj.toggle(false);
      if (behavior === 'mad_demand' || behavior === 'go_station') {
        careTargetGoal = null;
        startBehavior('idle');
      }
      objectRegistry.emit();
      narrate('⚡ Instant Care Mode: tap Eat, Drink, Litter, or Nap to perform immediately.', 'idle');
    }
    notifyUi();
  }

  function careObjectFor(kind: 'food' | 'water' | 'litter' | 'bed') {
    if (kind === 'food') return foodBowlObj;
    if (kind === 'water') return waterDishObj;
    if (kind === 'litter') return litterBoxObj;
    return catBedObj;
  }

  function checkCareEmergency(): 'food' | 'water' | 'litter' | null {
    if (careMode === 'objects') {
      if (foodBowlObj.isActive() && care.food <= 12) return 'food';
      if (waterDishObj.isActive() && care.water <= 12) return 'water';
      if (litterBoxObj.isActive() && care.litter <= 20) return 'litter';
      return null;
    }
    return null;
  }

  function syncCareUI(force = false) {
    const f = Math.max(0, Math.min(100, Math.round(care.food)));
    const w = Math.max(0, Math.min(100, Math.round(care.water)));
    const l = Math.max(0, Math.min(100, Math.round(care.litter)));
    const key = `${f}-${w}-${l}`;
    if (!force && key === lastCareKey) return;
    lastCareKey = key;

    foodBowlObj.setFillLevel(f);
    waterDishObj.setFillLevel(w);
    litterBoxObj.setFillLevel(l);

    if (foodBarEl) {
      foodBarEl.style.width = `${f}%`;
      foodBarEl.style.backgroundColor = f <= 15 ? '#ef4444' : '#e5b84b';
    }
    if (waterBarEl) {
      waterBarEl.style.width = `${w}%`;
      waterBarEl.style.backgroundColor = w <= 15 ? '#ef4444' : '#5aa9e6';
    }
    if (litterBarEl) {
      litterBarEl.style.width = `${l}%`;
      litterBarEl.style.backgroundColor = l <= 20 ? '#ef4444' : '#67c296';
    }
    if (foodPileEl) foodPileEl.setAttribute('opacity', String(Math.max(0, f / 100)));
    if (waterPoolEl) waterPoolEl.setAttribute('opacity', String(Math.max(0, w / 100)));
    if (litterMessEl) litterMessEl.setAttribute('opacity', String(l < 65 ? Math.min(1, (75 - l) / 55) : 0));

    foodBtn?.classList.toggle('care-needs-attn', f <= 15);
    waterBtn?.classList.toggle('care-needs-attn', w <= 15);
    litterBtn?.classList.toggle('care-needs-attn', l <= 20);
    try { sessionStorage.setItem(CARE_KEY, JSON.stringify(care)); } catch {}
  }

  function stationGoalX(kind: 'food' | 'water' | 'litter' | 'bed'): number {
    const objPos = careObjectFor(kind).getPosition();
    if (objPos) {
      return Math.max(8, Math.min((window.innerWidth || 1280) - catW - 8, Math.round(objPos.x - catW * 0.5)));
    }
    const el = kind === 'food' ? foodBtn : kind === 'water' ? waterBtn : kind === 'litter' ? litterBtn : null;
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0) {
      return Math.max(8, Math.min(window.innerWidth - catW - 8, r.right + 8));
    }
    return Math.min(window.innerWidth - catW - 12, 230);
  }

  function refillCare(kind: 'food' | 'water' | 'litter') {
    if (kind === 'food') care.food = 100;
    else if (kind === 'water') care.water = 100;
    else care.litter = 100;
    applyCareDockUI();
    syncCareUI(true);
    const waterMsg = waterDishObj.liquidKind === 'milk' ? '🥛 Fresh milk poured! purr~ ♥' : '💧 Fresh water poured! purr~ ♥';
    const msgs = {
      food: '🐟 Food bowl refilled! purr~ ♥',
      water: waterMsg,
      litter: '✨ Litter box scooped clean! ♥',
    };
    showEmote(msgs[kind], 2000);
    if (behavior === 'mad_demand' && !checkCareEmergency()) {
      madReason = null;
      isHappy = true;
      startBehavior(kind === 'food' ? 'eat' : kind === 'water' ? 'drink' : 'idle');
    } else if (kind === 'food' && energy < 85 && !_isWindowOpen()) {
      startBehavior('eat');
    } else if (kind === 'water' && energy < 85 && !_isWindowOpen()) {
      startBehavior('drink');
    }
  }
  foodBtn?.addEventListener('click', () => refillCare('food'));
  waterBtn?.addEventListener('click', () => refillCare('water'));
  litterBtn?.addEventListener('click', () => refillCare('litter'));

  foodBowlObj.setOnInteract(() => refillCare('food'));
  waterDishObj.setOnInteract(() => refillCare('water'));
  litterBoxObj.setOnInteract(() => refillCare('litter'));
  catBedObj.setOnInteract(() => {
    showEmote('🛏️ *cozy bed fluffed~*', 1600);
    startBehavior('nap');
  });

  if (careMode === 'objects') {
    foodBowlObj.toggle(true);
    waterDishObj.toggle(true);
    litterBoxObj.toggle(true);
    catBedObj.toggle(true);
    syncCareUI(true);
  }

  // Red Laser Pointer Toy State
  let laserActive = false;
  let laserX = window.innerWidth * 0.5;
  let laserY = window.innerHeight * 0.65;

  function setLaserActive(on: boolean) {
    laserActive = on;
    laserObj.toggle(on);
    stationLaserBtn?.classList.toggle('border-red-500', on);
    stationLaserBtn?.classList.toggle('bg-red-500/15', on);
    if (popLaserBtn) popLaserBtn.textContent = on ? '🔴 Laser: ON (L)' : '🔴 Laser Toy (L)';
    if (on) {
      if (_isWindowOpen()) setOpen(false);
      setSettingsOpen(false);
      laserObj.aim(laserX, laserY);
      // First lock eyes & stare intently at the red dot, then EXPLODE into a sprint!
      stareTargetKind = 'laser';
      startBehavior('predator_stare');
    } else if (behavior === 'chase_laser' || behavior === 'predator_stare') {
      resetHeadAim();
      showEmote('*where’d it go?!*', 1400);
      startBehavior('idle');
    }
    notifyUi();
  }
  stationLaserBtn?.addEventListener('click', () => setLaserActive(!laserActive));
  popLaserBtn?.addEventListener('click', () => setLaserActive(!laserActive));

  // Fading Paw Prints Trail (lightweight, max 18 DOM nodes, GPU opacity fade-out!)
  let lastPawX = -999;
  let lastPawY = -999;
  let pawSideToggle = false;
  const PAW_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><ellipse cx="12" cy="15.5" rx="4.5" ry="3.8"/><circle cx="7.2" cy="10.2" r="2"/><circle cx="12" cy="8.2" r="2.1"/><circle cx="16.8" cy="10.2" r="2"/></svg>';

  function stampPawPrint(dirX: number, dirY = 0) {
    if (!pawTrailEl || _isWindowOpen() || !onGround) return;
    const fx = catX + catW * 0.5;
    const fy = catY + catH - 6;
    if (Math.hypot(fx - lastPawX, fy - lastPawY) < Math.max(26, catH * 0.36)) return;
    lastPawX = fx;
    lastPawY = fy;
    pawSideToggle = !pawSideToggle;
    const print = document.createElement('span');
    print.className = 'fa-paw-print';
    const offsetY = pawSideToggle ? -3 : 2;
    const rot = Math.round((Math.atan2(dirY, dirX || 1) * 180) / Math.PI + 90);
    print.style.left = `${Math.round(fx)}px`;
    print.style.top = `${Math.round(fy + offsetY)}px`;
    print.style.setProperty('--paw-rot', `${rot}deg`);
    print.innerHTML = PAW_SVG;
    pawTrailEl.appendChild(print);
    while (pawTrailEl.childElementCount > 18) {
      pawTrailEl.firstElementChild?.remove();
    }
    window.setTimeout(() => print.remove(), 3300);
  }

  // Kitty Energy System (0–100, backed by KittyBrain continuous NeedsSystem!)
  const ENERGY_KEY = 'nyx_energy_v1';
  const energyFillEl = document.getElementById('fa-energy-fill');
  const popEnergyBar = document.getElementById('fa-pop-energy-bar');
  const popEnergyVal = document.getElementById('fa-pop-energy-val');
  let energy = Math.max(15, Math.min(100, Number(sessionStorage.getItem(ENERGY_KEY) || kittyBrain.needs.energy) || 86));
  kittyBrain.needs.energy = energy;
  let lastEnergyUiInt = -1;

  function syncEnergyUI(force = false) {
    const pct = Math.max(0, Math.min(100, Math.round(energy)));
    if (!force && pct === lastEnergyUiInt) return;
    lastEnergyUiInt = pct;
    const color = pct >= 50 ? '#67c296' : pct >= 26 ? '#e5b84b' : '#e08264';
    notifyUi();
    if (energyFillEl) {
      energyFillEl.style.width = `${pct}%`;
      energyFillEl.style.backgroundColor = color;
    }
    if (popEnergyBar) {
      popEnergyBar.style.width = `${pct}%`;
      popEnergyBar.style.backgroundColor = color;
    }
    if (popEnergyVal) {
      popEnergyVal.textContent = `${pct}%`;
      popEnergyVal.style.color = color;
    }
    const showMini = pct < 32 || behavior === 'eat' || behavior === 'drink' || behavior === 'nap';
    launcher?.classList.toggle('cat-show-energy', showMini);
    try { sessionStorage.setItem(ENERGY_KEY, String(pct)); } catch {}
  }

  const body = kittyPhysics.createBody(Math.max(10, window.innerWidth - catW - 18), floorY(), catW, catH);
  let catX = body.x;
  let catY = body.y;
  let vx = 0;
  let vy = 0;
  const GRAVITY = PHYSICS.GRAVITY;
  let onGround = true;
  let fallStartY = catY;
  let flipTriggered = false;
  let activeLedge: Ledge | null = null;
  let climbTarget: Ledge | null = null;
  let climbEdgeX = 0;
  let climbPhase: 'approach' | 'ascend' = 'approach';
  let stairQueue: Ledge[] = [];
  let pendingJump: JumpPlan | null = null;
  let pendingJumpTargetBehavior: CatBehavior = 'jump_ledge';
  let allowDropThroughId: string | null = null;
  let targetX = catX;
  let moveSpeed = 78;
  let useDiagonal3Q = false;

  function syncBodyFromLegacy() {
    body.x = catX;
    body.y = catY;
    body.vx = vx;
    body.vy = vy;
    body.width = catW;
    body.height = catH;
    body.onGround = onGround;
    body.support = activeLedge;
    body.fallStartY = fallStartY;
  }

  function syncLegacyFromBody() {
    catX = body.x;
    catY = body.y;
    vx = body.vx;
    vy = body.vy;
    onGround = body.onGround;
    activeLedge = body.support;
    fallStartY = body.fallStartY;
  }

  // Graph Yarn Ball Play state
  let yarnTargetId: string | null = null;
  let yarnTargetX = 0;
  let yarnTargetY = 0;
  let yarnSwatCooldown = 0;
  let yarnSwatsLeft = 0;

  // Live Native Mouse Tracking + Cling & Shake-Off State
  let mouseX = -999;
  let mouseY = -999;
  let lastMouseMoveTs = 0;
  let lastPtrEventTs = 0;
  let lastChaseEmoteTs = 0;
  let clingCooldownUntil = 0;
  let cursorJumpCooldownUntil = 0;
  let lastShakeDir = 0;
  let shakeCount = 0;
  let shakeDist = 0;
  let shakeWindowStart = 0;
  let lastClingMouseX = 0;

  type CatBehavior =
    | 'walk'
    | 'zoomie'
    | 'predator_stare'
    | 'sprint_attack'
    | 'chase_mouse'
    | 'chase_laser'
    | 'go_station'
    | 'use_litter'
    | 'mad_demand'
    | 'jump_cursor_try'
    | 'jump_cursor_catch'
    | 'cling_cursor'
    | 'yarn_play'
    | 'stair_step'
    | 'peek_hide'
    | 'eat'
    | 'drink'
    | 'stalk'
    | 'crouch'
    | 'jump_prepare'
    | 'pounce'
    | 'tail_chase'
    | 'scratch_post'
    | 'sniff_inspect'
    | 'sunbeam_nap'
    | 'startle'
    | 'chase_yarn_toy'
    | 'blep'
    | 'thinking'
    | 'show_beans'
    | 'screen_tap'
    | 'airplane_ears'
    | 'radar_ears'
    | 'yawn'
    | 'lip_lick'
    | 'ekekek'
    | 'head_shake'
    | 'chin_rub'
    | 'sneeze'
    | 'spready_toes'
    | 'belly_trap'
    | 'bunny_kick'
    | 'slow_poke'
    | 'knock_off'
    | 'air_biscuits'
    | 'ear_wash'
    | 'sit_on_cursor'
    | 'box_trap'
    | 'tail_dangle'
    | 'liquid_cat'
    | 'tightrope'
    | 'curtain_peek'
    | 'scroll_ride'
    | 'greebles'
    | 'crab_walk'
    | 'croissant_nap'
    | 'reading_buddy'
    | 'slow_blink'
    | 'headbonk'
    | 'hind_scratch'
    | 'paw_shake'
    | 'butt_wiggle'
    | 'side_flop'
    | 'chase_feather'
    | 'catnip_rush'
    | 'climb'
    | 'jump_ledge'
    | 'hop_down'
    | 'back_sit'
    | 'lucky'
    | 'nap'
    | 'groom'
    | 'stretch'
    | 'arch'
    | 'puff'
    | 'hiss'
    | 'knead'
    | 'spin'
    | 'loaf'
    | 'idle';
  let stareTargetKind: 'laser' | 'mouse' = 'mouse';

  // Real-time Cat Head & Pupil Tracking toward prey (Laser Dot or Mouse Cursor!)
  function aimHeadAt(tx: number, ty: number, dilate = false) {
    if (!launcher) return;
    const headX = catX + catW * 0.55;
    const headY = catY + catH * 0.36;
    const dx = tx - headX;
    const dy = ty - headY;
    const facingLeft = launcher.classList.contains('cat-facing-left');
    // Flip horizontal component when sprite is mirrored so head & pupils always look AT target!
    const localDx = facingLeft ? -dx : dx;
    const dist = Math.hypot(localDx, dy) || 1;
    const rawAngle = (Math.atan2(dy, Math.max(24, Math.abs(localDx))) * 180) / Math.PI;
    const headDeg = Math.max(-20, Math.min(20, rawAngle * 0.5));
    // Clamp pupils strictly inside the yellow iris so they NEVER clip outside the eyes!
    const px = Math.max(-1.8, Math.min(1.8, (localDx / dist) * 1.8));
    const py = Math.max(-1.5, Math.min(1.5, (dy / dist) * 1.5));
    const parallaxX = Math.max(-3.0, Math.min(3.0, (localDx / dist) * 2.8));
    const parallaxY = Math.max(-2.0, Math.min(2.0, (dy / dist) * 1.8));
    launcher.style.setProperty('--head-rot', `${headDeg.toFixed(1)}deg`);
    launcher.style.setProperty('--pupil-x', `${px.toFixed(2)}px`);
    launcher.style.setProperty('--pupil-y', `${py.toFixed(2)}px`);
    launcher.style.setProperty('--px', `${parallaxX.toFixed(2)}px`);
    launcher.style.setProperty('--py', `${parallaxY.toFixed(2)}px`);
    if (dilate) {
      launcher.style.setProperty('--pupil-scale-x', '1.54');
      launcher.style.setProperty('--pupil-scale-y', '1.28');
    } else {
      launcher.style.removeProperty('--pupil-scale-x');
      launcher.style.removeProperty('--pupil-scale-y');
    }
  }

  function resetHeadAim() {
    if (!launcher) return;
    launcher.style.setProperty('--head-rot', '0deg');
    launcher.style.setProperty('--pupil-x', '0px');
    launcher.style.setProperty('--pupil-y', '0px');
    launcher.style.setProperty('--px', '0px');
    launcher.style.setProperty('--py', '0px');
    launcher.style.removeProperty('--pupil-scale-x');
    launcher.style.removeProperty('--pupil-scale-y');
  }
  let behavior: CatBehavior = 'idle';
  let stateTimer = 0.85;
  let isHovered = false;
  let hoverPurrTimer: number | null = null;
  let isHappy = false;
  let isDragging = false;
  let didDrag = false;
  let emoteTimer: number | null = null;
  let landTimer: number | null = null;
  let flipTimer: number | null = null;
  let startPtr = { x: 0, y: 0 };
  let startPos = { x: 0, y: 0 };
  let lastTs = 0;
  let rafHandle = 0;

  function setCatTilt(deg: number) {
    if (!launcher) return;
    const clamped = Math.max(-18, Math.min(18, Math.round(deg)));
    launcher.style.setProperty('--cat-tilt', `${clamped}deg`);
  }

  function updateRoamBtnUI() {
    if (!roamToggleBtn) return;
    roamToggleBtn.textContent = roamEnabled ? '🐾 ON' : '🐾 OFF';
    roamToggleBtn.setAttribute('aria-pressed', String(roamEnabled));
  }

  function showEmote(text: string, durationMs = 1900) {
    if (emoteEl) {
      emoteEl.textContent = text;
      emoteEl.classList.remove('is-visible');
      requestAnimationFrame(() => emoteEl.classList.add('is-visible'));
      if (emoteTimer) window.clearTimeout(emoteTimer);
      emoteTimer = window.setTimeout(() => emoteEl.classList.remove('is-visible'), durationMs);
    }
    const now = performance.now();
    if (text && (text !== lastEmoteLogText || now - lastEmoteLogTs > 3200)) {
      lastEmoteLogText = text;
      lastEmoteLogTs = now;
      pushFeedback('cat', text, behavior);
    }
  }

  function triggerLandSquash() {
    if (!launcher) return;
    setCatTilt(0);
    launcher.classList.remove('cat-flip', 'cat-land');
    requestAnimationFrame(() => launcher.classList.add('cat-land'));
    if (landTimer) window.clearTimeout(landTimer);
    landTimer = window.setTimeout(() => launcher.classList.remove('cat-land'), 290);
  }

  function triggerMidAirFlip() {
    if (!launcher || flipTriggered) return;
    flipTriggered = true;
    launcher.classList.remove('cat-flip');
    requestAnimationFrame(() => launcher.classList.add('cat-flip'));
    showEmote(Math.random() < 0.5 ? '*cat flip!*' : '*9 lives!*', 1100);
    if (flipTimer) window.clearTimeout(flipTimer);
    flipTimer = window.setTimeout(() => launcher.classList.remove('cat-flip'), 500);
  }

  function applyCatClasses() {
    if (!launcher) return;
    const active = !isHovered && !isDragging && (!_isWindowOpen() || isChatArenaActive());
    const moving = active && roamEnabled;
    const isClimbingAscend = moving && behavior === 'climb' && climbPhase === 'ascend';
    const isClimbingApproach = moving && behavior === 'climb' && climbPhase === 'approach';
    const isSprinting = moving && (behavior === 'sprint_attack' || behavior === 'chase_laser');
    const isChasing = moving && (behavior === 'chase_mouse' || behavior === 'yarn_play');

    const useBack = active && (isClimbingAscend || behavior === 'back_sit');
    const use3Q =
      !useBack &&
      active &&
      (behavior === 'predator_stare' ||
        behavior === 'butt_wiggle' ||
        behavior === 'stalk' ||
        behavior === 'crouch' ||
        behavior === 'jump_prepare' ||
        behavior === 'sniff_inspect' ||
        behavior === 'jump_cursor_try' ||
        behavior === 'jump_cursor_catch' ||
        (behavior === 'yarn_play' && useDiagonal3Q));
    const useSide =
      !useBack &&
      !use3Q &&
      active &&
      (behavior === 'walk' ||
        behavior === 'go_station' ||
        behavior === 'zoomie' ||
        behavior === 'sprint_attack' ||
        behavior === 'chase_mouse' ||
        behavior === 'chase_laser' ||
        behavior === 'chase_yarn_toy' ||
        behavior === 'chase_feather' ||
        behavior === 'yarn_play' ||
        behavior === 'stair_step' ||
        behavior === 'pounce' ||
        behavior === 'jump_ledge' ||
        behavior === 'hop_down' ||
        behavior === 'stretch' ||
        behavior === 'arch' ||
        behavior === 'startle' ||
        behavior === 'crab_walk' ||
        behavior === 'greebles' ||
        behavior === 'tightrope' ||
        isClimbingApproach);

    launcher.classList.toggle('cat-airborne', !onGround);
    launcher.classList.toggle('cat-side', useSide);
    launcher.classList.toggle('cat-3q', use3Q);
    launcher.classList.toggle('cat-back', useBack);
    launcher.classList.toggle('cat-climbing', isClimbingAscend);
    launcher.classList.toggle('cat-walking', moving && (((behavior === 'walk' || behavior === 'go_station') && onGround) || isClimbingApproach));
    launcher.classList.toggle('cat-sprint', isSprinting && onGround);
    launcher.classList.toggle('cat-stare', active && behavior === 'predator_stare');
    launcher.classList.toggle('cat-zoomie', moving && !isSprinting && (((behavior === 'zoomie' || behavior === 'chase_yarn_toy') && onGround) || isChasing));
    launcher.classList.toggle('cat-stalk', moving && behavior === 'stalk' && onGround);
    launcher.classList.toggle('cat-crouch', active && (behavior === 'crouch' || behavior === 'jump_prepare'));
    launcher.classList.toggle('cat-pounce', active && (behavior === 'pounce' || behavior === 'jump_cursor_try' || behavior === 'jump_cursor_catch'));
    launcher.classList.toggle('cat-tail-chase', active && behavior === 'tail_chase');
    launcher.classList.toggle('cat-scratch', active && behavior === 'scratch_post');
    launcher.classList.toggle('cat-sniff', active && behavior === 'sniff_inspect');
    launcher.classList.toggle('cat-startle', active && behavior === 'startle');
    launcher.classList.toggle('cat-blep', active && behavior === 'blep');
    launcher.classList.toggle('cat-thinking', active && behavior === 'thinking');
    launcher.classList.toggle('cat-show-beans', active && behavior === 'show_beans');
    launcher.classList.toggle('cat-screen-tap', active && behavior === 'screen_tap');
    launcher.classList.toggle('cat-airplane-ears', active && behavior === 'airplane_ears');
    launcher.classList.toggle('cat-radar-ears', active && behavior === 'radar_ears');
    launcher.classList.toggle('cat-yawn', active && behavior === 'yawn');
    launcher.classList.toggle('cat-lip-lick', active && behavior === 'lip_lick');
    launcher.classList.toggle('cat-ekekek', active && behavior === 'ekekek');
    launcher.classList.toggle('cat-head-shake', active && behavior === 'head_shake');
    launcher.classList.toggle('cat-chin-rub', active && behavior === 'chin_rub');
    launcher.classList.toggle('cat-sneeze', active && behavior === 'sneeze');
    launcher.classList.toggle('cat-spready-toes', active && behavior === 'spready_toes');
    launcher.classList.toggle('cat-belly-trap', active && behavior === 'belly_trap');
    launcher.classList.toggle('cat-bunny-kick', active && behavior === 'bunny_kick');
    launcher.classList.toggle('cat-slow-poke', active && behavior === 'slow_poke');
    launcher.classList.toggle('cat-knock-off', active && behavior === 'knock_off');
    launcher.classList.toggle('cat-air-biscuits', active && behavior === 'air_biscuits');
    launcher.classList.toggle('cat-ear-wash', active && behavior === 'ear_wash');
    launcher.classList.toggle('cat-sit-cursor', active && behavior === 'sit_on_cursor');
    launcher.classList.toggle('cat-box-sit', active && behavior === 'box_trap' && propsSim.box.occupied);
    launcher.classList.toggle('cat-tail-dangle', active && behavior === 'tail_dangle');
    launcher.classList.toggle('cat-liquid', active && behavior === 'liquid_cat');
    launcher.classList.toggle('cat-tightrope', active && behavior === 'tightrope');
    launcher.classList.toggle('cat-curtain-peek', active && behavior === 'curtain_peek');
    launcher.classList.toggle('cat-scroll-ride', active && behavior === 'scroll_ride');
    launcher.classList.toggle('cat-greebles', active && behavior === 'greebles');
    launcher.classList.toggle('cat-crab-walk', active && behavior === 'crab_walk');
    launcher.classList.toggle('cat-croissant', active && behavior === 'croissant_nap');
    launcher.classList.toggle('cat-reading-buddy', active && behavior === 'reading_buddy');
    launcher.classList.toggle('cat-slow-blink', active && behavior === 'slow_blink');
    launcher.classList.toggle('cat-headbonk', active && behavior === 'headbonk');
    launcher.classList.toggle('cat-hind-scratch', active && behavior === 'hind_scratch');
    launcher.classList.toggle('cat-paw-shake', active && behavior === 'paw_shake');
    launcher.classList.toggle('cat-butt-wiggle', active && behavior === 'butt_wiggle');
    launcher.classList.toggle('cat-side-flop', active && behavior === 'side_flop');
    launcher.classList.toggle('cat-external-care', careMode === 'objects');
    launcher.classList.toggle('cat-catnip', active && behavior === 'catnip_rush');
    launcher.classList.toggle('cat-zoomie', moving && !isSprinting && (((behavior === 'zoomie' || behavior === 'chase_yarn_toy' || behavior === 'chase_feather' || behavior === 'crab_walk') && onGround) || isChasing));
    launcher.classList.toggle('cat-cling', !isDragging && !_isWindowOpen() && behavior === 'cling_cursor');
    launcher.classList.toggle('cat-peek', active && behavior === 'peek_hide' && onGround);
    launcher.classList.toggle('cat-eating', active && behavior === 'eat');
    launcher.classList.toggle('cat-drinking', active && behavior === 'drink');
    launcher.classList.toggle('cat-litter', active && behavior === 'use_litter');
    launcher.classList.toggle('cat-mad', false);
    launcher.classList.toggle('cat-airplane-ears', active && (behavior === 'airplane_ears' || behavior === 'mad_demand'));
    launcher.classList.toggle('cat-stretch', active && behavior === 'stretch');
    launcher.classList.toggle('cat-arch', active && (behavior === 'arch' || behavior === 'startle'));
    launcher.classList.toggle('cat-puff', active && (behavior === 'puff' || behavior === 'startle' || behavior === 'mad_demand'));
    launcher.classList.toggle('cat-hiss', active && (behavior === 'hiss' || behavior === 'mad_demand'));
    launcher.classList.toggle('cat-knead', active && behavior === 'knead');
    launcher.classList.toggle('cat-groom', active && behavior === 'groom');
    launcher.classList.toggle('cat-spin', active && behavior === 'spin');
    launcher.classList.toggle('cat-loaf', active && behavior === 'loaf');
    launcher.classList.toggle('cat-lucky', active && behavior === 'lucky');
    launcher.classList.toggle('cat-sleeping', active && (behavior === 'nap' || behavior === 'sunbeam_nap'));
    launcher.classList.toggle('cat-sunbeam', active && behavior === 'sunbeam_nap');
    launcher.classList.toggle('cat-yarn-play', active && behavior === 'yarn_play');
    launcher.classList.toggle('cat-happy', isHappy && !isDragging);
    syncEnergyUI(true);
  }

  // Pure GPU Transform + 2.5D Height-Responsive Contact Shadow — ZERO layout reflow & dirty-checked!
  let lastTransformStr = '';
  let lastShadowScaleStr = '';
  let lastShadowOpacityStr = '';
  let lastBreathStr = '';
  let lastTailStr = '';
  let lastEarStr = '';
  let lastBlinkFlag = false;
  let secondaryMotionAccum = 0;

  function renderCatPosition(alpha = 1, cachedSurfaces?: Ledge[]) {
    if (!launcher) return;
    const b = catBounds();
    catX = Math.max(b.minX, Math.min(b.maxX, catX));
    catY = Math.max(b.minY, Math.min(b.maxY, catY));
    body.x = catX;
    body.y = catY;
    const renderX = Math.round(body.prevX + (body.x - body.prevX) * alpha);
    const renderY = Math.round(body.prevY + (body.y - body.prevY) * alpha);
    const tf = `translate3d(${renderX}px, ${renderY}px, 0)`;
    if (tf !== lastTransformStr) {
      lastTransformStr = tf;
      launcher.style.transform = tf;
    }

    let shadowScale = '1.00';
    let shadowOpacity = '0.26';
    if (!onGround) {
      const hAbove = kittyPhysics.heightAboveGround(body, b.maxY, cachedSurfaces ?? refreshLedges(false));
      shadowScale = Math.max(0.32, 1 - hAbove / 360).toFixed(2);
      shadowOpacity = (hAbove > 240 ? 0.04 : Math.max(0.05, 0.26 * (1 - hAbove / 280))).toFixed(2);
    }
    if (shadowScale !== lastShadowScaleStr) {
      lastShadowScaleStr = shadowScale;
      launcher.style.setProperty('--shadow-scale', shadowScale);
    }
    if (shadowOpacity !== lastShadowOpacityStr) {
      lastShadowOpacityStr = shadowOpacity;
      launcher.style.setProperty('--shadow-opacity', shadowOpacity);
    }
  }

  function currentHorizontalRange() {
    const b = catBounds();
    if (activeLedge) {
      return { minX: Math.max(b.minX, activeLedge.left), maxX: Math.min(b.maxX, activeLedge.right) };
    }
    return { minX: b.minX, maxX: b.maxX };
  }

  function pickFloorWaypoint(minDist: number) {
    const r = currentHorizontalRange();
    const span = Math.max(1, r.maxX - r.minX);
    let nx = r.minX + Math.random() * span;
    for (let i = 0; i < 6; i++) {
      const cx = r.minX + Math.random() * span;
      if (Math.abs(cx - catX) >= Math.min(minDist, span * 0.55)) {
        nx = cx;
        break;
      }
    }
    targetX = nx;
  }

  function prepareValidatedJump(plan: JumpPlan, nextBehavior: CatBehavior, emote?: string) {
    pendingJump = plan;
    pendingJumpTargetBehavior = nextBehavior;
    allowDropThroughId = activeLedge && plan.destY > catY + 12 ? activeLedge.id : null;
    behavior = 'jump_prepare';
    stateTimer = 0.26;
    vx = 0;
    body.vx = 0;
    launcher?.classList.toggle('cat-facing-left', plan.vx < 0);
    aimHeadAt(plan.destX + catW * 0.5, plan.destY + catH * 0.5, true);
    if (emote) showEmote(emote, 1100);
    applyCatClasses();
  }

  function executePendingJump() {
    if (!pendingJump) {
      behavior = 'idle';
      stateTimer = 1.0;
      applyCatClasses();
      return;
    }
    const plan = pendingJump;
    pendingJump = null;
    syncBodyFromLegacy();
    kittyPhysics.launch(body, plan);
    syncLegacyFromBody();
    activeLedge = plan.target;
    flipTriggered = false;
    behavior = pendingJumpTargetBehavior;
    stateTimer = plan.flightTime + 0.35;
    launcher?.classList.toggle('cat-facing-left', plan.vx < 0);
    resetHeadAim();
    applyCatClasses();
  }

  let yarnBrushTimer = 0;
  let yarnPerchNodeId: string | null = null;
  let yarnPerchTimer = 0;
  let yarnJumpTargetNodeId: string | null = null;
  let yarnSubAction: 'approach' | 'perch' | 'jump_node' = 'approach';

  function pickNextYarnTarget(): boolean {
    const kg = (window as any).__kgYarn;
    if (!kg?.isEnabled?.()) return false;
    const platforms = kg.getNodePlatforms?.() || [];
    const reachable = platforms.length ? platforms : (kg.getReachableTargets?.(floorY() + catH, 320) || kg.getVisibleNodes?.() || []);
    if (!reachable.length) return false;
    const pool = reachable.filter((n: any) => n.id !== yarnTargetId && n.id !== yarnPerchNodeId);
    const pickPool = pool.length ? pool : reachable;
    const topSlice = pickPool.slice(0, Math.min(10, pickPool.length));
    const pick = topSlice[Math.floor(Math.random() * topSlice.length)];
    yarnTargetId = pick.id;
    yarnTargetX = pick.vpX - catW / 2;
    yarnTargetY = pick.vpY - (pick.r || 8) - catH + 6;
    return true;
  }

  function releaseClingWithFlip(throwVx = 0) {
    if (behavior !== 'cling_cursor') return;
    clingCooldownUntil = performance.now() + 7000;
    activeLedge = null;
    onGround = false;
    fallStartY = catY;
    flipTriggered = false;
    vx = Math.max(-220, Math.min(220, throwVx));
    vy = -110;
    behavior = 'hop_down';
    stateTimer = 1.4;
    setCatTilt(0);
    if (floorY() - catY >= 105) {
      triggerMidAirFlip();
      showEmote(Math.random() < 0.5 ? '*shaken off! flip!*' : '*whoa!~ 9 lives!*', 1400);
    } else {
      showEmote('*whoa! let go!*', 1200);
    }
    applyCatClasses();
  }

  // True Real-DOM Occlusion: tuck Noir behind a single opaque card/cell/image/button (.cat-occluder-front z-18 vs #fa-launcher z-12)
  let promotedOccluderEl: HTMLElement | null = null;
  let peekSide: 'top' | 'left' | 'right' = 'top';
  const onOccluderInteract = () => {
    setHiddenBehindSurface(null);
  };
  function setHiddenBehindSurface(surface: PlaygroundSurface | null, side: 'top' | 'left' | 'right' = 'top') {
    if (promotedOccluderEl) {
      try {
        promotedOccluderEl.classList?.remove('cat-occluder-front');
        if (typeof promotedOccluderEl.removeEventListener === 'function') {
          promotedOccluderEl.removeEventListener('pointerdown', onOccluderInteract);
        }
      } catch {}
      promotedOccluderEl = null;
    }
    peekSide = side;
    if (!surface || !surface.hideable || !surface.el) {
      body.z = 0;
      launcher?.classList.remove('cat-behind-surface', 'cat-peek-side');
      return;
    }
    let canPromote = false;
    try {
      const inDoc = typeof document !== 'undefined' && document.body && typeof document.body.contains === 'function'
        ? document.body.contains(surface.el)
        : false;
      const openDetails = typeof surface.el.querySelector === 'function' ? surface.el.querySelector('details[open]') : null;
      if (inDoc && !openDetails) {
        const cs = typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
          ? window.getComputedStyle(surface.el)
          : null;
        const pos = cs?.position || 'static';
        const zi = cs?.zIndex || 'auto';
        const ziNum = zi === 'auto' ? 0 : Number(zi);
        if ((pos === 'static' || pos === 'relative') && (!Number.isFinite(ziNum) || ziNum < 18)) {
          surface.el.classList?.add('cat-occluder-front');
          promotedOccluderEl = surface.el;
          if (typeof surface.el.addEventListener === 'function') {
            surface.el.addEventListener('pointerdown', onOccluderInteract, { once: true });
          }
          canPromote = true;
        } else if (Number.isFinite(ziNum) && ziNum >= 18) {
          canPromote = true;
        }
      }
    } catch {}
    if (canPromote) {
      body.z = -1;
      launcher?.classList.add('cat-behind-surface');
      launcher?.classList.toggle('cat-peek-side', side !== 'top');
    } else {
      body.z = 0;
      launcher?.classList.remove('cat-behind-surface', 'cat-peek-side');
    }
  }

  function applyPeekPosition(surface: PlaygroundSurface, side: 'top' | 'left' | 'right') {
    if (side === 'left' && surface.rawLeft >= catW * 0.42) {
      catX = Math.max(4, surface.rawLeft - Math.round(catW * 0.56));
      catY = Math.max(66, Math.min(floorY() - 8, surface.top + Math.min(28, Math.max(4, surface.height * 0.25))));
      launcher?.classList.add('cat-facing-left');
    } else if (side === 'right' && window.innerWidth - surface.rawRight >= catW * 0.42) {
      catX = Math.min(window.innerWidth - catW - 4, surface.rawRight - Math.round(catW * 0.44));
      catY = Math.max(66, Math.min(floorY() - 8, surface.top + Math.min(28, Math.max(4, surface.height * 0.25))));
      launcher?.classList.remove('cat-facing-left');
    } else {
      peekSide = 'top';
      catY = Math.max(66, surface.top - Math.round(catH * 0.44));
    }
    body.x = catX;
    body.y = catY;
  }

  function startBehavior(nextRaw: CatBehavior | string, fromAuto = false) {
    if (!launcher) return;
    const actionObj = actionRegistry.get(String(nextRaw));
    const next = (actionObj?.basePose || nextRaw) as CatBehavior;
    activeActionId = actionObj ? actionObj.id : next;
    if (!fromAuto && next !== 'idle' && next !== 'jump_prepare' && next !== 'go_station') {
      testBehavior = activeActionId;
    }
    launcher.classList.remove('cat-head-tilt', 'cat-curious', 'cat-flip');
    setCatTilt(0);
    isHappy = false;
    if (next !== 'peek_hide') {
      setHiddenBehindSurface(null);
    }
    if (next !== 'yarn_play') {
      yarnPerchNodeId = null;
      yarnJumpTargetNodeId = null;
      yarnSubAction = 'approach';
    }
    behavior = next;

    if (next === 'cling_cursor') {
      activeLedge = null;
      climbTarget = null;
      stairQueue = [];
      onGround = true; // Held cleanly by cursor
      vx = 0; vy = 0;
      shakeCount = 0;
      shakeDist = 0;
      lastShakeDir = 0;
      shakeWindowStart = performance.now();
      lastClingMouseX = mouseX;
      stateTimer = 9.0; // Drops naturally after ~9s or immediately when shaken!
      showEmote('*gotcha! shake to drop!*', 2300);
    } else if (next === 'jump_cursor_try') {
      cursorJumpCooldownUntil = performance.now() + 2600;
      onGround = false;
      fallStartY = catY;
      flipTriggered = false;
      const dx = (mouseX - catW / 2) - catX;
      vx = Math.max(-160, Math.min(160, dx * 1.4));
      vy = -445; // Big earnest jump trial, falls slightly short of high cursor!
      stateTimer = 1.0;
      launcher.classList.toggle('cat-facing-left', dx < 0);
      showEmote(Math.random() < 0.5 ? '*almost! too high!*' : '*jump try!*', 1300);
    } else if (next === 'jump_cursor_catch') {
      cursorJumpCooldownUntil = performance.now() + 2400;
      activeLedge = null;
      onGround = false;
      fallStartY = catY;
      flipTriggered = false;
      const dx = (mouseX - catW / 2) - catX;
      const rise = Math.max(55, Math.min(200, (catY + catH * 0.25) - mouseY + 34));
      vy = -Math.sqrt(2 * GRAVITY * rise);
      vx = Math.max(-220, Math.min(220, dx * 2.2));
      stateTimer = 1.0;
      launcher.classList.toggle('cat-facing-left', dx < 0);
      showEmote('*leaps for cursor!*', 1100);
    } else if (next === 'peek_hide') {
      syncBodyFromLegacy();
      const surfaces = refreshLedges(true);
      const route =
        navSystem.planPlatformHop(body, surfaces, { preferHideable: true }) ||
        navSystem.planPlatformHop(body, surfaces, { preferSemantic: 'image' }) ||
        navSystem.planPlatformHop(body, surfaces, { preferKind: 'resting_spot' }) ||
        navSystem.planPlatformHop(body, surfaces);
      if (!route || !route.length) {
        // If already next to a hideable surface on viewport, duck directly behind it!
        const nearby = surfaces.find((s) => s.hideable && Math.abs(s.top - catY) < 220);
        if (nearby) {
          activeLedge = nearby;
          const side: 'top' | 'left' | 'right' =
            nearby.rawLeft >= catW * 0.5 && Math.random() < 0.35
              ? 'left'
              : window.innerWidth - nearby.rawRight >= catW * 0.5 && Math.random() < 0.35
              ? 'right'
              : 'top';
          behavior = 'peek_hide';
          onGround = true;
          applyPeekPosition(nearby, side);
          setHiddenBehindSurface(nearby, peekSide);
          stateTimer = 4.2;
          showEmote('*peeking behind… 👀*', 1800);
          applyCatClasses();
          return;
        }
        startBehavior('loaf');
        return;
      }
      prepareValidatedJump(route[0].plan, 'peek_hide', Math.random() < 0.5 ? '*hops to hide… 👀*' : '*shy peek!*');
      return;
    } else if (next === 'predator_stare') {
      stareTargetKind = laserActive ? 'laser' : 'mouse';
      const tx = stareTargetKind === 'laser' ? laserX : (mouseX > 0 ? mouseX : window.innerWidth * 0.5);
      const ty = stareTargetKind === 'laser' ? laserY : (mouseY > 0 ? mouseY : floorY() - 80);
      launcher.classList.toggle('cat-facing-left', tx < catX + catW / 2);
      aimHeadAt(tx, ty, true);
      stateTimer = 0.52;
      showEmote(stareTargetKind === 'laser' ? '👀 *locks onto red dot…*' : '👀 *stares… wiggle*', 900);
    } else if (next === 'sprint_attack') {
      // NEVER clear activeLedge here! Noir sprints across her current card/platform and naturally launches off the edge under gravity!
      climbTarget = null;
      stairQueue = [];
      moveSpeed = 520; // True blazing cat predator sprint!
      stateTimer = 1.6;
      const tx = mouseX > 0 ? mouseX : (catX > window.innerWidth / 2 ? 40 : window.innerWidth - 120);
      launcher.classList.toggle('cat-facing-left', tx < catX + catW / 2);
      showEmote(Math.random() < 0.5 ? '⚡ *SPRINT ATTACK!*' : '*NYOOM!!*', 1100);
    } else if (next === 'chase_laser') {
      // Keep activeLedge so Noir runs along elevated cards and falls naturally with gravity when chasing the laser off-edge!
      climbTarget = null;
      stairQueue = [];
      moveSpeed = 510; // Blazing predator sprint after red laser!
      stateTimer = 8.0;
      launcher.classList.add('cat-curious');
      showEmote(Math.random() < 0.5 ? '🔴 *RED DOT!!*' : '*MUST CATCH!*', 1300);
    } else if (next === 'go_station') {
      // NEVER teleport catY = floorY()! If elevated on a card, physically hop down with gravity first!
      if (activeLedge || catY < floorY() - 18) {
        startBehavior('hop_down');
        return;
      }
      moveSpeed = 165;
      const needKind =
        careTargetGoal === 'eat'
          ? 'food'
          : careTargetGoal === 'drink'
            ? 'water'
            : careTargetGoal === 'use_litter'
              ? 'litter'
              : careTargetGoal === 'nap'
                ? 'bed'
                : (madReason || 'food');
      targetX = stationGoalX(needKind);
      stateTimer = 6.0;
    } else if (next === 'use_litter') {
      resetHeadAim();
      if (careMode === 'objects') {
        if (!litterBoxObj.isActive()) {
          showEmote('🪣 Place Litter Box first!', 2400);
          narrate('🪣 Place the Litter Box object so Noir has a region to use!', 'idle');
          startBehavior('idle');
          return;
        }
        if (care.litter <= 18) {
          madReason = 'litter';
          careTargetGoal = 'mad_demand';
          startBehavior(Math.abs(catX - stationGoalX('litter')) > 42 && !isChatArenaActive() ? 'go_station' : 'mad_demand');
          return;
        }
        if (!isChatArenaActive() && (activeLedge || catY < floorY() - 18 || Math.abs(catX - stationGoalX('litter')) > 48)) {
          careTargetGoal = 'use_litter';
          startBehavior(activeLedge || catY < floorY() - 18 ? 'hop_down' : 'go_station');
          return;
        }
      }
      stateTimer = 3.2;
      showEmote('*dig dig~ 🪣*', 2200);
    } else if (next === 'mad_demand') {
      resetHeadAim();
      madReason = checkCareEmergency() || madReason || 'food';
      stateTimer = 4.4;
      const madTexts: Record<string, string[]> = {
        food: ['💢 FOOD EMPTY!!', 'HSSS! REFILL FOOD! 🐟', '💢 STARVING!!'],
        water: ['💢 WATER EMPTY!!', 'HSSS! NEED WATER! 💧', '💢 THIRSTY!!'],
        litter: ['💢 CLEAN LITTER!!', 'HSSS! SCOOP BOX! 🪣', '💢 STINKY!!'],
      };
      const pool = madTexts[madReason];
      showEmote(pool[Math.floor(Math.random() * pool.length)], 3200);
    } else if (next === 'eat') {
      resetHeadAim();
      if (careMode === 'objects') {
        if (!foodBowlObj.isActive()) {
          showEmote('🐟 Place Food Bowl first!', 2400);
          narrate('🐟 Place the Food Bowl object so Noir has a place to eat!', 'idle');
          startBehavior('idle');
          return;
        }
        if (care.food <= 10) {
          madReason = 'food';
          careTargetGoal = 'mad_demand';
          startBehavior(Math.abs(catX - stationGoalX('food')) > 42 && !isChatArenaActive() ? 'go_station' : 'mad_demand');
          return;
        }
        if (!isChatArenaActive() && (activeLedge || catY < floorY() - 18 || Math.abs(catX - stationGoalX('food')) > 48)) {
          careTargetGoal = 'eat';
          startBehavior(activeLedge || catY < floorY() - 18 ? 'hop_down' : 'go_station');
          return;
        }
      }
      stateTimer = 4.2;
      const emotes = ['*nom nom* 🐟', '*crunch crunch~*', 'yummy! +⚡'];
      showEmote(emotes[Math.floor(Math.random() * emotes.length)], 2500);
    } else if (next === 'drink') {
      resetHeadAim();
      if (careMode === 'objects') {
        if (!waterDishObj.isActive()) {
          showEmote('🥛 Place Water/Milk Dish first!', 2400);
          narrate('🥛 Place the Water / Milk Dish object so Noir can drink!', 'idle');
          startBehavior('idle');
          return;
        }
        if (care.water <= 10) {
          madReason = 'water';
          careTargetGoal = 'mad_demand';
          startBehavior(Math.abs(catX - stationGoalX('water')) > 42 && !isChatArenaActive() ? 'go_station' : 'mad_demand');
          return;
        }
        if (!isChatArenaActive() && (activeLedge || catY < floorY() - 18 || Math.abs(catX - stationGoalX('water')) > 48)) {
          careTargetGoal = 'drink';
          startBehavior(activeLedge || catY < floorY() - 18 ? 'hop_down' : 'go_station');
          return;
        }
      }
      stateTimer = 3.8;
      const emotes = waterDishObj.liquidKind === 'milk'
        ? ['*lap lap* 🥛', '*creamy milk~*', 'yummy milk! +⚡']
        : ['*sip sip* 💧', '*lap lap~*', 'refreshing! +⚡'];
      showEmote(emotes[Math.floor(Math.random() * emotes.length)], 2300);
    } else if (next === 'yarn_play') {
      if (!pickNextYarnTarget()) {
        startBehavior('walk');
        return;
      }
      // Never teleport off an elevated card when starting yarn play
      climbTarget = null;
      stairQueue = [];
      yarnPerchNodeId = null;
      yarnJumpTargetNodeId = null;
      yarnSubAction = 'approach';
      yarnPerchTimer = 0;
      moveSpeed = 240 + Math.random() * 65;
      yarnSwatsLeft = 5 + Math.floor(Math.random() * 5);
      yarnSwatCooldown = 0;
      yarnBrushTimer = 0;
      stateTimer = 14;
      showEmote(Math.random() < 0.5 ? '🧶 *pounce graph!*' : '🧶 *play time!*', 1400);
    } else if (next === 'stair_step') {
      syncBodyFromLegacy();
      const surfaces = refreshLedges(true);
      const goingDown = activeLedge !== null && catY < floorY() - 120;
      const route = navSystem.planPlatformHop(body, surfaces, {
        direction: goingDown ? 'down' : 'up',
        preferSignatures: kittyBrain.memory.favoriteSpots,
      });
      if (!route || !route.length) {
        startBehavior(goingDown ? 'hop_down' : 'walk');
        return;
      }
      stairQueue = route.slice(1).map((r) => r.surface);
      prepareValidatedJump(route[0].plan, 'stair_step', goingDown ? '*step down~*' : '*stairway! ♪*');
      return;
    } else if (next === 'walk') {
      moveSpeed = 72 + Math.random() * 26;
      stateTimer = 2.6 + Math.random() * 2.4;
      pickFloorWaypoint(140);
    } else if (next === 'zoomie') {
      moveSpeed = 215 + Math.random() * 65;
      stateTimer = 1.4 + Math.random() * 0.9;
      pickFloorWaypoint(Math.min(360, window.innerWidth * 0.55));
      showEmote(Math.random() < 0.5 ? 'nyoom!' : 'zoomies!', 1300);
    } else if (next === 'chase_mouse') {
      moveSpeed = 220;
      stateTimer = 2.0;
      const now = performance.now();
      if (now - lastChaseEmoteTs > 3500) {
        lastChaseEmoteTs = now;
        showEmote(Math.random() < 0.5 ? '*chases cursor!*' : 'mrrp! *chase!*', 1200);
      }
    } else if (next === 'stalk') {
      moveSpeed = 32 + Math.random() * 14;
      stateTimer = 2.4 + Math.random() * 1.6;
      pickFloorWaypoint(110);
      showEmote(Math.random() < 0.5 ? '*stalking…*' : 'shhh~', 1700);
    } else if (next === 'crouch') {
      stateTimer = 0.75;
      const r = currentHorizontalRange();
      const dir = catX > (r.minX + r.maxX) / 2 ? -1 : 1;
      const dist = 85 + Math.random() * 85;
      targetX = Math.max(r.minX, Math.min(r.maxX, catX + dir * dist));
      launcher.classList.toggle('cat-facing-left', targetX < catX);
      showEmote('*wiggle wiggle*', 900);
    } else if (next === 'pounce') {
      onGround = false;
      fallStartY = catY;
      flipTriggered = false;
      const dx = targetX - catX;
      vx = Math.max(-280, Math.min(280, dx * 2.1));
      vy = -360;
      stateTimer = 0.75;
      launcher.classList.toggle('cat-facing-left', vx < 0);
      showEmote(Math.random() < 0.5 ? 'pounce!' : 'gotcha!', 1100);
    } else if (next === 'climb') {
      const habitats = refreshLedges(true).filter((l) => l.standY < catY - 28 && l.standY > catY - 260);
      if (!habitats.length) { startBehavior('walk'); return; }
      habitats.sort((a, b) => {
        const wa = a.semantic === 'image' ? 0 : a.semantic === 'text' ? 1 : 2;
        const wb = b.semantic === 'image' ? 0 : b.semantic === 'text' ? 1 : 2;
        return wa - wb + (Math.random() - 0.5) * 1.4;
      });
      const chosen = habitats[0];
      climbTarget = chosen;
      climbPhase = 'approach';
      climbEdgeX = Math.abs(catX - chosen.left) <= Math.abs(catX - chosen.right) ? chosen.left : chosen.right;
      moveSpeed = 95;
      stateTimer = 6.5;
      showEmote(chosen.semantic === 'image' ? '*climbs photo!*' : chosen.semantic === 'text' ? '*climbs text!*' : '*climb climb*', 1500);
    } else if (next === 'back_sit') {
      stateTimer = 2.6;
      showEmote(activeLedge?.semantic === 'text' ? '*reading…*' : activeLedge?.semantic === 'image' ? '*admiring pic*' : '*looking around*', 1900);
    } else if (next === 'lucky') {
      stateTimer = 3.8;
      const emotes = ['招財~ 💰', 'lucky paw! ✨', '$$$ purr~'];
      showEmote(emotes[Math.floor(Math.random() * emotes.length)], 2600);
    } else if (next === 'jump_ledge') {
      syncBodyFromLegacy();
      const surfaces = refreshLedges(true);
      const route = navSystem.planPlatformHop(body, surfaces, {
        preferSignatures: kittyBrain.memory.favoriteSpots,
      });
      if (!route || !route.length) {
        startBehavior('walk');
        return;
      }
      const chosen = route[0].surface;
      const em = chosen.semantic === 'text' ? '*hops on text!*' : chosen.semantic === 'image' ? '*hops on pic!*' : '*boing!*';
      prepareValidatedJump(route[0].plan, 'jump_ledge', em);
      return;
    } else if (next === 'hop_down') {
      syncBodyFromLegacy();
      const surfaces = refreshLedges(true);
      const plan = navSystem.planDropDown(body, floorY(), surfaces);
      allowDropThroughId = activeLedge ? activeLedge.id : null;
      kittyPhysics.launch(body, plan);
      syncLegacyFromBody();
      flipTriggered = false;
      const dropDist = plan.destY - fallStartY;
      launcher.classList.toggle('cat-facing-left', plan.vx < 0);
      stateTimer = plan.flightTime + 0.4;
      if (dropDist > 120) {
        triggerMidAirFlip();
      } else {
        showEmote('*hop*', 900);
      }
    } else if (next === 'stretch') {
      stateTimer = 2.2;
      showEmote('*biiig stretch*', 1900);
    } else if (next === 'arch') {
      stateTimer = 2.1;
      showEmote('*arch back!*', 1800);
    } else if (next === 'puff') {
      stateTimer = 1.8;
      showEmote(Math.random() < 0.5 ? '*POOF!*' : '?! *puffed*', 1700);
    } else if (next === 'hiss') {
      stateTimer = 1.9;
      showEmote(Math.random() < 0.5 ? 'hsss!' : 'fshhh!', 1800);
    } else if (next === 'knead') {
      stateTimer = 3.0;
      showEmote(Math.random() < 0.5 ? '*making biscuits*' : 'knead~ ♥', 2300);
    } else if (next === 'groom') {
      stateTimer = 2.7;
      showEmote(Math.random() < 0.5 ? '*lick lick*' : 'clean~', 1900);
    } else if (next === 'tail_chase') {
      stateTimer = 2.6 + Math.random() * 0.9;
      vx = 0;
      body.vx = 0;
      soundTactile.playChirp();
      showEmote(Math.random() < 0.5 ? '🌀 *chases own tail!*' : '*almost got it! 🌀*', 2000);
    } else if (next === 'blep') {
      stateTimer = 3.6 + Math.random() * 1.4;
      vx = 0;
      body.vx = 0;
      showEmote(Math.random() < 0.5 ? '😛 *blep…*' : '*forgot tongue out~* 😛', 2400);
    } else if (next === 'thinking') {
      stateTimer = 3.8 + Math.random() * 1.4;
      vx = 0;
      body.vx = 0;
      showEmote(Math.random() < 0.5 ? '💭 *hmm… thinking…*' : '💭 *pondering…*', 2600);
    } else if (next === 'show_beans') {
      stateTimer = 3.2 + Math.random() * 1.0;
      vx = 0;
      body.vx = 0;
      soundTactile.playChirp();
      showEmote(Math.random() < 0.5 ? '🐾 *pink toe beans!*' : '*behold the beans~* 🐾', 2300);
    } else if (next === 'screen_tap') {
      stateTimer = 3.0 + Math.random() * 0.9;
      vx = 0;
      body.vx = 0;
      soundTactile.playChirp();
      showEmote(Math.random() < 0.5 ? '🪟 *tap tap glass!*' : '*let me out~* 🐾', 2200);
    } else if (next === 'airplane_ears') {
      stateTimer = 3.0 + Math.random() * 1.0;
      vx = 0;
      body.vx = 0;
      showEmote(Math.random() < 0.5 ? '✈️ *airplane ears!*' : '*mildly judging you…*', 2200);
    } else if (next === 'radar_ears') {
      stateTimer = 3.1 + Math.random() * 0.9;
      vx = 0; body.vx = 0;
      showEmote(Math.random() < 0.5 ? '📡 *radar ears…*' : '*hears snack bag?*', 2200);
    } else if (next === 'yawn') {
      stateTimer = 2.6;
      vx = 0; body.vx = 0;
      showEmote(Math.random() < 0.5 ? '🥱 *biiig fang yawn~*' : '*yaaaawn…*', 2100);
    } else if (next === 'lip_lick') {
      stateTimer = 2.2;
      vx = 0; body.vx = 0;
      showEmote('😋 *mlem mlem~*', 1700);
    } else if (next === 'ekekek') {
      stateTimer = 2.8;
      vx = 0; body.vx = 0;
      aimHeadAt(mouseX > 0 ? mouseX : window.innerWidth * 0.5, Math.max(70, catY - 120), true);
      soundTactile.playChirp();
      showEmote(Math.random() < 0.5 ? '🗣️ *ekekekek!*' : '*chatter chatter!*', 2200);
    } else if (next === 'head_shake') {
      stateTimer = 1.4;
      vx = 0; body.vx = 0;
      showEmote('💫 *brrrr! ear flap*', 1300);
    } else if (next === 'chin_rub') {
      stateTimer = 2.8;
      vx = 0; body.vx = 0;
      soundTactile.playPurr();
      showEmote('🥰 *marks card as mine ♥*', 2200);
    } else if (next === 'sneeze') {
      stateTimer = 1.6;
      onGround = false; body.onGround = false;
      fallStartY = catY; flipTriggered = false;
      vx = (launcher.classList.contains('cat-facing-left') ? 1 : -1) * 75;
      vy = -210;
      syncBodyFromLegacy();
      soundTactile.playChirp();
      showEmote('🤧 *ACHOO!!*', 1600);
    } else if (next === 'spready_toes') {
      stateTimer = 3.0;
      vx = 0; body.vx = 0;
      showEmote('🖐️ *spready toes!!* 🐾', 2200);
    } else if (next === 'belly_trap') {
      stateTimer = 4.5;
      vx = 0; body.vx = 0;
      showEmote('🪤 *belly up… dare to pet?*', 2600);
    } else if (next === 'bunny_kick') {
      stateTimer = 2.5;
      vx = 0; body.vx = 0;
      soundTactile.playChirp();
      showEmote('🐇 *kick kick kick!*', 2000);
    } else if (next === 'slow_poke') {
      stateTimer = 2.9;
      vx = 0; body.vx = 0;
      showEmote('👉 *suspicious poke…*', 2100);
    } else if (next === 'knock_off') {
      stateTimer = 2.6;
      vx = 0; body.vx = 0;
      const dir = launcher.classList.contains('cat-facing-left') ? -1 : 1;
      propsSim.spawnKnockedCup(catX + (dir > 0 ? catW - 6 : 6), catY + catH * 0.55, dir);
      soundTactile.playChirp();
      showEmote('☕ *stares you in the eye…* 💥', 2400);
    } else if (next === 'air_biscuits') {
      stateTimer = 3.2;
      vx = 0; body.vx = 0;
      soundTactile.playPurr();
      showEmote('🥐 *making air biscuits ♥*', 2300);
    } else if (next === 'ear_wash') {
      stateTimer = 3.1;
      vx = 0; body.vx = 0;
      showEmote('🧼 *washing behind ears~*', 2200);
    } else if (next === 'sit_on_cursor') {
      stateTimer = 3.4;
      vx = 0; body.vx = 0;
      showEmote('⌨️ *helps type: asdfghjkl;*', 2600);
    } else if (next === 'box_trap') {
      if (!propsSim.box.active) {
        toggleBoxTrap(true);
        return;
      }
      const bx = Math.max(8, Math.min(window.innerWidth - catW - 8, propsSim.box.x + (propsSim.box.width - catW) * 0.5));
      const by = Math.max(66, propsSim.box.y + propsSim.box.height - catH + 4);
      if (Math.hypot(bx - catX, by - catY) > 44) {
        syncBodyFromLegacy();
        const plan = kittyPhysics.solveJumpTrajectory(body, bx, by, null, 38);
        if (plan) {
          prepareValidatedJump(plan, 'box_trap', '📦 *IF I FITS, I SITS!*');
          return;
        }
        moveSpeed = 190;
        targetX = bx;
        stateTimer = 4.0;
      } else {
        propsSim.box.occupied = true;
        stateTimer = 6.5;
        showEmote('📦 *cozy cardboard box~ ♥*', 2800);
      }
    } else if (next === 'tail_dangle') {
      stateTimer = 4.4;
      vx = 0; body.vx = 0;
      showEmote('🐈 *tail dangling over edge~*', 2400);
    } else if (next === 'liquid_cat') {
      stateTimer = 4.2;
      vx = 0; body.vx = 0;
      showEmote('💧 *cats are liquid…*', 2400);
    } else if (next === 'tightrope') {
      moveSpeed = 48;
      stateTimer = 3.4;
      pickFloorWaypoint(120);
      showEmote('🎪 *tightrope balance…*', 2200);
    } else if (next === 'curtain_peek') {
      const b = catBounds();
      const goLeft = Math.abs(catX - b.minX) < Math.abs(catX - b.maxX);
      targetX = goLeft ? b.minX : b.maxX;
      moveSpeed = 145;
      stateTimer = 4.5;
      showEmote('🫣 *peeks around bezel…*', 2200);
    } else if (next === 'scroll_ride') {
      stateTimer = 1.6;
      showEmote('🎢 *whoa slow down!*', 1400);
    } else if (next === 'greebles') {
      moveSpeed = 240;
      stateTimer = 2.4;
      pickFloorWaypoint(200);
      soundTactile.playChirp();
      showEmote('👻 *GREEBLES?! INVISIBLE BUG!*', 2000);
    } else if (next === 'crab_walk') {
      moveSpeed = 175;
      stateTimer = 2.4;
      pickFloorWaypoint(180);
      showEmote('🦀 *spooky sideways crab hop!*', 2000);
    } else if (next === 'croissant_nap') {
      stateTimer = 6.2 + Math.random() * 2.0;
      vx = 0; body.vx = 0;
      if (activeLedge) kittyBrain.recordRestingSpot(activeLedge.signature);
      showEmote('🥐 *croissant curl zZz*', 2800);
    } else if (next === 'reading_buddy') {
      readingBuddyOn = !readingBuddyOn;
      stateTimer = 3.2;
      vx = 0; body.vx = 0;
      showEmote(readingBuddyOn ? '📖 *Reading Buddy ON!*' : '📖 *quiet reading~*', 2200);
    } else if (next === 'slow_blink') {
      stateTimer = 3.4;
      vx = 0; body.vx = 0;
      soundTactile.playPurr();
      showEmote('💕 *slow blink… I love you~*', 2400);
    } else if (next === 'headbonk') {
      stateTimer = 2.8;
      vx = 0; body.vx = 0;
      soundTactile.playPurr();
      showEmote('🥰 *boop! affectionate headbonk ♥*', 2200);
    } else if (next === 'hind_scratch') {
      stateTimer = 2.6;
      vx = 0; body.vx = 0;
      showEmote('🦵 *itchy ear scritches~*', 2100);
    } else if (next === 'paw_shake') {
      stateTimer = 2.4;
      vx = 0; body.vx = 0;
      showEmote('💦 *ew! wet paw flick!*', 2100);
    } else if (next === 'butt_wiggle') {
      stateTimer = 2.8;
      vx = 0; body.vx = 0;
      showEmote('🎯 *wiggle wiggle… target locked!*', 2200);
    } else if (next === 'side_flop') {
      stateTimer = 4.2;
      vx = 0; body.vx = 0;
      soundTactile.playPurr();
      showEmote('🫠 *big comfy trust flop~*', 2400);
    } else if (next === 'chase_feather') {
      if (!propsSim.feather.active) {
        toggleFeatherWand(true);
        return;
      }
      moveSpeed = 320;
      stateTimer = 9.0;
      showEmote('🪶 *ekekek! FEATHER!*', 1700);
    } else if (next === 'catnip_rush') {
      stateTimer = 5.5;
      kittyBrain.needs.playfulness = 95;
      soundTactile.playPurr();
      showEmote('🌿 *CATNIP BLISS!! 😛🌀*', 2600);
    } else if (next === 'scratch_post') {
      stateTimer = 2.8 + Math.random() * 0.8;
      vx = 0;
      body.vx = 0;
      // Leave crisp diagonal claw-scratch scars right on the text/card edge Noir is scratching!
      const scarX = catX + (launcher.classList.contains('cat-facing-left') ? 10 : catW - 10);
      const scarY = catY + catH * 0.65;
      stampScratchScars(scarX, scarY);
      showEmote(Math.random() < 0.5 ? '*scritch scratch~* 🐾' : '*leaves claw scars!*', 2100);
    } else if (next === 'sniff_inspect') {
      const poi = envScanner.getInterestingPoi();
      if (poi) {
        const px = (poi.rawLeft + poi.rawRight) * 0.5;
        launcher.classList.toggle('cat-facing-left', px < catX + catW * 0.5);
        aimHeadAt(px, poi.top + 20, false);
      }
      stateTimer = 2.5;
      showEmote(Math.random() < 0.5 ? '*sniff sniff~*' : '👀 *what is this?*', 1900);
    } else if (next === 'sunbeam_nap') {
      const surfaces = refreshLedges(false);
      const spot = livingEnv.updateCozySpot(surfaces, false, isPhone());
      if (spot && spot.surface && (!activeLedge || activeLedge.id !== spot.surface.id)) {
        syncBodyFromLegacy();
        const destX = Math.max(spot.surface.left, Math.min(spot.surface.right, spot.x - catW * 0.5));
        const plan = kittyPhysics.solveJumpTrajectory(body, destX, spot.surface.standY, spot.surface, 34);
        if (plan) {
          prepareValidatedJump(plan, 'sunbeam_nap', spot.mode === 'sunbeam' ? '☀️ *hops into sunbeam~*' : '✨ *hops to starry perch~*');
          return;
        }
      }
      stateTimer = 6.2 + Math.random() * 2.2;
      if (activeLedge) kittyBrain.recordRestingSpot(activeLedge.signature);
      const isDark = document.documentElement.classList.contains('dark');
      showEmote(isDark ? '✨ *stargazing nap~*' : '☀️ *warm sunbeam~*', 2800);
    } else if (next === 'startle') {
      // Classic cucumber-style vertical cat boing under real downward gravity!
      onGround = false;
      body.onGround = false;
      fallStartY = catY;
      flipTriggered = false;
      vx = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 55);
      vy = -440;
      syncBodyFromLegacy();
      stateTimer = 1.1;
      soundTactile.playChirp();
      showEmote(Math.random() < 0.5 ? '😳 *BOING?!*' : '?! *startled!*', 1300);
    } else if (next === 'chase_yarn_toy') {
      if (!yarnObj.active) {
        toggleYarnBallToy(true);
        return;
      }
      climbTarget = null;
      stairQueue = [];
      moveSpeed = 310;
      stateTimer = 9.0;
      showEmote(Math.random() < 0.5 ? '🧶 *chases yarn ball!*' : '*bap the yarn!* 🧶', 1600);
    } else if (next === 'spin') {
      stateTimer = 1.1;
      showEmote(Math.random() < 0.5 ? '*tail chase!*' : 'whee~', 1200);
    } else if (next === 'loaf') {
      stateTimer = 3.4 + Math.random() * 1.4;
      if (activeLedge) kittyBrain.recordRestingSpot(activeLedge.signature);
      showEmote('*loaf mode*', 2000);
    } else if (next === 'nap') {
      if (careMode === 'objects') {
        if (!catBedObj.isActive()) {
          showEmote('🛏️ Place Cat Bed first!', 2400);
          narrate('🛏️ Place the Cat Bed object so Noir has a cozy spot to nap!', 'idle');
          startBehavior('idle');
          return;
        }
        if (!isChatArenaActive() && (activeLedge || catY < floorY() - 18 || Math.abs(catX - stationGoalX('bed')) > 42)) {
          careTargetGoal = 'nap';
          startBehavior(activeLedge || catY < floorY() - 18 ? 'hop_down' : 'go_station');
          return;
        }
      }
      stateTimer = 5.4 + Math.random() * 2.4;
      if (activeLedge) kittyBrain.recordRestingSpot(activeLedge.signature);
      showEmote(careMode === 'objects' ? '🛏️ zZz *cozy bed~* +⚡' : 'zZz +⚡', 2900);
    } else {
      stateTimer = 1.9 + Math.random() * 1.6;
      if (Math.random() < 0.65) {
        launcher.classList.add('cat-head-tilt', 'cat-curious');
        const idleEmotes = ['*head tilt*', 'meow?', 'purr~', 'mrrp?'];
        showEmote(idleEmotes[Math.floor(Math.random() * idleEmotes.length)], 1800);
      }
    }
    if (actionObj) {
      if (actionObj.isCustomized() || actionObj.custom) {
        stateTimer = actionObj.durationSec;
        showEmote(actionObj.pickEmote(), Math.max(1600, Math.min(3600, Math.round(actionObj.durationSec * 750))));
      }
      if (!fromAuto && actionObj.sound.enabled) {
        playActionSound(actionObj, false);
      }
    }
    applyCatClasses();
  }

  function chooseNextState() {
    // Behavior Test Loop Mode: continuously repeat the user-selected behavior with zero random switching!
    if (testMode) {
      startBehavior(testBehavior || 'blep', true);
      return;
    }

    // Laser pointer takes top priority!
    if (laserActive) {
      startBehavior('chase_laser');
      return;
    }

    // Empty food/water or dirty litter box? Noir warns the owner!
    const emergency = checkCareEmergency();
    if (emergency && Math.random() < 0.72) {
      madReason = emergency;
      careTargetGoal = 'mad_demand';
      if (activeLedge || catY < floorY() - 18) {
        startBehavior('hop_down');
      } else if (Math.abs(catX - stationGoalX(emergency)) > 48 && onGround) {
        startBehavior('go_station');
      } else {
        startBehavior('mad_demand');
      }
      return;
    }

    // After eating/drinking twice, visit the Litter Box!
    if (care.ateCount >= 2 && care.litter > 18 && (careMode === 'instant' || litterBoxObj.isActive())) {
      care.ateCount = 0;
      if (careMode === 'objects') {
        careTargetGoal = 'use_litter';
        if (activeLedge || catY < floorY() - 18) {
          startBehavior('hop_down');
        } else if (Math.abs(catX - stationGoalX('litter')) > 48 && onGround) {
          startBehavior('go_station');
        } else {
          startBehavior('use_litter');
        }
      } else {
        startBehavior('use_litter');
      }
      return;
    }

    // Utility-Based Motivated AI Decision (Needs × Personality × Cooldowns × Hysteresis)
    const surfaces = refreshLedges(false);
    const kg = (window as any).__kgYarn;
    const cozySpot = livingEnv.updateCozySpot(surfaces, false, isPhone());
    const intent = kittyBrain.chooseIntent({
      hasPlatforms: surfaces.length > 0,
      hasImages: surfaces.some((s) => s.semantic === 'image'),
      isElevated: activeLedge !== null || catY < floorY() - 24,
      hasYarnGraph: Boolean(kg?.isEnabled?.()),
      hasYarnToy: yarnObj.active,
      hasBoxProp: propsSim.box.active,
      hasFeatherProp: propsSim.feather.active,
      hasCatnipProp: propsSim.catnip.active,
      hasCozySpot: Boolean(cozySpot),
      careEmergency: emergency,
      recentDomChange: envScanner.hasRecentDomChange(),
    });

    if (intent === 'hop_platform') {
      startBehavior('jump_ledge', true);
    } else {
      const candidateObj = actionRegistry.get(intent);
      if (candidateObj && (!candidateObj.enabled || candidateObj.autoWeight <= 0)) {
        const fallbackId = actionRegistry.pickWeightedAutoAction(
          actionRegistry.list().map((a) => a.id)
        );
        startBehavior((fallbackId || 'idle') as CatBehavior, true);
      } else {
        startBehavior(intent as CatBehavior, true);
      }
    }
  }

  function syncActiveLedge() {
    envScanner.markDirty();
    if (!activeLedge) return;
    const updated = envScanner.refreshSingleSurface(activeLedge);
    if (!updated) {
      // Surface scrolled off-screen or disappeared — gravity immediately takes over!
      activeLedge = null;
      body.support = null;
      onGround = false;
      body.onGround = false;
      fallStartY = catY;
      body.fallStartY = catY;
      flipTriggered = false;
      vy = 0;
      body.vy = 0;
      return;
    }
    activeLedge = updated;
    body.support = updated;
    if (onGround) {
      if (behavior === 'peek_hide') {
        applyPeekPosition(updated, peekSide);
        if (!promotedOccluderEl) setHiddenBehindSurface(updated, peekSide);
      } else {
        catY = updated.standY;
      }
      body.y = catY;
      const footCenter = catX + catW * 0.5;
      if (behavior !== 'peek_hide' && (footCenter < updated.rawLeft - 6 || footCenter > updated.rawRight + 6)) {
        activeLedge = null;
        body.support = null;
        onGround = false;
        body.onGround = false;
        fallStartY = catY;
        body.fallStartY = catY;
        flipTriggered = false;
        vy = 0;
        body.vy = 0;
      }
      renderCatPosition();
    }
  }
  window.addEventListener('scroll', () => {
    envScanner.markDirty();
    if (activeLedge) syncActiveLedge();
    const now = performance.now();
    const dy = Math.abs((window.scrollY || 0) - lastScrollY);
    const dtMs = Math.max(16, now - lastScrollTs);
    lastScrollY = window.scrollY || 0;
    lastScrollTs = now;
    const speedPxPerSec = (dy / dtMs) * 1000;
    // #20 Scroll Ride reaction when user scrolls super fast while Noir is perched!
    if (!testMode && speedPxPerSec > 2600 && activeLedge && onGround && !_isWindowOpen() && !isDragging && behavior !== 'scroll_ride') {
      startBehavior('scroll_ride', true);
    } else if (!testMode && readingBuddyOn && onGround && !_isWindowOpen() && !isDragging && dy > 240 && Math.random() < 0.35) {
      // #24 Follow-The-Reader: gently hop onto a newly visible card as user reads!
      startBehavior('jump_ledge', true);
    }
  }, { passive: true });

  // Native Mouse Tracking: Docked Chat Eyes + Original Arena Play + Laser Toy + Head Stare!
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();

    // Subtle live eye tracking in Compact mode, OR interactive play inside Original Chatbox Arena!
    if (_isWindowOpen() && !isChatArenaActive()) {
      if (now - lastPtrEventTs < 65 || !dockedCatEl) return;
      lastPtrEventTs = now;
      const r = dockedCatEl.getBoundingClientRect();
      if (r.width > 0) {
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        dockedCatEl.style.setProperty('--dock-px', `${((dx / d) * 2.1).toFixed(2)}px`);
        dockedCatEl.style.setProperty('--dock-py', `${((dy / d) * 1.8).toFixed(2)}px`);
      }
      return;
    }

    if (isChatArenaActive()) {
      const ar = getArenaRect();
      if (!ar || e.clientX < ar.left || e.clientX > ar.right || e.clientY < ar.top || e.clientY > ar.bottom) return;
    }

    // Instant 60fps Red Laser Pointer Dot tracking + Live Cat Head/Pupil Lock-On!
    if (propsSim.feather.active) {
      propsSim.aimFeather(e.clientX, e.clientY);
      if (!isDragging && roamEnabled && behavior !== 'chase_feather') {
        startBehavior('chase_feather');
      }
    }
    if (laserActive) {
      laserX = e.clientX;
      laserY = e.clientY;
      laserObj.aim(laserX, laserY);
      if (!isDragging) {
        launcher?.classList.toggle('cat-facing-left', laserX < catX + catW / 2);
        aimHeadAt(laserX, laserY, true);
      }
      if (behavior !== 'chase_laser' && behavior !== 'predator_stare' && !isDragging && roamEnabled) {
        stareTargetKind = 'laser';
        startBehavior('predator_stare');
      }
      return;
    }

    // High-responsiveness shake detection ONLY while Nyx is clinging to the cursor!
    if (behavior === 'cling_cursor' && !isDragging) {
      const dx = e.clientX - lastClingMouseX;
      lastClingMouseX = e.clientX;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (now - shakeWindowStart > 450) {
        shakeWindowStart = now;
        shakeCount = 0;
        shakeDist = 0;
      }
      if (Math.abs(dx) > 10) {
        const dir = dx > 0 ? 1 : -1;
        if (lastShakeDir !== 0 && dir !== lastShakeDir) shakeCount++;
        lastShakeDir = dir;
        shakeDist += Math.abs(dx);
      }
      setCatTilt(Math.max(-18, Math.min(18, -dx * 0.65)));
      if (shakeCount >= 3 || shakeDist > 460) {
        releaseClingWithFlip(dx * 10);
      }
      return;
    }

    if (now - lastPtrEventTs < 55) return;
    lastPtrEventTs = now;

    const prevX = mouseX;
    const prevY = mouseY;
    mouseX = e.clientX;
    mouseY = e.clientY;
    const moved = Math.hypot(mouseX - prevX, mouseY - prevY);
    if (moved < 6) return;
    lastMouseMoveTs = now;

    // Optional Trace Mouse mode: when disabled, ignore cursor tracking & pounces (laser/feather handled above!)
    if (!cursorTrackEnabled) return;

    // Live FOV + Hearing-Cone Perception whenever mouse moves near Noir!
    syncBodyFromLegacy();
    body.facingLeft = Boolean(launcher?.classList.contains('cat-facing-left'));
    const sensed = perception.sensePoint(body, mouseX, mouseY);
    if ((sensed.inVisionCone || sensed.behindButAudible) && !isDragging && behavior !== 'nap' && behavior !== 'eat' && behavior !== 'drink') {
      // If stimulus is behind Noir within hearing range, turn head curiously toward the sound first!
      if (sensed.behindButAudible && onGround && (behavior === 'idle' || behavior === 'loaf')) {
        launcher?.classList.toggle('cat-facing-left', mouseX < catX + catW / 2);
      }
      aimHeadAt(mouseX, mouseY, behavior === 'predator_stare' || behavior === 'sprint_attack' || behavior === 'chase_mouse');
    }

    if (!roamEnabled || testMode || isHovered || isDragging || !onGround || energy < 18) return;
    if (!sensed.inVisionCone && !sensed.behindButAudible) return;
    if (
      behavior === 'climb' ||
      behavior === 'pounce' ||
      behavior === 'jump_prepare' ||
      behavior === 'jump_ledge' ||
      behavior === 'stair_step' ||
      behavior === 'yarn_play' ||
      behavior === 'jump_cursor_try' ||
      behavior === 'jump_cursor_catch' ||
      behavior === 'predator_stare' ||
      behavior === 'sprint_attack' ||
      behavior === 'eat' ||
      behavior === 'drink' ||
      behavior === 'use_litter' ||
      behavior === 'nap' ||
      behavior === 'groom'
    ) {
      return;
    }

    const cx = catX + catW / 2;
    const dx = Math.abs(mouseX - cx);
    // Cats are independent! Check Noir's current playfulness/curiosity/independence before chasing!
    if (!kittyBrain.shouldReactToCursor(dx)) return;

    const heightAbove = (catY + catH * 0.35) - mouseY;
    const maxCatchH = Math.max(155, catH * 2.1);

    // Cursor directly above Noir: realistic ballistic jump trial (NO mid-air cursor levitation — falls back down under gravity!)
    if (dx < 110 && heightAbove >= 28 && heightAbove <= 340 && now > cursorJumpCooldownUntil) {
      startBehavior('jump_cursor_try');
      return;
    }

    // Noticeable prey movement: first lock-on stare & wiggle, then SPRINT ATTACK!
    if (dx > 55 && dx < 720) {
      if (behavior !== 'chase_mouse') {
        stareTargetKind = 'mouse';
        startBehavior('predator_stare');
      } else {
        stateTimer = 1.6;
      }
    }
  }, { passive: true });

  function startRoamLoop() {
    if (rafHandle) return;
    lastTs = 0;
    rafHandle = requestAnimationFrame(roamTick);
  }

  function stopRoamLoop() {
    if (rafHandle) {
      cancelAnimationFrame(rafHandle);
      rafHandle = 0;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden || (_isWindowOpen() && !isChatArenaActive())) stopRoamLoop();
    else startRoamLoop();
  });

  function roamTick(ts: number) {
    rafHandle = 0;
    if ((_isWindowOpen() && !isChatArenaActive()) || document.hidden) return;

    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.045, (ts - lastTs) / 1000);
    lastTs = ts;

    // Continuous Needs + Care Station loop (driven by KittyBrain)
    if (!isDragging) {
      const objectsCareActive = careMode === 'objects';
      kittyBrain.tickNeeds(dt, behavior, {
        food: care.food,
        water: care.water,
        litter: care.litter,
        dockOn: objectsCareActive,
      });
      energy = kittyBrain.needs.energy;
      if (behavior === 'eat' && objectsCareActive) {
        care.food = Math.max(0, care.food - 7.8 * dt);
        syncCareUI();
        if (care.food <= 6) { madReason = 'food'; startBehavior('mad_demand'); }
      } else if (behavior === 'drink' && objectsCareActive) {
        care.water = Math.max(0, care.water - 7.8 * dt);
        syncCareUI();
        if (care.water <= 6) { madReason = 'water'; startBehavior('mad_demand'); }
      } else if (behavior === 'use_litter' && objectsCareActive) {
        care.litter = Math.max(0, care.litter - 10 * dt);
        syncCareUI();
      }
      syncEnergyUI();
    }

    // Cling to cursor position smoothly (dangling right underneath cursor tip so clicking never blocks!)
    if (behavior === 'cling_cursor' && !isDragging) {
      stateTimer -= dt;
      catX = mouseX - catW / 2;
      catY = mouseY + 6;
      body.prevX = catX;
      body.prevY = catY;
      renderCatPosition(1);
      if (stateTimer <= 0 || energy <= 6) {
        releaseClingWithFlip(0);
      }
      rafHandle = requestAnimationFrame(roamTick);
      return;
    }

    const b = catBounds();
    const isClimbingAscend = behavior === 'climb' && climbPhase === 'ascend';
    const hasActiveObjects = objectRegistry.list().some((o) => o.isActive());
    const needsSurfaces = !onGround || Math.abs(vx) > 2 || hasActiveObjects || behavior === 'climb' || behavior === 'yarn_play';
    const surfaces = needsSurfaces ? refreshLedges(false) : [];

    // Step interactive World Objects ONLY when at least one object is active!
    if (hasActiveObjects) {
      objectRegistry.stepAll(dt, surfaces);
    }
    yarnToyBatCooldown = Math.max(0, yarnToyBatCooldown - dt);

    // Compute desired horizontal velocity for momentum-preserving ground steering
    let desiredVx: number | null = null;
    let accelScale = 1.0;

    if (roamEnabled && onGround && !isHovered && !isDragging && !isClimbingAscend) {
      if (behavior === 'walk' || behavior === 'zoomie' || behavior === 'stalk' || behavior === 'go_station' || behavior === 'tightrope' || behavior === 'curtain_peek' || behavior === 'greebles' || behavior === 'crab_walk' || (behavior === 'box_trap' && !propsSim.box.occupied)) {
        const dx = targetX - catX;
        if (Math.abs(dx) > 6) {
          desiredVx = Math.sign(dx) * moveSpeed;
          accelScale = behavior === 'zoomie' || behavior === 'greebles' ? 1.9 : behavior === 'stalk' || behavior === 'tightrope' ? 0.65 : 1.1;
        }
      } else if (behavior === 'chase_feather' && propsSim.feather.active) {
        const desired = Math.max(b.minX, Math.min(b.maxX, propsSim.feather.x - catW / 2));
        const dx = desired - catX;
        if (Math.abs(dx) > 18) {
          desiredVx = Math.sign(dx) * moveSpeed;
          accelScale = 2.1;
        }
      } else if (behavior === 'climb' && climbTarget && climbPhase === 'approach') {
        const dx = climbEdgeX - catX;
        if (Math.abs(dx) > 6) desiredVx = Math.sign(dx) * moveSpeed;
      } else if (behavior === 'chase_laser' && laserActive) {
        const desired = Math.max(b.minX, Math.min(b.maxX, laserX - catW / 2));
        const dx = desired - catX;
        if (Math.abs(dx) > 16) {
          desiredVx = Math.sign(dx) * moveSpeed;
          accelScale = 2.4;
        }
      } else if (behavior === 'sprint_attack') {
        const tx = mouseX > 0 ? mouseX : (launcher?.classList.contains('cat-facing-left') ? b.minX : b.maxX);
        const desired = Math.max(b.minX, Math.min(b.maxX, tx - catW / 2));
        const dx = desired - catX;
        if (Math.abs(dx) > 22) {
          desiredVx = Math.sign(dx) * moveSpeed;
          accelScale = 2.4;
        }
      } else if (behavior === 'chase_mouse') {
        const r = currentHorizontalRange();
        const desired = Math.max(r.minX, Math.min(r.maxX, mouseX - catW / 2));
        const dx = desired - catX;
        if (Math.abs(dx) > 26) {
          desiredVx = Math.sign(dx) * moveSpeed;
          accelScale = 1.6;
        }
      } else if (behavior === 'chase_yarn_toy' && yarnObj.active) {
        const desired = Math.max(b.minX, Math.min(b.maxX, yarnObj.x - catW / 2));
        const dx = desired - catX;
        if (Math.abs(dx) > 16) {
          desiredVx = Math.sign(dx) * moveSpeed;
          accelScale = 2.0;
        }
      } else if (behavior === 'yarn_play') {
        const dx = yarnTargetX - catX;
        if (Math.abs(dx) > 18) {
          desiredVx = Math.sign(dx) * Math.min(260, moveSpeed);
          accelScale = 1.8;
        }
      }
    }

    // Fixed-Timestep 2.5D Physics Step (strictly downward gravity; graph-node perch tracks live node motion!)
    let renderAlpha = 1;
    const isPerchedOnGraph = !_isWindowOpen() && !isDragging && behavior === 'yarn_play' && yarnPerchNodeId !== null;
    if (!isDragging && !isPerchedOnGraph) {
      syncBodyFromLegacy();
      const { alpha, result } = kittyPhysics.advance(
        dt,
        body,
        { minX: b.minX, maxX: b.maxX, minY: b.minY, floorY: b.maxY },
        surfaces,
        {
          ignoreGravity: isClimbingAscend,
          preferredSurfaceId: activeLedge?.id || null,
          allowDropThroughId,
          desiredVx,
          accelScale,
        }
      );
      renderAlpha = alpha;
      syncLegacyFromBody();

      if (!onGround) {
        if (!flipTriggered) {
          const pitch = Math.max(-14, Math.min(14, vy * 0.024));
          setCatTilt(launcher?.classList.contains('cat-facing-left') ? -pitch : pitch);
        }
        if (behavior === 'jump_cursor_catch' && performance.now() > clingCooldownUntil) {
          const headX = catX + catW / 2;
          const headY = catY + catH * 0.25;
          if (Math.hypot(mouseX - headX, mouseY - headY) < Math.max(54, catH * 0.65)) {
            startBehavior('cling_cursor');
            renderCatPosition(1);
            rafHandle = requestAnimationFrame(roamTick);
            return;
          }
        }
        if (vy > 210 && !flipTriggered && (floorY() - fallStartY >= 120) && (catY - fallStartY > 36)) {
          triggerMidAirFlip();
        }
      }

      if (result.detachedFromEdge) {
        showEmote('*oops! edge!*', 900);
        applyCatClasses();
      }

      if (result.landed) {
        allowDropThroughId = null;
        triggerLandSquash();
        if (behavior === 'peek_hide' && activeLedge) {
          const canLeft = activeLedge.rawLeft >= catW * 0.5;
          const canRight = window.innerWidth - activeLedge.rawRight >= catW * 0.5;
          const side: 'top' | 'left' | 'right' =
            canLeft && Math.random() < 0.34
              ? 'left'
              : canRight && Math.random() < 0.34
              ? 'right'
              : 'top';
          applyPeekPosition(activeLedge, side);
          setHiddenBehindSurface(activeLedge, peekSide);
          stateTimer = 4.6;
          showEmote('*peeking… 👀*', 2000);
          applyCatClasses();
        } else if (behavior === 'stair_step') {
          if (stairQueue.length > 0) {
            stateTimer = 0.34;
          } else {
            behavior = 'idle'; stateTimer = 1.4; applyCatClasses();
          }
        } else if (behavior === 'sunbeam_nap') {
          stateTimer = 6.2 + Math.random() * 2.0;
          if (activeLedge) kittyBrain.recordRestingSpot(activeLedge.signature);
          const isDark = document.documentElement.classList.contains('dark');
          showEmote(isDark ? '✨ *stargazing nap~*' : '☀️ *warm sunbeam~*', 2600);
          applyCatClasses();
        } else if (behavior === 'box_trap') {
          propsSim.box.occupied = true;
          stateTimer = 6.5;
          showEmote('📦 *if I fits, I sits! ♥*', 2600);
          applyCatClasses();
        } else if (behavior === 'hop_down' && careTargetGoal) {
          startBehavior('go_station');
        } else if (behavior === 'jump_ledge' || behavior === 'hop_down' || behavior === 'pounce' || behavior === 'startle' || behavior === 'sneeze' || behavior === 'jump_cursor_try' || behavior === 'jump_cursor_catch') {
          if (testMode) {
            stateTimer = 0.45;
            applyCatClasses();
          } else {
            behavior = 'idle'; stateTimer = 1.3; applyCatClasses();
          }
        }
      }

      if (Math.abs(vx) > 10 && onGround) {
        launcher?.classList.toggle('cat-facing-left', vx < 0);
        if (behavior === 'walk' || behavior === 'zoomie' || behavior === 'go_station' || behavior === 'chase_laser' || behavior === 'sprint_attack' || behavior === 'chase_mouse') {
          stampPawPrint(Math.sign(vx), 0);
        }
      }
      renderCatPosition(renderAlpha, surfaces);

      // Phase 2: Procedural Secondary Motion (throttled to ~30Hz & dirty-checked to prevent style recalc storms!)
      secondaryMotionAccum += dt;
      if (secondaryMotionAccum >= 0.032) {
        const secDt = secondaryMotionAccum;
        secondaryMotionAccum = 0;
        body.facingLeft = Boolean(launcher?.classList.contains('cat-facing-left'));
        const bl = bodyLang.step(secDt, body, kittyBrain.needs, behavior, isHovered);
        if (launcher) {
          const breathStr = bl.breathScale.toFixed(3);
          const tailStr = `${bl.tailAngleDeg.toFixed(1)}deg`;
          const earStr = `${bl.earAngleDeg.toFixed(1)}deg`;
          const blinkFlag = bl.eyesClosed && behavior !== 'nap';
          if (breathStr !== lastBreathStr) {
            lastBreathStr = breathStr;
            launcher.style.setProperty('--breath-scale', breathStr);
          }
          if (tailStr !== lastTailStr) {
            lastTailStr = tailStr;
            launcher.style.setProperty('--tail-angle', tailStr);
          }
          if (earStr !== lastEarStr) {
            lastEarStr = earStr;
            launcher.style.setProperty('--ear-rot', earStr);
          }
          if (blinkFlag !== lastBlinkFlag) {
            lastBlinkFlag = blinkFlag;
            launcher.classList.toggle('cat-blinking', blinkFlag);
          }
        }
      }

      // Phase 2: Low-Frequency (~4Hz) Feline Perception & Attention Gaze on Webpage POIs + User Idle Detection
      const nowPerf = performance.now();
      if (nowPerf - lastAttentionTickTs > 260) {
        lastAttentionTickTs = nowPerf;
        if (!testMode && !userIdleNotified && nowPerf - lastUserActivityTs > 28000 && onGround && (behavior === 'idle' || behavior === 'walk')) {
          userIdleNotified = true;
          const res = bodyLang.onEvent('user_idle');
          if (res.triggerAction && roamEnabled) startBehavior(res.triggerAction, true);
        }
        if (activeLedge?.semantic === 'code') {
          bodyLang.onEvent('reading_code');
        }
        if (
          onGround &&
          !laserActive &&
          (behavior === 'idle' || behavior === 'loaf' || behavior === 'walk' || behavior === 'groom')
        ) {
          const focus = perception.sampleAttention(body, surfaces, {
            mouseX,
            mouseY,
            mouseFresh: nowPerf - lastMouseMoveTs < 1400,
            curiosityTrait: kittyBrain.traits.curiosity,
            recentDomChange: envScanner.hasRecentDomChange(),
          });
          if (focus) {
            aimHeadAt(focus.x, focus.y, focus.kind === 'dom_change' || focus.kind === 'image');
          } else {
            resetHeadAim();
          }
        }
      }
    }

    if (roamEnabled && onGround && !isHovered && !isDragging) {
      stateTimer -= dt;

      if (behavior === 'jump_prepare') {
        if (stateTimer <= 0) {
          executePendingJump();
        }
      } else if (behavior === 'predator_stare') {
        const tx = stareTargetKind === 'laser' ? laserX : (mouseX > 0 ? mouseX : window.innerWidth * 0.5);
        const ty = stareTargetKind === 'laser' ? laserY : (mouseY > 0 ? mouseY : floorY() - 80);
        launcher?.classList.toggle('cat-facing-left', tx < catX + catW / 2);
        aimHeadAt(tx, ty, true);
        if (stateTimer <= 0) {
          startBehavior(laserActive ? 'chase_laser' : 'sprint_attack');
        }
      } else if (behavior === 'sprint_attack') {
        const tx = mouseX > 0 ? mouseX : (launcher?.classList.contains('cat-facing-left') ? b.minX : b.maxX);
        const ty = mouseY > 0 ? mouseY : floorY() - 60;
        const desiredX = Math.max(b.minX, Math.min(b.maxX, tx - catW / 2));
        const absDx = Math.abs(desiredX - catX);
        const heightAbove = (catY + catH * 0.35) - ty;
        const maxCatchH = Math.max(155, catH * 2.1);
        aimHeadAt(tx, ty, true);
        if (absDx > 24 && stateTimer > 0) {
          setCatTilt(vx < 0 ? -8 : 8);
        } else {
          setCatTilt(0);
          if (heightAbove >= 30 && heightAbove <= 340 && performance.now() > cursorJumpCooldownUntil) {
            startBehavior('jump_cursor_try');
          } else {
            triggerLandSquash();
            kittyBrain.recordPlay();
            showEmote('*GOTCHA!*', 1000);
            resetHeadAim();
            startBehavior('idle');
          }
        }
      } else if ((behavior === 'eat' || behavior === 'drink' || behavior === 'nap' || behavior === 'sunbeam_nap' || behavior === 'croissant_nap') && (energy >= 99 || stateTimer <= 0)) {
        if (behavior === 'eat' || behavior === 'drink') care.ateCount++;
        if (energy >= 95) showEmote('⚡ full energy!', 1400);
        applyCareDockUI();
        syncCareUI(true);
        chooseNextState();
      } else if (behavior === 'chase_feather') {
        if (!propsSim.feather.active || stateTimer <= 0 || energy < 16) {
          chooseNextState();
        } else {
          const fx = propsSim.feather.x;
          const fy = propsSim.feather.y;
          aimHeadAt(fx, fy, true);
          const dx = fx - (catX + catW * 0.5);
          const dy = fy - (catY + catH * 0.35);
          if (Math.abs(dx) < 58 && dy < -42 && dy > -265 && onGround && yarnToyBatCooldown <= 0) {
            onGround = false; body.onGround = false;
            fallStartY = catY; flipTriggered = false;
            vx = Math.max(-210, Math.min(210, dx * 2.2));
            vy = -Math.sqrt(2 * GRAVITY * Math.min(260, Math.abs(dy) + 34));
            yarnToyBatCooldown = 0.75;
            kittyBrain.recordPlay();
            soundTactile.playChirp();
            showEmote('🪶 *HIGH LEAP!*', 950);
          }
        }
      } else if (behavior === 'box_trap') {
        if (!propsSim.box.active || stateTimer <= 0) {
          propsSim.box.occupied = false;
          chooseNextState();
        } else if (!propsSim.box.occupied && Math.abs(targetX - catX) < 16) {
          propsSim.box.occupied = true;
          stateTimer = 6.0;
          showEmote('📦 *if I fits, I sits! ♥*', 2400);
          applyCatClasses();
        }
      } else if (behavior === 'catnip_rush' && stateTimer <= 0) {
        startBehavior(Math.random() < 0.5 ? 'zoomie' : 'bunny_kick');
      } else if (behavior === 'chase_yarn_toy') {
        if (!yarnObj.active || stateTimer <= 0 || energy < 16) {
          chooseNextState();
        } else {
          const yx = yarnObj.x;
          const yy = yarnObj.y;
          aimHeadAt(yx, yy, true);
          const dx = yx - (catX + catW * 0.5);
          const dy = yy - (catY + catH * 0.55);
          const dist = Math.hypot(dx, dy);
          if (dist < 48 && yarnToyBatCooldown <= 0) {
            yarnObj.bat(dx >= 0 ? 1 : -1, 1.0);
            yarnToyBatCooldown = 0.65;
            kittyBrain.recordPlay();
            soundTactile.playChirp();
            triggerLandSquash();
            showEmote(Math.random() < 0.5 ? '🧶 *bap!*' : '*swats yarn!* 🧶', 950);
          } else if (Math.abs(dx) < 55 && dy < -48 && dy > -250 && onGround && yarnToyBatCooldown <= 0) {
            onGround = false;
            body.onGround = false;
            fallStartY = catY;
            flipTriggered = false;
            vx = Math.max(-200, Math.min(200, dx * 2.1));
            vy = -Math.sqrt(2 * GRAVITY * Math.min(250, Math.abs(dy) + 28));
            yarnToyBatCooldown = 0.7;
          }
        }
      } else if (behavior === 'scratch_post' && stateTimer > 0.3 && Math.random() < 0.04) {
        const scarX = catX + (launcher?.classList.contains('cat-facing-left') ? 6 : catW - 6) + (Math.random() - 0.5) * 18;
        const scarY = catY + catH * 0.55 + (Math.random() - 0.5) * 18;
        stampScratchScars(scarX, scarY);
      } else if (behavior === 'tail_chase' && stateTimer <= 0) {
        if (testMode) {
          startBehavior(testBehavior, true);
        } else {
          showEmote('*dizzy~ 😵‍💫*', 1200);
          startBehavior('idle', true);
        }
      } else if (behavior === 'go_station') {
        if (Math.abs(targetX - catX) < 12 || stateTimer <= 0) {
          const nextAction = careTargetGoal || 'eat';
          careTargetGoal = null;
          startBehavior(nextAction);
        }
      } else if (behavior === 'chase_laser') {
        if (!laserActive) {
          resetHeadAim();
          chooseNextState();
        } else {
          const desiredX = Math.max(b.minX, Math.min(b.maxX, laserX - catW / 2));
          const absDx = Math.abs(desiredX - catX);
          const heightAbove = (catY + catH * 0.4) - laserY;
          aimHeadAt(laserX, laserY, true);
          if (absDx > 16) {
            setCatTilt(vx < 0 ? -9 : 9);
          } else if (heightAbove > 55 && onGround) {
            onGround = false;
            body.onGround = false;
            fallStartY = catY;
            flipTriggered = false;
            vx = (Math.random() - 0.5) * 60;
            vy = -Math.min(580, Math.sqrt(2 * GRAVITY * Math.min(265, heightAbove + 25)));
            kittyBrain.recordPlay();
            showEmote(Math.random() < 0.5 ? '🔴 *POUNCE!*' : '*ALMOST!*', 900);
          } else {
            setCatTilt(0);
            if (Math.random() < 0.06) {
              triggerLandSquash();
              showEmote('*bap bap!* 🔴', 800);
            }
          }
        }
      } else if (behavior === 'stair_step' && stairQueue.length > 0 && stateTimer <= 0) {
        const nextStep = stairQueue.shift()!;
        syncBodyFromLegacy();
        const destX = Math.max(nextStep.left, Math.min(nextStep.right, catX + (Math.random() - 0.5) * 80));
        const plan = kittyPhysics.solveJumpTrajectory(body, destX, nextStep.standY, nextStep, 28);
        if (plan) {
          prepareValidatedJump(plan, 'stair_step', '*step~*');
        } else {
          stairQueue = [];
          chooseNextState();
        }
      } else if (behavior === 'chase_yarn_toy' && yarnObj.active) {
        const desired = Math.max(b.minX, Math.min(b.maxX, yarnObj.x - catW / 2));
        const dx = desired - catX;
        if (Math.abs(dx) > 16) {
          desiredVx = Math.sign(dx) * moveSpeed;
          accelScale = 2.0;
        }
      } else if (behavior === 'yarn_play') {
        const kg = (window as any).__kgYarn;
        if (_isWindowOpen() || !kg?.isEnabled?.() || stateTimer <= 0 || yarnSwatsLeft <= 0 || energy < 14) {
          yarnPerchNodeId = null;
          yarnJumpTargetNodeId = null;
          yarnSubAction = 'approach';
          useDiagonal3Q = false;
          setCatTilt(0);
          if (catY < floorY() - 24) {
            onGround = false;
            body.onGround = false;
            startBehavior('hop_down');
          } else chooseNextState();
        } else if (yarnSubAction === 'perch' && yarnPerchNodeId) {
          const live = kg.perchOnNode?.(yarnPerchNodeId);
          if (!live) {
            yarnPerchNodeId = null;
            yarnSubAction = 'approach';
            onGround = false;
            body.onGround = false;
          } else {
            catX = Math.max(b.minX, Math.min(b.maxX, live.vpX - catW / 2));
            catY = Math.max(b.minY, Math.min(b.maxY, live.vpY - (live.r || 8) - catH + 6));
            vx = 0; vy = 0;
            onGround = true;
            body.x = catX; body.y = catY; body.prevX = catX; body.prevY = catY; body.vx = 0; body.vy = 0; body.onGround = true;
            yarnPerchTimer -= dt;
            if (yarnPerchTimer <= 0) {
              const nbs = kg.getNeighbors?.(yarnPerchNodeId) || [];
              const platforms = (kg.getNodePlatforms?.() || []).filter((p: any) => p.id !== yarnPerchNodeId);
              const roll = Math.random();
              if (roll < 0.38 && (nbs.length || platforms.length)) {
                // Jump cleanly onto a connected (or nearby) graph node!
                const candidates = (nbs.length ? nbs : platforms).filter((p: any) => {
                  const dyJump = (p.vpY - (p.r || 8) - catH + 6) - catY;
                  const dxJump = Math.abs((p.vpX - catW / 2) - catX);
                  return dxJump < 260 && dyJump > -240 && dyJump < 240;
                });
                const nextNode = candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : null;
                if (nextNode) {
                  const tx = nextNode.vpX - catW / 2;
                  const ty = nextNode.vpY - (nextNode.r || 8) - catH + 6;
                  const flight = Math.max(0.36, Math.min(0.68, Math.hypot(tx - catX, ty - catY) / 360));
                  yarnPerchNodeId = null;
                  yarnJumpTargetNodeId = nextNode.id;
                  yarnTargetId = nextNode.id;
                  yarnSubAction = 'jump_node';
                  onGround = false;
                  body.onGround = false;
                  fallStartY = catY;
                  flipTriggered = false;
                  vx = (tx - catX) / flight;
                  vy = (ty - catY - 0.5 * GRAVITY * flight * flight) / flight;
                  body.vx = vx; body.vy = vy;
                  launcher?.classList.toggle('cat-facing-left', vx < 0);
                  showEmote('🧶 *hop!*', 850);
                } else {
                  yarnPerchTimer = 0.8;
                }
              } else if (roll < 0.72) {
                // Bite & gently tug a connected yarn line!
                const pullDir = launcher?.classList.contains('cat-facing-left') ? -1 : 1;
                kg.tugConnectedEdge?.(yarnPerchNodeId, catX + catW / 2 + pullDir * 24, catY + catH * 0.78);
                setCatTilt(pullDir * 8);
                yarnSwatsLeft--;
                kittyBrain.recordPlay();
                yarnPerchTimer = 1.0 + Math.random() * 0.7;
                const bites = ['*nom!* 🧶', '*tug tug!*', '*chomp line!*'];
                showEmote(bites[Math.floor(Math.random() * bites.length)], 950);
              } else {
                // Strike / bat a neighbor node with paw!
                const targetNb = nbs.length ? nbs[Math.floor(Math.random() * nbs.length)] : null;
                if (targetNb) {
                  kg.swatNode?.(targetNb.id, (Math.random() - 0.5) * 2, -0.6, 12);
                } else {
                  kg.swatNode?.(yarnPerchNodeId, (Math.random() - 0.5) * 2, 0.5, 9);
                }
                setCatTilt(0);
                triggerLandSquash();
                yarnSwatsLeft--;
                kittyBrain.recordPlay();
                yarnPerchTimer = 1.0 + Math.random() * 0.7;
                const bats = ['*bap bap!*', '*strike!* 🧶', '*paw swipe!*'];
                showEmote(bats[Math.floor(Math.random() * bats.length)], 950);
              }
            }
          }
        } else if (yarnSubAction === 'jump_node' && yarnJumpTargetNodeId) {
          const live = kg.getNodePos?.(yarnJumpTargetNodeId);
          if (live) {
            const tx = live.vpX - catW / 2;
            const ty = live.vpY - 8 - catH + 6;
            if (vy >= -40 && Math.abs(catX - tx) < 38 && Math.abs(catY - ty) < 34) {
              yarnPerchNodeId = yarnJumpTargetNodeId;
              yarnJumpTargetNodeId = null;
              yarnSubAction = 'perch';
              yarnPerchTimer = 1.0 + Math.random() * 0.8;
              onGround = true; body.onGround = true;
              vx = 0; vy = 0; body.vx = 0; body.vy = 0;
              catX = tx; catY = ty;
              triggerLandSquash();
              kg.swatNode?.(yarnPerchNodeId, 0, 1, 5);
              showEmote('*perched!* 🐾', 850);
            } else if (onGround && vy >= 0) {
              // Missed node and landed on floor — try another approach cleanly
              yarnJumpTargetNodeId = null;
              yarnSubAction = 'approach';
              pickNextYarnTarget();
            }
          } else {
            yarnJumpTargetNodeId = null;
            yarnSubAction = 'approach';
          }
        } else {
          // Approach a reachable graph node from the floor
          if (yarnTargetId) {
            const live = kg.getNodePos?.(yarnTargetId);
            if (live) {
              yarnTargetX = live.vpX - catW / 2;
              yarnTargetY = live.vpY - 8 - catH + 6;
            }
          }
          const dx = yarnTargetX - catX;
          const dy = yarnTargetY - catY;
          const absDx = Math.abs(dx);
          yarnSwatCooldown = Math.max(0, yarnSwatCooldown - dt);
          yarnBrushTimer = Math.max(0, yarnBrushTimer - dt);

          if (yarnBrushTimer <= 0) {
            yarnBrushTimer = 0.22;
            kg.pluckAt?.(catX + catW / 2, catY + catH * 0.65, vx * 0.06, -2);
          }

          if (absDx < 95 && dy < -30 && dy > -310 && onGround && yarnSwatCooldown <= 0 && yarnTargetId) {
            const flight = Math.max(0.42, Math.min(0.75, Math.hypot(dx, dy) / 360));
            yarnJumpTargetNodeId = yarnTargetId;
            yarnSubAction = 'jump_node';
            onGround = false;
            body.onGround = false;
            fallStartY = catY;
            flipTriggered = false;
            vx = dx / flight;
            vy = (dy - 0.5 * GRAVITY * flight * flight) / flight;
            body.vx = vx; body.vy = vy;
            yarnSwatCooldown = 0.45;
            showEmote('🧶 *leap!*', 850);
          } else if (Math.hypot(dx, dy) < 62 && yarnSwatCooldown <= 0) {
            if (yarnTargetId) {
              kg.swatNode?.(yarnTargetId, (Math.random() - 0.5) * 2, -0.5, 11);
              kg.tugConnectedEdge?.(yarnTargetId, catX + catW / 2, catY + catH * 0.72);
            }
            yarnSwatsLeft--;
            yarnSwatCooldown = 0.4;
            kittyBrain.recordPlay();
            triggerLandSquash();
            const emotes = ['*chase!* 🧶', '*strike!*', '*nom!* 🧶', '*bap bap!*'];
            showEmote(emotes[Math.floor(Math.random() * emotes.length)], 900);
            pickNextYarnTarget();
          }
        }
      } else if (behavior === 'crouch' && stateTimer <= 0) {
        startBehavior('pounce');
      } else if (behavior === 'chase_mouse') {
        const r = currentHorizontalRange();
        const desired = Math.max(r.minX, Math.min(r.maxX, mouseX - catW / 2));
        const absDx = Math.abs(desired - catX);
        const heightAbove = (catY + catH * 0.35) - mouseY;
        const maxCatchH = Math.max(155, catH * 2.1);
        const mouseFresh = performance.now() - lastMouseMoveTs < 1500;
        const now = performance.now();

        if (!mouseFresh && stateTimer <= 0) {
          chooseNextState();
        } else if (absDx > 26) {
          setCatTilt(vx < 0 ? -4 : 4);
        } else if (heightAbove >= 32 && heightAbove <= 340 && now > cursorJumpCooldownUntil) {
          startBehavior('jump_cursor_try');
        } else if (!mouseFresh) {
          showEmote('*bap bap*', 1000);
          startBehavior('idle');
        }
      } else if (behavior === 'climb' && climbTarget) {
        if (!document.body.contains(climbTarget.el) || stateTimer <= 0) {
          climbTarget = null;
          chooseNextState();
        } else if (climbPhase === 'approach') {
          if (Math.abs(climbEdgeX - catX) < 10) {
            catX = climbEdgeX;
            body.x = catX;
            vx = 0;
            body.vx = 0;
            climbPhase = 'ascend';
            applyCatClasses();
          }
        } else {
          const goalY = Math.max(66, climbTarget.standY);
          const dy = goalY - catY;
          if (Math.abs(dy) < 6) {
            catY = goalY;
            activeLedge = climbTarget;
            body.support = climbTarget;
            climbTarget = null;
            catX = Math.max(activeLedge.left, Math.min(activeLedge.right, catX + (catX <= activeLedge.left + 6 ? 14 : -14)));
            syncBodyFromLegacy();
            renderCatPosition(1);
            triggerLandSquash();
            startBehavior(Math.random() < 0.5 ? 'walk' : 'back_sit');
          } else {
            catY += Math.sign(dy) * Math.min(Math.abs(dy), 74 * dt);
            body.y = catY;
            body.prevY = catY;
            renderCatPosition(1);
          }
        }
      } else if (behavior === 'walk' || behavior === 'zoomie' || behavior === 'stalk' || behavior === 'tightrope' || behavior === 'curtain_peek' || behavior === 'greebles' || behavior === 'crab_walk') {
        // Real PhysicsEngine parabolic hops during crab_walk / greebles (ZERO fake CSS translateY hops!)
        if ((behavior === 'crab_walk' || behavior === 'greebles') && onGround && Math.random() < 0.055) {
          onGround = false;
          body.onGround = false;
          fallStartY = catY;
          flipTriggered = false;
          vy = -220;
          syncBodyFromLegacy();
        }
        if (Math.abs(targetX - catX) < 10 || stateTimer <= 0) {
          setCatTilt(0);
          if (behavior === 'greebles') startBehavior('zoomie');
          else chooseNextState();
        } else {
          setCatTilt(behavior === 'zoomie' || behavior === 'crab_walk' ? (vx < 0 ? -5 : 5) : 0);
        }
      } else if (stateTimer <= 0) {
        chooseNextState();
      }
    }

    rafHandle = requestAnimationFrame(roamTick);
  }

  sizeDownBtn?.addEventListener('click', () => {
    sizeIdx = Math.max(0, sizeIdx - 1);
    try { localStorage.setItem(CAT_SIZE_KEY, String(SIZE_PRESETS[sizeIdx].h)); } catch {}
    applyCatSize();
    narrate(`🐾 Kitty size: ${SIZE_PRESETS[sizeIdx].label}.`, 'happy');
  });
  sizeUpBtn?.addEventListener('click', () => {
    sizeIdx = Math.min(SIZE_PRESETS.length - 1, sizeIdx + 1);
    try { localStorage.setItem(CAT_SIZE_KEY, String(SIZE_PRESETS[sizeIdx].h)); } catch {}
    applyCatSize();
    narrate(`🐾 Kitty size: ${SIZE_PRESETS[sizeIdx].label}.`, 'happy');
  });

  function toggleRoam() {
    roamEnabled = !roamEnabled;
    try { localStorage.setItem(ROAM_KEY, roamEnabled ? '1' : '0'); } catch {}
    updateRoamBtnUI();
    notifyUi();
    narrate(roamEnabled ? '🐾 Roam & cursor chase ON!' : '🐾 Stay mode ON — peaceful loaf.', 'idle');
  }
  roamToggleBtn?.addEventListener('click', toggleRoam);

  function playSpecificTrick(nextTrick: CatBehavior) {
    // Shared Playground State: if Original Playground is open (on ANY tab — Chat, Search, Links, OR Settings!), perform right in the arena without switching tabs!
    if (isChatArenaActive()) {
      isHovered = false;
      syncArenaConfinement(true);
      startBehavior(nextTrick === 'pounce' ? 'crouch' : nextTrick);
      return;
    }
    setSettingsOpen(false);
    setOpen(false);
    isHovered = false;
    window.setTimeout(() => startBehavior(nextTrick === 'pounce' ? 'crouch' : nextTrick), 90);
  }

  // Constrain or release the live Noir sprite into #fa-stage-arena (Shared across Chat, Search, Links & Settings!)
  function syncArenaConfinement(preservePos = false) {
    if (!launcher) return;
    applyBigCatUI();
    if (isChatArenaActive()) {
      setHiddenBehindSurface(null);
      launcher.classList.add('cat-in-chat-arena');
      pawTrailEl?.classList.add('cat-in-chat-arena');
      scratchLayerEl?.classList.add('cat-in-chat-arena');
      launcher.classList.remove('hidden');
      activeLedge = null;
      climbTarget = null;
      stairQueue = [];
      applyCatSize();
      const b = catBounds();
      if (!preservePos || catX < b.minX - 24 || catX > b.maxX + 24 || catY < b.minY - 24 || catY > b.maxY + 24) {
        catX = Math.max(b.minX, Math.min(b.maxX, (b.minX + b.maxX) * 0.5));
      } else {
        catX = Math.max(b.minX, Math.min(b.maxX, catX));
      }
      catY = onGround ? b.maxY : Math.max(b.minY, Math.min(b.maxY, catY));
      if (onGround) { vx = 0; vy = 0; }
      syncBodyFromLegacy();
      body.prevX = catX;
      body.prevY = catY;
      renderCatPosition(1);
      applyCatClasses();
      startRoamLoop();
    } else if (_isWindowOpen()) {
      launcher.classList.remove('cat-in-chat-arena');
      pawTrailEl?.classList.remove('cat-in-chat-arena');
      scratchLayerEl?.classList.remove('cat-in-chat-arena');
      launcher.classList.add('hidden');
      stopRoamLoop();
    } else {
      launcher.classList.remove('cat-in-chat-arena');
      pawTrailEl?.classList.remove('cat-in-chat-arena');
      scratchLayerEl?.classList.remove('cat-in-chat-arena');
      launcher.classList.remove('hidden');
      activeLedge = null;
      applyCatSize();
      const b = catBounds();
      catX = Math.max(b.minX, Math.min(b.maxX, catX));
      catY = b.maxY;
      onGround = true;
      syncBodyFromLegacy();
      renderCatPosition(1);
      applyCatClasses();
      startRoamLoop();
    }
  }

  // Interactive Play inside the Original Chatbox Arena: click anywhere to hop/trot there!
  stageArenaEl?.addEventListener('pointerdown', (e) => {
    if (!isChatArenaActive()) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest('button')) return;
    const b = catBounds();
    const clickX = Math.max(b.minX, Math.min(b.maxX, e.clientX - catW * 0.5));
    const clickY = e.clientY;
    const dx = clickX - catX;
    launcher?.classList.toggle('cat-facing-left', dx < 0);
    aimHeadAt(e.clientX, e.clientY, true);
    if (clickY < catY + catH * 0.25 && onGround) {
      // Hop excitedly toward clicked spot above!
      onGround = false; body.onGround = false;
      fallStartY = catY; flipTriggered = false;
      vx = Math.max(-200, Math.min(200, dx * 2.1));
      vy = -310;
      syncBodyFromLegacy();
      soundTactile.playChirp();
      showEmote('*hop!*', 900);
    } else {
      targetX = clickX;
      moveSpeed = 165;
      behavior = 'walk';
      stateTimer = 2.4;
      applyCatClasses();
    }
  });

  // 1-Tap Quick Play Chips right below the Original Chatbox Arena
  document.querySelectorAll<HTMLButtonElement>('[data-arena-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = (btn.dataset.arenaAct || 'thinking') as CatBehavior;
      if (isChatArenaActive()) startBehavior(act);
    });
  });
  document.getElementById('fa-arena-random')?.addEventListener('click', () => {
    const ARENA_TRICKS: CatBehavior[] = ['thinking', 'blep', 'show_beans', 'tail_chase', 'yawn', 'airplane_ears', 'radar_ears', 'spready_toes', 'belly_trap', 'ear_wash', 'stretch', 'crab_walk', 'croissant_nap', 'chin_rub', 'lip_lick'];
    const pick = ARENA_TRICKS[Math.floor(Math.random() * ARENA_TRICKS.length)];
    if (isChatArenaActive()) startBehavior(pick);
  });

  // Natural-Language Chatbox Action Matcher — ask Noir to do tricks right in chat!
  function triggerChatKittyCommand(text: string) {
    if (!isChatArenaActive()) return;
    const lower = text.toLowerCase();
    const rules: [RegExp, CatBehavior][] = [
      [/\b(think|thinking|ponder)\b|思考|想想/, 'thinking'],
      [/\b(blep|tongue)\b|吐舌|舌頭/, 'blep'],
      [/\b(bean|beans|paw|paws)\b|肉球|腳掌/, 'show_beans'],
      [/\b(tail|spin)\b|追尾巴|尾巴/, 'tail_chase'],
      [/\b(yawn)\b|打哈欠/, 'yawn'],
      [/\b(nap|sleep|croissant)\b|睡覺|午睡/, 'croissant_nap'],
      [/\b(stretch)\b|伸懶腰/, 'stretch'],
      [/\b(groom|lick|wash)\b|理毛|舔/, 'ear_wash'],
      [/\b(airplane)\b|飛機耳/, 'airplane_ears'],
      [/\b(radar|ear|ears)\b|耳朵/, 'radar_ears'],
      [/\b(sneeze)\b|打噴嚏/, 'sneeze'],
      [/\b(belly|tummy)\b|翻肚|肚子/, 'belly_trap'],
      [/\b(crab)\b|螃蟹/, 'crab_walk'],
      [/\b(scratch|scar)\b|抓/, 'scratch_post'],
      [/\b(liquid)\b|液體/, 'liquid_cat'],
      [/\b(ekekek|chatter)\b/, 'ekekek'],
    ];
    for (const [re, act] of rules) {
      if (re.test(lower)) {
        startBehavior(act);
        return;
      }
    }
  }

  document.getElementById('fa-care-eat')?.addEventListener('click', () => playSpecificTrick('eat'));
  document.getElementById('fa-care-drink')?.addEventListener('click', () => playSpecificTrick('drink'));
  document.getElementById('fa-care-litter')?.addEventListener('click', () => playSpecificTrick('use_litter'));
  document.getElementById('fa-care-nap')?.addEventListener('click', () => playSpecificTrick('nap'));
  document.getElementById('fa-act-lucky')?.addEventListener('click', () => playSpecificTrick('lucky'));

  // Wire ALL manual action buttons in the Settings Popover!
  document.querySelectorAll<HTMLButtonElement>('[data-kitty-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = (btn.dataset.kittyAction || 'idle') as CatBehavior;
      if (act === 'yarn_play' && !(window as any).__kgYarn?.isEnabled?.()) {
        setSettingsOpen(false);
        narrate('🐾 Open /graph/ to watch me bat nodes & edges like yarn!', 'happy');
        return;
      }
      playSpecificTrick(act);
    });
  });

  const TRICKS: CatBehavior[] = ['thinking', 'blep', 'slow_blink', 'headbonk', 'yawn', 'lip_lick', 'ekekek', 'head_shake', 'chin_rub', 'sneeze', 'show_beans', 'spready_toes', 'screen_tap', 'belly_trap', 'bunny_kick', 'slow_poke', 'paw_shake', 'air_biscuits', 'ear_wash', 'hind_scratch', 'tail_dangle', 'liquid_cat', 'tightrope', 'curtain_peek', 'greebles', 'crab_walk', 'croissant_nap', 'side_flop', 'butt_wiggle', 'reading_buddy', 'airplane_ears', 'radar_ears', 'tail_chase', 'scratch_post', 'sniff_inspect', 'sunbeam_nap', 'startle', 'peek_hide', 'eat', 'drink', 'stair_step', 'climb', 'pounce', 'hiss', 'puff', 'arch', 'knead', 'groom', 'stretch', 'back_sit', 'loaf', 'lucky', 'nap'];
  let trickCursor = 0;
  function playRandomTrick() {
    const kg = (window as any).__kgYarn;
    if (kg?.isEnabled?.()) {
      playSpecificTrick('yarn_play');
      return;
    }
    const nextTrick = TRICKS[trickCursor % TRICKS.length];
    trickCursor++;
    playSpecificTrick(nextTrick);
  }
  document.getElementById('fa-rand-trick')?.addEventListener('click', playRandomTrick);
  document.getElementById('fa-act-trick')?.addEventListener('click', playRandomTrick);

  launcher?.addEventListener('pointerenter', () => {
    if (behavior === 'cling_cursor') return;
    // #8 Belly-Up Trap! 50% blissful purr / 50% playful bunny-kick ambush when hovering exposed tummy!
    if (behavior === 'belly_trap' && !isDragging) {
      if (Math.random() < 0.5) {
        startBehavior('bunny_kick');
        showEmote('🪤 *IT WAS A TRAP!! bunny kick!*', 1900);
        return;
      }
      isHappy = true;
      kittyBrain.recordPetting();
      showEmote('♥ *belly rub bliss~!*', 1900);
      applyCatClasses();
      return;
    }
    isHovered = true;
    if (behavior === 'nap') behavior = 'idle';
    launcher.classList.add('cat-curious', 'cat-head-tilt');
    if (hoverPurrTimer) window.clearTimeout(hoverPurrTimer);
    hoverPurrTimer = window.setTimeout(() => {
      if (isHovered && !isDragging) {
        isHappy = true;
        kittyBrain.recordPetting();
        bodyLang.onEvent('petting');
        const petRes = soundTactile.onPet();
        showEmote(petRes.emote, 1900);
        applyCatClasses();
      }
    }, 1250);
    applyCatClasses();
  });

  launcher?.addEventListener('pointerleave', () => {
    if (behavior === 'cling_cursor') return;
    isHovered = false;
    isHappy = false;
    if (hoverPurrTimer) { window.clearTimeout(hoverPurrTimer); hoverPurrTimer = null; }
    launcher.classList.remove('cat-curious', 'cat-head-tilt');
    applyCatClasses();
  });

  // -------------------------------------------------------------------------
  // Drag the Kitty
  //   Mouse / Pen (any screen width): press & drag immediately (pointer capture).
  //   Touch (phones / tablets): Tap = open chat · Hold ~0.28s = pick up kitty, then drag.
  //   A quick swipe across the kitty still scrolls the page normally (no touch-action: none!).
  // -------------------------------------------------------------------------
  function beginCatDrag(x: number, y: number) {
    setHiddenBehindSurface(null);
    if (behavior === 'cling_cursor') {
      behavior = 'idle';
      clingCooldownUntil = performance.now() + 3500;
    }
    isDragging = true;
    didDrag = false;
    activeLedge = null;
    climbTarget = null;
    stairQueue = [];
    vx = 0; vy = 0;
    startPtr = { x, y };
    startPos = { x: catX, y: catY };
    applyCatClasses();
  }

  function moveCatDrag(x: number, y: number, threshold = 6) {
    if (!isDragging || !launcher) return;
    const dx = x - startPtr.x;
    const dy = y - startPtr.y;
    if (!didDrag && Math.hypot(dx, dy) > threshold) didDrag = true;
    if (!didDrag) return;
    catX = startPos.x + dx;
    catY = startPos.y + dy;
    if (Math.abs(dx) > 2) launcher.classList.toggle('cat-facing-left', dx < 0);
    renderCatPosition();
  }

  // ---- Mouse / Pen ----
  launcher?.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return; // handled by touch events below
    if (e.button !== 0) return;
    beginCatDrag(e.clientX, e.clientY);
    try { launcher.setPointerCapture(e.pointerId); } catch {}
  });

  launcher?.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    moveCatDrag(e.clientX, e.clientY);
  });

  launcher?.addEventListener('pointercancel', (e) => {
    if (e.pointerType === 'touch') return;
    isDragging = false;
    didDrag = false;
    applyCatClasses();
  });

  // ---- Touch: tap to open, hold to pick up & drag ----
  const TOUCH_PICKUP_MS = 280;
  let touchStartPtr = { x: 0, y: 0 };
  let touchMoved = false;
  let touchPickupTimer: number | null = null;
  let touchDragActive = false;

  function clearTouchPickup() {
    if (touchPickupTimer !== null) {
      window.clearTimeout(touchPickupTimer);
      touchPickupTimer = null;
    }
  }

  launcher?.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartPtr = { x: t.clientX, y: t.clientY };
    touchMoved = false;
    touchDragActive = false;
    clearTouchPickup();
    touchPickupTimer = window.setTimeout(() => {
      touchPickupTimer = null;
      if (touchMoved) return;
      touchDragActive = true;
      beginCatDrag(touchStartPtr.x, touchStartPtr.y);
      launcher.classList.add('cat-lifted');
      try { navigator.vibrate?.(18); } catch {}
      showEmote('mrrp?', 900);
    }, TOUCH_PICKUP_MS);
  }, { passive: true });

  // Non-passive ONLY on the kitty itself so we can block page scroll while the kitty is lifted.
  launcher?.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (!t) return;
    if (touchDragActive) {
      if (e.cancelable) e.preventDefault();
      moveCatDrag(t.clientX, t.clientY, 2);
      return;
    }
    if (Math.hypot(t.clientX - touchStartPtr.x, t.clientY - touchStartPtr.y) > 10) {
      touchMoved = true; // user is scrolling the page -> let the browser scroll normally
      clearTouchPickup();
    }
  }, { passive: false });

  launcher?.addEventListener('touchend', (e) => {
    clearTouchPickup();
    if (touchDragActive) {
      if (e.cancelable) e.preventDefault(); // suppress synthetic click / pointerup open
      touchDragActive = false;
      launcher.classList.remove('cat-lifted');
      if (!didDrag) {
        // Held but didn't move -> treat as a gentle pet (same petting streak, slow-blink & haptics as PC!)
        isDragging = false;
        isHappy = true;
        kittyBrain.recordPetting();
        bodyLang.onEvent('petting');
        const petRes = soundTactile.onPet();
        showEmote(petRes.emote, 1600);
        applyCatClasses();
        window.setTimeout(() => { isHappy = false; applyCatClasses(); }, 1600);
        return;
      }
      finishCatDrag();
      return;
    }
    if (!touchMoved) {
      if (e.cancelable) e.preventDefault();
      setOpen(true);
    }
    touchMoved = false;
  });

  launcher?.addEventListener('touchcancel', () => {
    clearTouchPickup();
    launcher.classList.remove('cat-lifted');
    if (touchDragActive && didDrag) finishCatDrag();
    touchDragActive = false;
    isDragging = false;
    didDrag = false;
    touchMoved = true;
    applyCatClasses();
  });

  launcher?.addEventListener('contextmenu', (e) => {
    if (touchDragActive || touchPickupTimer !== null) e.preventDefault();
  });

  launcher?.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') return;
    if (!isDragging) return;
    try { launcher.releasePointerCapture(e.pointerId); } catch {}
    if (didDrag) {
      finishCatDrag();
    } else if (isChatArenaActive()) {
      // Clicking Noir while already inside the chatbox arena pets her right there!
      isDragging = false;
      isHappy = true;
      kittyBrain.recordPetting();
      bodyLang.onEvent('petting');
      const petRes = soundTactile.onPet();
      showEmote(petRes.emote, 1600);
      applyCatClasses();
      window.setTimeout(() => { isHappy = false; applyCatClasses(); }, 1600);
    } else {
      isDragging = false;
      setOpen(true);
    }
  });

  // Keyboard users (Enter / Space on the focused kitty) still open the chat
  launcher?.addEventListener('click', (e) => {
    if ((e as MouseEvent).detail === 0) setOpen(true);
  });

  function finishCatDrag() {
    isDragging = false;
    {
      const ledgesBelow = refreshLedges(true)
        .filter((l) => l.standY >= catY - 8 && catX >= l.left - 16 && catX <= l.right + 16)
        .sort((a, b) => a.standY - b.standY);
      activeLedge = ledgesBelow[0] || null;
      const targetGround = activeLedge ? activeLedge.standY : floorY();
      if (catY < targetGround - 6) {
        onGround = false;
        fallStartY = catY;
        flipTriggered = false;
        vy = 0; vx = 0;
        syncBodyFromLegacy();
        if (targetGround - catY >= 110) triggerMidAirFlip();
      } else {
        catY = targetGround; onGround = true; syncBodyFromLegacy(); renderCatPosition(1); triggerLandSquash();
        showEmote('mrrp!', 1200);
      }
      behavior = 'idle'; stateTimer = 1.8;
      applyCatClasses();
    }
  }

  // Phase 2: Global Event-Driven Mood Bridge (Publish ✓, Save ✓, Build Error ⚠️, LLM Thinking/Speaking, Reading Code, Idle)
  window.addEventListener('noir:event', (e: any) => {
    const type = e?.detail?.type as NoirEventType | undefined;
    if (!type) return;
    const res = bodyLang.onEvent(type);
    if (type === 'publish_success') soundTactile.playMeow();
    if (!_isWindowOpen() && !isDragging) {
      if (res.emote) showEmote(res.emote, 2400);
      if (res.triggerAction && roamEnabled && onGround) {
        startBehavior(res.triggerAction);
      }
    }
  });

  // Gentle user activity tracker + typing-rhythm ear twitches!
  const markUserActive = () => {
    lastUserActivityTs = performance.now();
    if (userIdleNotified) {
      userIdleNotified = false;
      bodyLang.onEvent('user_active');
    }
  };
  window.addEventListener('keydown', () => {
    markUserActive();
    if (launcher && !_isWindowOpen() && !isDragging && behavior !== 'nap') {
      launcher.classList.add('cat-typing-twitch');
      if (typingTwitchTimer) window.clearTimeout(typingTwitchTimer);
      typingTwitchTimer = window.setTimeout(() => launcher.classList.remove('cat-typing-twitch'), 180);
    }
  }, { passive: true });
  window.addEventListener('pointerdown', markUserActive, { passive: true });
  window.addEventListener('scroll', markUserActive, { passive: true });

  // Notice when the user inspects <pre> code blocks
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement | null;
    if (t?.closest?.('pre')) bodyLang.onEvent('reading_code');
  }, { passive: true });

  window.addEventListener('resize', () => {
    refreshDockClearance();
    invalidateViewportFloorCache();
    cachedArenaRect = null;
    envScanner.markDirty();
    if (_isWindowOpen()) {
      applyDesktopWindowLayout();
      syncMobileViewport();
      syncArenaConfinement();
    } else {
      if (onGround && !activeLedge) catY = floorY();
      syncActiveLedge();
      renderCatPosition(1);
    }
  });

  updateRoamBtnUI();
  applyCatSize();
  applyCatClasses();
  startRoamLoop();


  function toggleObjectById(id: string, force?: boolean): boolean {
    if (id === 'laser_pointer') {
      const next = force !== undefined ? force : !laserActive;
      setLaserActive(next);
      return laserActive;
    }
    if (id === 'yarn_ball') {
      toggleYarnBallToy(force);
      notifyUi();
      return yarnObj.active;
    }
    if (id === 'paper_box') {
      const on = objectRegistry.toggle('paper_box', force);
      if (on) {
        soundTactile.playChirp();
        narrate('📦 Paper Box dropped! Drag it anywhere — if I fits, I sits…', 'happy');
        if (!_isWindowOpen() && onGround) window.setTimeout(() => startBehavior('box_trap'), 280);
      } else {
        if (behavior === 'box_trap') startBehavior('idle');
        narrate('📦 Paper Box tucked away.', 'idle');
      }
      notifyUi();
      return on;
    }
    if (id === 'feather_wand') {
      const on = objectRegistry.toggle('feather_wand', force);
      if (on) {
        if (laserActive) setLaserActive(false);
        soundTactile.playChirp();
        narrate('🪶 Feather Wand ON! Wave your mouse for springy leaps!', 'happy');
        if (!_isWindowOpen()) startBehavior('chase_feather');
      } else {
        if (behavior === 'chase_feather') startBehavior('idle');
        narrate('🪶 Feather Wand put away.', 'idle');
      }
      notifyUi();
      return on;
    }
    if (id === 'catnip') {
      const next = force !== undefined ? force : !catnipObj.isActive();
      if (next) {
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 800;
        const nx = Math.max(60, Math.min(vw - 60, catX + (Math.random() < 0.5 ? -80 : 80)));
        const ny = Math.max(92, Math.min(vh * 0.28, 210));
        catnipObj.drop(nx, ny);
        objectRegistry.emit();
        soundTactile.playChirp();
        narrate('🌿 Catnip pinch dropped! *euphoric wiggle!*', 'happy');
        startBehavior('catnip_rush');
      } else {
        catnipObj.toggle(false);
        objectRegistry.emit();
        if (behavior === 'catnip_rush') startBehavior('idle');
        narrate('🌿 Catnip swept away.', 'idle');
      }
      notifyUi();
      return catnipObj.isActive();
    }
    const res = objectRegistry.toggle(id, force);
    notifyUi();
    return res;
  }

  function refillFoodAction() {
    refillCare('food');
    notifyUi();
  }

  function refillWaterAction() {
    refillCare('water');
    notifyUi();
  }

  function cleanLitterAction() {
    refillCare('litter');
    notifyUi();
  }

  const ARENA_TRICKS: CatBehavior[] = ['thinking', 'blep', 'show_beans', 'tail_chase', 'yawn', 'airplane_ears', 'radar_ears', 'spready_toes', 'belly_trap', 'ear_wash', 'stretch', 'crab_walk', 'croissant_nap', 'chin_rub', 'lip_lick', 'slow_blink', 'headbonk', 'hind_scratch', 'paw_shake', 'butt_wiggle', 'side_flop'];

  /** Interactive Kitty Talkback Engine: interprets typed text, performs matching action/object/voice, and returns feline text reply! */
  function talkToCat(rawText: string): string {
    const clean = String(rawText || '').trim();
    if (!clean) return '';
    pushFeedback('user', clean);
    const lower = clean.toLowerCase();
    const nm = getCatName();

    const respond = (reply: string, act?: CatBehavior, cue?: string) => {
      if (act) startBehavior(act);
      soundTactile.playBehaviorSound(cue || act || 'meow', true);
      showEmote(reply, 2600);
      if (feedbackLog[feedbackLog.length - 1]?.text !== reply) {
        pushFeedback('cat', reply, act);
      }
      return reply;
    };

    // Mode & coat commands
    if (/\b(calico|orange|tricolor)\b|三花/.test(lower)) {
      setCoat('calico');
      soundTactile.playBehaviorSound('meow', true);
      return `🧡 *fluffs warm Calico coat~* ${nm} is calico now!`;
    }
    if (/\b(obsidian|black\s*cat|void)\b|黑貓/.test(lower)) {
      setCoat('obsidian');
      soundTactile.playBehaviorSound('meow', true);
      return `🖤 *shimmers into sleek Obsidian fur~* ${nm} is obsidian now!`;
    }
    if (/\b(test\s*mode|test\s*loop|loop\s*mode|stop\s*random)\b|測試模式/.test(lower)) {
      setTestMode(true);
      return `🧪 Test Loop ON! Repeating "${testBehavior}" without random switching.`;
    }
    if (/\b(auto\s*mode|resume\s*roam|random\s*mode)\b|自動模式/.test(lower)) {
      setTestMode(false);
      return `🎲 Auto behavior ON! ${nm} will roam naturally again.`;
    }

    // Object commands
    if (/\b(box|cardboard)\b|紙箱/.test(lower)) {
      toggleObjectById('paper_box', true);
      return respond('📦 *hops toward the cardboard box!* If I fits, I sits~', 'box_trap', 'chirp');
    }
    if (/\b(yarn)\b|毛線/.test(lower)) {
      toggleObjectById('yarn_ball', true);
      return respond('🧶 *pupils dilate!* Bap bap! Watch me swat that yarn ball!', 'chase_yarn_toy', 'chirp');
    }
    if (/\b(catnip|nip)\b|貓草/.test(lower)) {
      toggleObjectById('catnip', true);
      return respond('🌿 *euphoric purrr!* Catnip bliss!!', 'catnip_rush', 'purr');
    }
    if (/\b(feather|wand)\b|逗貓棒/.test(lower)) {
      toggleObjectById('feather_wand', true);
      return respond('🪶 *ekekekek!* Wave the feather wand higher!', 'chase_feather', 'chirp');
    }
    if (/\b(laser|red\s*dot)\b|雷射/.test(lower)) {
      toggleObjectById('laser_pointer', true);
      return respond('🔴 *LOCKED ON!* I will catch that elusive red dot!', 'predator_stare', 'chirp');
    }

    // OOP ActionRegistry match first (prioritizes cloned custom stickers & user-tuned keywords!)
    const matchedAction = actionRegistry.matchTalkback(clean);
    if (matchedAction) {
      startBehavior(matchedAction.id);
      if (matchedAction.sound.enabled) playActionSound(matchedAction, true);
      const reply = matchedAction.talkbackReply || matchedAction.pickEmote();
      showEmote(reply, 2600);
      if (feedbackLog[feedbackLog.length - 1]?.text !== reply) {
        pushFeedback('cat', reply, matchedAction.id);
      }
      return reply;
    }

    // Rich 58-behavior talkback rules (fallback for phrasing variants)
    const talkRules: Array<[RegExp, CatBehavior, string, string?]> = [
      [/\b(slow\s*blink|i\s*love\s*you|love\s*you|kiss)\b|愛你|眨眼/, 'slow_blink', '💕 *slow blink…* That means I love you in cat~', 'purr'],
      [/\b(headbonk|bonk|boop|bunt|forehead)\b|磨蹭|蹭頭/, 'headbonk', '🥰 *boop!* Gentle headbonk right onto your hand ♥', 'purr'],
      [/\b(hind\s*scratch|itch|itchy|ear\s*scratch)\b|抓癢|抓耳朵/, 'hind_scratch', '🦵 *thump thump thump~* Ahh, right behind the ear!', 'chirp'],
      [/\b(paw\s*shake|wet\s*paw|flick|ew)\b|甩手|濕腳/, 'paw_shake', '💦 *flick flick!* Ew, was that a drop of water?!', 'chirp'],
      [/\b(butt\s*wiggle|wiggle|calibrat)\b|扭屁股/, 'butt_wiggle', '🎯 *wiggle wiggle…* Calibrating precision pounce!', 'chirp'],
      [/\b(side\s*flop|flop|trust\s*flop|collapse)\b|側躺|倒下/, 'side_flop', '🫠 *PLOP!* Maximum trust flop right beside you~', 'purr'],
      [/\b(blep|tongue)\b|吐舌|舌頭/, 'blep', '😛 *blep…* Oops, forgot to put my tongue back in~', 'chirp'],
      [/\b(bean|beans|toe\s*beans)\b|肉球|腳掌/, 'show_beans', '🐾 *behold the pink toe beans!* Only 1 poke allowed~', 'chirp'],
      [/\b(spready|stretch\s*toes)\b/, 'spready_toes', '🖐️ *spready toes!!* Maximum bean ventilation!', 'chirp'],
      [/\b(belly|tummy|rub)\b|翻肚|肚子/, 'belly_trap', '🪤 *shows fluffy belly…* Definitely not a trap. Probably.', 'purr'],
      [/\b(bunny\s*kick|kick)\b|兔踢/, 'bunny_kick', '🐇 *kick kick kick!* Take that, imaginary prey!', 'chirp'],
      [/\b(zoomie|zoom|sprint|run|fast)\b|暴衝|跑酷/, 'zoomie', '⚡ *NYOOM!!* 3AM zoomie protocol engaged!', 'chirp'],
      [/\b(tail|spin|chase\s*tail)\b|追尾巴/, 'tail_chase', '🌀 *spins in circles!* Why does my tail keep escaping?!', 'chirp'],
      [/\b(yawn|sleepy|tired)\b|打哈欠|想睡/, 'yawn', '🥱 *biiiiig fang yawn~* Nap o’clock soon?', 'meow'],
      [/\b(sneeze|achoo)\b|噴嚏/, 'sneeze', '🤧 *ACHOO!!* Bless me~', 'chirp'],
      [/\b(ekekek|chatter|bird)\b|叫聲/, 'ekekek', '🗣️ *ek-ek-ek-ek!* Did you see that bird outside?!', 'chirp'],
      [/\b(chin\s*rub|mark)\b|蹭下巴/, 'chin_rub', '🥰 *rubs chin on page* Officially mine now ♥', 'purr'],
      [/\b(knock|cup|mug|coffee)\b|推倒|杯子/, 'knock_off', '☕ *stares you dead in the eye…* *tap!* Gravity still works.', 'chirp'],
      [/\b(air\s*biscuit|biscuit|knead)\b|踩奶|踏踏/, 'knead', '🥐 *knead knead~* Baking fresh biscuits just for you ♥', 'purr'],
      [/\b(ear\s*wash|groom|clean|lick)\b|理毛|洗臉/, 'ear_wash', '🧼 *lick lick~* Keeping my fur observatory-clean!', 'purr'],
      [/\b(eat|food|feed|hungry|snack|treat|fish)\b|吃飯|餓|零食/, 'eat', '🐟 *nom nom crunch!* Delicious kibble +⚡!', 'meow'],
      [/\b(drink|water|milk|thirsty)\b|喝水|牛奶/, 'drink', '🥛 *lap lap lap~* Refreshing!', 'chirp'],
      [/\b(litter|poop|scoop)\b|貓砂/, 'use_litter', '🪣 *dig dig~* Neat and tidy!', 'chirp'],
      [/\b(nap|sleep|croissant|bed|zzz)\b|睡覺|午睡/, 'croissant_nap', '🥐 *curls into a warm croissant~ zZz*', 'purr'],
      [/\b(stretch)\b|伸懶腰/, 'stretch', '🧘 *biiiig stretch!* Ooooh, that felt good~', 'purr'],
      [/\b(hiss|angry|mad|spicy)\b|哈氣|生氣/, 'hiss', '😾 *HSSS!!* Spicy kitty mode activated!', 'hiss'],
      [/\b(puff|poof|scare|boo|cucumber|startle)\b|嚇|炸毛/, 'startle', '😳 *BOING?!* Don’t sneak up on me like that!', 'chirp'],
      [/\b(crab)\b|螃蟹/, 'crab_walk', '🦀 *arched sideways crab hop!* Fear me!!', 'chirp'],
      [/\b(greeble|ghost|bug)\b|看不見/, 'greebles', '👻 *stares at empty wall!* GREEBLES DETECTED!', 'chirp'],
      [/\b(loaf|bread)\b|吐司|母雞蹲/, 'loaf', '🍞 *tucks all four paws neatly.* 10/10 artisan loaf.', 'purr'],
      [/\b(lucky|fortune|money)\b|招財/, 'lucky', '💰 *beckons with lucky paw~* Good fortune incoming!', 'meow'],
      [/\b(think|ponder|hmm)\b|思考/, 'thinking', '💭 *hmm…* Deep feline contemplation in progress…', 'purr'],
      [/\b(airplane)\b|飛機耳/, 'airplane_ears', '✈️ *flattens ears sideways.* Ready for takeoff!', 'chirp'],
      [/\b(radar|listen|hear)\b|雷達耳/, 'radar_ears', '📡 *swivels ears 180°.* Did someone open a treat bag?', 'chirp'],
      [/\b(liquid|melt)\b|液體/, 'liquid_cat', '💧 *melts smoothly into a puddle.* Cats are non-Newtonian fluids.', 'purr'],
      [/\b(scratch)\b|抓/, 'scratch_post', '🐾 *scritch scratch!* Sharpening my claws on this card~', 'chirp'],
      [/\b(meow|speak|say\s*hi|hello|hey|hi)\b|喵|你好|哈囉/, 'slow_blink', `🐱 Meow~! Hi! I'm ${nm} (${coatState} coat, ${Math.round(energy)}% energy).`, 'meow'],
      [/\b(good\s*(cat|kitty|girl|boy)|cute|pet|pat|adorable)\b|乖|可愛|摸/, 'headbonk', `♥ *purrrrrr~* Thank you!! *leans into pets*`, 'purr'],
    ];

    for (const [re, act, reply, cue] of talkRules) {
      if (re.test(lower)) {
        return respond(reply, act, cue);
      }
    }

    const fallbacks: Array<[CatBehavior, string]> = [
      ['thinking', `🐱 *tilts head at "${clean.slice(0, 32)}"* Mrrp? Try "blep", "headbonk", "slow blink", "drop box", or "calico"!`],
      ['slow_blink', `🐱 *chirps mrrp~* I heard "${clean.slice(0, 32)}"! (${Math.round(energy)}% energy · ${coatState} coat)`],
      ['headbonk', `🐱 *purrs softly~* "${clean.slice(0, 32)}" sounds interesting! Ask me to do any of my 58 behaviors!`],
    ];
    const [fbAct, fbReply] = fallbacks[feedbackSeq % fallbacks.length];
    return respond(fbReply, fbAct, 'meow');
  }

  // Initial friendly greeting in talkback log
  pushFeedback('cat', `🐱 Mrrp~ I'm ${catNameState} (${coatState} coat). Type a command or tap any behavior below!`);

  const uiPanelCleanups: Array<() => void> = [];

  let destroyed = false;
  return {
    apiVersion: 1,
    bodyLang,
    objects: objectRegistry,
    actions: actionRegistry,
    exportActionPack: (packName?: string) => actionRegistry.exportPack(packName),
    importActionPack: (raw: string | ActionStickerPack) => actionRegistry.importPack(raw),
    getName: () => getCatName(),
    setName: (name: string) => setCatName(name),
    getCoat: () => coatState,
    setCoat: (coat: HttycCoat) => setCoat(coat),
    isTestMode: () => testMode,
    setTestMode: (on: boolean) => setTestMode(on),
    getTestBehavior: () => testBehavior,
    talkToCat: (text: string) => talkToCat(text),
    getFeedbackLog: () => feedbackLog.slice(),
    getLastFeedback: () => feedbackLog[feedbackLog.length - 1]?.text || '',
    registerSound: (cueOrBehavior: string, spec: string | HttycSoundSpec) => soundTactile.registerSound(cueOrBehavior, spec),
    playSound: (cueOrBehavior = 'meow', force = true) => soundTactile.playBehaviorSound(cueOrBehavior, force),
    getCareMode: () => careMode,
    setCareMode: (m: HttycCareMode) => setCareMode(m),
    isCursorTrackEnabled: () => cursorTrackEnabled,
    setCursorTrackEnabled: (on: boolean) => setCursorTrackEnabled(on),
    toggleObject: (id: string, force?: boolean) => toggleObjectById(id, force),
    subscribe: (cb: () => void) => {
      uiListeners.add(cb);
      return () => uiListeners.delete(cb);
    },
    mountPlaygroundArena: (container: HTMLElement | null, arenaOpts?: PlaygroundArenaOptions) => {
      const cleanup = mountPlaygroundArena(container, {
        objects: objectRegistry,
        actions: actionRegistry,
        getActiveActionId: () => activeActionId,
        previewActionSound: (id: string) => {
          const act = actionRegistry.get(id);
          if (!act) return;
          if (!soundTactile.isEnabled()) soundTactile.setEnabled(true);
          playActionSound(act, true);
          notifyUi();
        },
        getName: () => getCatName(),
        getCoat: () => coatState,
        setCoat: (c: HttycCoat) => setCoat(c),
        getCareMode: () => careMode,
        setCareMode: (m: HttycCareMode) => setCareMode(m),
        isTestMode: () => testMode,
        setTestMode: (on: boolean) => setTestMode(on),
        getTestBehavior: () => testBehavior,
        talkToCat: (text: string) => talkToCat(text),
        getFeedbackLog: () => feedbackLog.slice(),
        isStageConfined: () => playgroundStageConfined,
        setStageConfined: (confined: boolean, stageEl: HTMLElement) => {
          playgroundStageConfined = confined;
          stageArenaEl = confined ? stageEl : (opts.stageArenaEl ?? null);
          cachedArenaRect = null;
          if (confined && !(stageEl as any).__httycArenaBound) {
            (stageEl as any).__httycArenaBound = true;
            stageEl.addEventListener('pointerdown', (e: any) => {
              if (!playgroundStageConfined) return;
              if ((e.target as HTMLElement)?.closest?.('button')) return;
              const b = catBounds();
              targetX = Math.max(b.minX, Math.min(b.maxX, e.clientX - catW / 2));
              startBehavior(Math.abs(targetX - catX) > 45 ? 'walk' : 'headbonk');
            });
          }
          syncArenaConfinement(false);
          notifyUi();
        },
        toggleObject: (id: string) => toggleObjectById(id),
        startBehavior: (act: string) => { startBehavior(act as CatBehavior); notifyUi(); },
        playRandomTrick: () => { playRandomTrick(); notifyUi(); },
        getCurrentBehavior: () => behavior,
        subscribe: (cb) => { uiListeners.add(cb); return () => uiListeners.delete(cb); },
      }, arenaOpts);
      uiPanelCleanups.push(cleanup);
      return cleanup;
    },
    mountCareDock: (container: HTMLElement | null) => {
      const cleanup = mountCareDockPanel(container, {
        objects: objectRegistry,
        isCareDockOn: () => careDockOn,
        getCareLevels: () => ({ food: care.food, water: care.water, litter: care.litter }),
        refillFood: refillFoodAction,
        refillWater: refillWaterAction,
        cleanLitter: cleanLitterAction,
        toggleObject: (id: string) => toggleObjectById(id),
        subscribe: (cb) => { uiListeners.add(cb); return () => uiListeners.delete(cb); },
      });
      uiPanelCleanups.push(cleanup);
      return cleanup;
    },
    mountTrickBar: (container: HTMLElement | null) => {
      const cleanup = mountTrickBarPanel(container, {
        startBehavior: (act: string) => {
          if (isChatArenaActive() || !_isWindowOpen()) startBehavior(act as CatBehavior);
          else playSpecificTrick(act as CatBehavior);
        },
        playArenaRandomTrick: () => {
          const pick = ARENA_TRICKS[Math.floor(Math.random() * ARENA_TRICKS.length)];
          if (isChatArenaActive() || !_isWindowOpen()) startBehavior(pick);
          else playSpecificTrick(pick);
        },
      });
      uiPanelCleanups.push(cleanup);
      return cleanup;
    },
    mountConfigPanel: (container: HTMLElement | null, panelOpts?: ConfigPanelOptions) => {
      const cleanup = mountConfigPanel(
        container,
        {
          objects: objectRegistry,
          getName: () => getCatName(),
          setName: (n: string) => setCatName(n),
          getCoat: () => coatState,
          setCoat: (c: HttycCoat) => setCoat(c),
          isTestMode: () => testMode,
          setTestMode: (on: boolean) => setTestMode(on),
          getCareMode: () => careMode,
          setCareMode: (m: HttycCareMode) => setCareMode(m),
          isCursorTrackEnabled: () => cursorTrackEnabled,
          setCursorTrackEnabled: (on: boolean) => setCursorTrackEnabled(on),
          isCareDockOn: () => careDockOn,
          toggleCareDock: () => {
            careDockOn = !careDockOn;
            try { localStorage.setItem(CARE_DOCK_KEY, careDockOn ? '1' : '0'); } catch {}
            applyCareDockUI();
            if (!careDockOn && behavior === 'mad_demand') startBehavior('idle');
            narrate(careDockOn ? '🐾 Care Dock ON (Food, Water & Litter active!)' : '🐾 Care Dock hidden.', 'idle');
          },
          isRoamEnabled: () => roamEnabled,
          toggleRoam: () => toggleRoam(),
          isSoundEnabled: () => soundTactile.isEnabled(),
          toggleSound: () => {
            const next = soundTactile.setEnabled(!soundTactile.isEnabled());
            notifyUi();
            narrate(next ? '🔊 Real cat sounds (meow.mp3) enabled!' : '🔇 Cat sounds muted.', 'idle');
          },
          playMeowTest: () => {
            if (!soundTactile.isEnabled()) soundTactile.setEnabled(true);
            else soundTactile.playMeow(true);
            showEmote('🐱 *meow~!*', 1600);
            notifyUi();
          },
          getSizeLabel: () => SIZE_PRESETS[sizeIdx]?.label || 'M',
          stepSize: (delta: -1 | 1) => {
            sizeIdx = Math.max(0, Math.min(SIZE_PRESETS.length - 1, sizeIdx + delta));
            try { localStorage.setItem(CAT_SIZE_KEY, String(SIZE_PRESETS[sizeIdx].h)); } catch {}
            applyCatSize();
          },
          getEnergy: () => energy,
          playSpecificTrick: (act: string) => playSpecificTrick(act as CatBehavior),
          playRandomTrick,
          toggleObject: (id: string) => toggleObjectById(id),
          subscribe: (cb) => { uiListeners.add(cb); return () => uiListeners.delete(cb); },
        },
        panelOpts
      );
      uiPanelCleanups.push(cleanup);
      return cleanup;
    },
    syncArena: (preservePos = false) => syncArenaConfinement(preservePos),
    applyCareDockUI,
    syncCareUI: (force = false) => syncCareUI(force),
    applyCatClasses,
    applyCatSize,
    updateRoamBtnUI,
    startBehavior: (act: string) => startBehavior(act as CatBehavior),
    playSpecificTrick: (act: string) => playSpecificTrick(act as CatBehavior),
    playRandomTrick,
    triggerChatCommand: (text: string) => triggerChatKittyCommand(text),
    setLaserActive: (on: boolean) => setLaserActive(on),
    isLaserActive: () => laserActive,
    isRoamEnabled: () => roamEnabled,
    setRoamEnabled: (on: boolean) => {
      roamEnabled = Boolean(on);
      try { localStorage.setItem(ROAM_KEY, roamEnabled ? '1' : '0'); } catch {}
      updateRoamBtnUI();
    },
    setTheme: (theme: 'light' | 'dark') => {
      rootEl?.setAttribute?.('data-httyc-theme', theme);
      if (launcher) launcher.setAttribute('data-httyc-theme', theme);
    },
    setVisible: (visible: boolean) => {
      document.documentElement?.setAttribute?.('data-cat-hidden', visible ? '0' : '1');
      if (launcher) launcher.classList.toggle('hidden', !visible && !isChatArenaActive());
    },
    showEmote: (text: string, durationMs = 1900) => showEmote(text, durationMs),
    setMood: (mood: HttycMood) => {
      if (mood === 'thinking' || mood === 'working') bodyLang.onEvent('llm_thinking');
      else if (mood === 'speaking') bodyLang.onEvent('llm_speaking');
      else if (mood === 'alert') bodyLang.onEvent('api_error');
      else if (mood === 'happy') bodyLang.onEvent('publish_success');
      else if (mood === 'idle') bodyLang.onEvent('user_active');
    },
    goTo: async (target: Element | Range | null, goOpts: HttycGoToOptions = {}) => {
      if (!target) {
        clearGuideRing();
        return true;
      }
      const rect = readTargetRect(target);
      if (!rect) return false;
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      if (rect.bottom < -40 || rect.top > vh + 40 || rect.right < -40 || rect.left > vw + 40) {
        return false;
      }
      if (goOpts.mark !== false) {
        clearGuideRing();
        guideTarget = target;
        ensureGuideRing(rect);
        guideRaf = requestAnimationFrame(keepGuideRingSynced);
      }
      // Pick best uncluttered side beside target within viewport
      const rightSpace = vw - rect.right;
      const desiredX = rightSpace >= catW + 14
        ? rect.right + 10
        : rect.left >= catW + 14
          ? rect.left - catW - 10
          : Math.max(8, Math.min(vw - catW - 8, rect.left + rect.width * 0.5 - catW * 0.5));
      const b = catBounds();
      targetX = Math.max(b.minX, Math.min(b.maxX, desiredX));
      const targetStandY = Math.max(b.minY, Math.min(b.maxY, rect.bottom - catH));
      if (onGround && !isChatArenaActive() && catY - targetStandY > 36 && catY - targetStandY <= 260) {
        // Physical parabolic hop toward an elevated target — zero teleporting!
        const jumpPlan = kittyPhysics.solveJumpTrajectory(body, targetX, targetStandY, null, 36);
        if (jumpPlan) {
          onGround = false;
          body.onGround = false;
          vx = jumpPlan.vx;
          vy = jumpPlan.vy;
          fallStartY = catY;
          syncBodyFromLegacy();
          showEmote(goOpts.say || '*hop!*', goOpts.ttlMs ?? 2600);
          launcher?.classList.toggle('cat-facing-left', desiredX > rect.left);
          applyCatClasses();
          return true;
        }
      }
      launcher?.classList.toggle('cat-facing-left', desiredX > rect.left);
      moveSpeed = 240;
      behavior = 'walk';
      stateTimer = 2.6;
      aimHeadAt(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, true);
      applyCatClasses();
      if (goOpts.say) showEmote(goOpts.say, goOpts.ttlMs ?? 3000);
      return true;
    },
    onWindowStateChange: (open: boolean) => {
      if (open && laserActive) setLaserActive(false);
      applyCareDockUI();
      applyCatClasses();
      if (open) {
        requestAnimationFrame(() => syncArenaConfinement());
      } else {
        syncArenaConfinement();
        if (roamEnabled && !testMode) {
          const kg = (window as any).__kgYarn;
          if (kg?.isEnabled?.()) startBehavior('yarn_play', true);
          else startBehavior(Math.random() < 0.5 ? 'stretch' : 'walk', true);
        }
      }
    },
    getState: () => ({
      behavior,
      energy: Math.round(energy),
      x: Math.round(catX),
      y: Math.round(catY),
      roam: roamEnabled,
      laser: laserActive,
      coat: coatState,
      testMode,
    }),
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      clearGuideRing();
      stopRoamLoop();
      objectRegistry.destroy();
      for (const fn of uiPanelCleanups) { try { fn(); } catch {} }
      uiPanelCleanups.length = 0;
      uiListeners.clear();
      for (const id of [
        'fa-launcher', 'fa-paw-trail', 'fa-scratch-layer', 'fa-yarn-ball',
        'fa-box-prop', 'fa-feather-prop', 'fa-catnip-prop', 'fa-cup-prop',
        'fa-laser-dot', 'fa-laser-banner',
      ]) {
        document.getElementById(id)?.remove?.();
      }
    },
  };
}
