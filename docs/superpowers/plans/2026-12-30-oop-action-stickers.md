# OOP Cat Actions & LINE-Sticker Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor all 58 HTTYC cat actions into OOP `CatAction` instances managed by `ActionRegistry`, wired into the runtime/audio/talkback engine and exposed as a LINE-Sticker-style visual browser with an inline per-action tuner, pose cloner, and JSON pack export/import.

**Architecture:** Introduce `packages/actions/` (`CatAction`, `ActionRegistry`, `defaultActions`) as the single source of truth for action metadata, emotes, talkback keywords/replies, durations, auto-roam weights, and per-action sound configs. Wire `apps/embed/runtime.ts` and `SoundAndTactile` to consume `ActionRegistry`, replace the plain button grid in `PlaygroundArena.ts` with a lazy-loaded LINE-Sticker grid + inline `StickerInspector.ts`, bundle sticker GIFs into `dist/stickers/`, and sync into Purrfolio.

**Tech Stack:** TypeScript (strict ESM), esbuild, zero external runtime dependencies, Node built-in `node:test`, Astro 5 (host sync in Purrfolio), Playwright/CDP headless Chromium verification.

**Spec:** `docs/superpowers/specs/2026-12-30-oop-action-stickers-design.md`

## Global Constraints
- `dist/httyc.es.js` must remain **zero runtime dependencies**; `three` stays optional in `dist/httyc-3d.es.js`.
- `apiVersion` stays `1`; all new `HttycHandle` members (`actions`, `exportActionPack`, `importActionPack`) are strictly additive.
- Custom uploaded audio Data URLs are capped at `<= 512 * 1024` bytes (`512 KB`) to avoid `localStorage` quota errors.
- Cat sounds remain muted by default (`noir_sound_on_v1`) until enabled by the user.
- Sticker preview `<img>` elements MUST use `loading="lazy"` and `decoding="async"` so initial page load stays zero-jank.
- All UI controls inherit HTTYC CSS theme variables (`--card`, `--surface`, `--line`, `--ink`, `--accent`, `--ok`) cleanly on both PC (`1280×800`) and Phone (`390×844`).

## Review Focus
- **Corrupt / oversized `importPack` JSON or `localStorage` payload:** Must never throw uncaught exceptions or wipe built-in 58 actions; returns `{ ok: false, error }` on invalid JSON/schema and ignores unknown fields cleanly.
- **Disabling all autonomous actions (`enabled = false` or `autoWeight = 0` for every action):** `pickWeightedAutoAction()` must safely fall back to `'idle'` without division-by-zero or infinite recursion.
- **Deleting or playing a cloned custom sticker (`custom_*`):** `startBehavior(customId)` must animate using `action.basePose` (in both 2.5D CSS classes and 3D `Noir3DRenderer`) while displaying the custom sticker's emotes, duration, sound, and talkback reply; deleting the active custom sticker must cleanly fall back to `'idle'` (and reset `testBehavior` if locked).
- **Audio file upload > 512 KB or non-audio file:** Sticker Inspector must reject cleanly with an inline status message and keep the existing sound intact.
- **Empty emotes or empty keywords after user editing:** `pickEmote()` must fall back safely to `action.title` (never `undefined`), and empty/whitespace-only keywords must be stripped so they never match every user sentence in `talkToCat`.

---

### Task 1: OOP `CatAction`, `defaultActions` & `ActionRegistry` Core

**Files:**
- Create: `/home/ubuntu/Desktop/HTTYC/packages/actions/CatAction.ts`
- Create: `/home/ubuntu/Desktop/HTTYC/packages/actions/defaultActions.ts`
- Create: `/home/ubuntu/Desktop/HTTYC/packages/actions/ActionRegistry.ts`
- Create: `/home/ubuntu/Desktop/HTTYC/packages/actions/index.ts`
- Modify: `/home/ubuntu/Desktop/HTTYC/apps/embed/index.ts`
- Modify: `/home/ubuntu/Desktop/HTTYC/scripts/build.mjs`
- Test: `/home/ubuntu/Desktop/HTTYC/tests/httyc.test.mjs`

**Interfaces:**
- Consumes: `HttycSoundSpec` from `packages/core/SoundAndTactile.ts`, `BEHAVIOR_WARDROBE` from `packages/ui/behaviors.ts`.
- Produces:
  - `export type ActionSoundConfig = { cue?: string; url?: string; volume: number; playbackRate: number; maxDurationMs: number; enabled: boolean }`
  - `export interface CatActionConfig { id: string; basePose: string; title: string; category: string; caption: string; emotes: string[]; talkbackReply: string; keywords: string[]; durationSec: number; autoWeight: number; enabled: boolean; sound: ActionSoundConfig; previewUrl?: string; custom?: boolean }`
  - `export interface CatActionPatch` (partial editable fields of `CatActionConfig`)
  - `export class CatAction` with `pickEmote(): string`, `matchesText(input: string): boolean`, `update(patch: CatActionPatch): void`, `reset(): void`, `isCustomized(): boolean`, `toJSON(): CatActionConfig`
  - `export class ActionRegistry` with constructor `(opts?: { storageKey?: string; stickerBaseUrl?: string; defaultSoundUrl?: string })`, `list(category?: string): CatAction[]`, `categories(): string[]`, `get(id: string): CatAction | undefined`, `update(id: string, patch: CatActionPatch): CatAction | null`, `reset(id?: string): void`, `clone(sourceId: string, overrides?: CatActionPatch): CatAction | null`, `removeCustom(id: string): boolean`, `matchTalkback(text: string): CatAction | null`, `pickWeightedAutoAction(candidateIds: string[]): string | null`, `exportPack(packName?: string): ActionStickerPack`, `importPack(raw: string | ActionStickerPack): { ok: boolean; imported: number; error?: string }`, `onChange(cb: () => void): () => void`

- [ ] **Step 1: Write failing unit tests in `/home/ubuntu/Desktop/HTTYC/tests/httyc.test.mjs`**

Add tests asserting:
1. `new ActionRegistry()` seeds all 58 built-in `CatAction` instances across 4 categories, each with non-empty `title`, `basePose`, `emotes`, `durationSec > 0`, and valid `sound`.
2. `reg.update('blep', { emotes: ['😛 custom blep!'], durationSec: 5.5, sound: { playbackRate: 1.35, volume: 0.6 }, keywords: ['superblep', '   '] })` updates the instance, marks `isCustomized() === true`, strips whitespace keywords, matches `'please superblep now'` via `matchTalkback`, and `reg.reset('blep')` restores defaults cleanly.
3. `reg.clone('headbonk', { title: '💥 Mega Bonk', emotes: ['BONK!'], keywords: ['megabonk'] })` creates a `custom: true` action with `basePose === 'headbonk'`, retrievable via `get()` and `matchTalkback('megabonk')`, and removable via `removeCustom(id)` (while `removeCustom('blep')` returns `false`).
4. `exportPack()` → `importPack(json)` round-trips tuned built-ins and cloned custom stickers into a fresh `ActionRegistry`, while `importPack('{bad json')` returns `{ ok: false, imported: 0, error: ... }` without mutating existing actions.
5. `pickWeightedAutoAction(['blep', 'yawn'])` returns `null` safely when all candidates have `enabled: false` or `autoWeight: 0`, and `pickEmote()` falls back to `action.title` if `emotes` is set to `[]`.

- [ ] **Step 2: Run `npm run build && npm test` to verify new tests fail**

Run: `cd /home/ubuntu/Desktop/HTTYC && npm run build && npm test`
Expected: FAIL (`ActionRegistry` not exported).

- [ ] **Step 3: Implement `packages/actions/CatAction.ts`, `defaultActions.ts`, `ActionRegistry.ts`, `index.ts` and export from `apps/embed/index.ts`**

- Seed `defaultActions.ts` from all 58 entries in `BEHAVIOR_WARDROBE` with sensible default `emotes`, `talkbackReply`, `keywords`, `durationSec`, `autoWeight`, and `sound` (`cue: 'meow' | 'chirp' | 'purr'`, `volume`, `playbackRate`, `maxDurationMs`, `enabled: true`).
- Validate and clamp numeric inputs (`durationSec` `0.5–30`, `autoWeight` `0–5`, `volume` `0–1`, `playbackRate` `0.5–2.0`, `maxDurationMs` `150–6000`) inside `CatAction.update()`.
- Guard `localStorage` access with `try/catch` and cap custom `sound.url` data-URIs at `512 * 1024` chars.
- Update `scripts/build.mjs` to copy `docs/gifs/*.gif` (excluding `3d_*.gif`) to `dist/stickers/` and add `ActionRegistry` / `CatAction` / `ActionStickerPack` declarations to `dist/index.d.ts`.

- [ ] **Step 4: Run `npm run build && npm test` to verify all tests pass**

Run: `cd /home/ubuntu/Desktop/HTTYC && npm run build && npm test`
Expected: PASS (all existing + new ActionRegistry tests green; `dist/stickers/` populated with 58 GIFs).

- [ ] **Step 5: Commit Task 1**

```bash
git -C /home/ubuntu/Desktop/HTTYC add packages/actions apps/embed/index.ts scripts/build.mjs tests/httyc.test.mjs dist
git -C /home/ubuntu/Desktop/HTTYC commit -m "feat(actions): add OOP CatAction & ActionRegistry with JSON sticker packs"
```

---

### Task 2: Wire `ActionRegistry` into Runtime, Audio, Test Loop & Talkback

**Files:**
- Modify: `/home/ubuntu/Desktop/HTTYC/apps/embed/runtime.ts`
- Modify: `/home/ubuntu/Desktop/HTTYC/packages/core/SoundAndTactile.ts`
- Modify: `/home/ubuntu/Desktop/HTTYC/scripts/build.mjs` (`.d.ts` handle methods)
- Test: `/home/ubuntu/Desktop/HTTYC/tests/httyc.test.mjs`

**Interfaces:**
- Consumes: `ActionRegistry`, `CatAction`, `ActionStickerPack` from `packages/actions/index.ts`.
- Produces on `HttycMountOptions`: `stickerBaseUrl?: string`.
- Produces on `HttycHandle`:
  - `readonly actions: ActionRegistry`
  - `exportActionPack(name?: string): ActionStickerPack`
  - `importActionPack(raw: string | ActionStickerPack): { ok: boolean; imported: number; error?: string }`
- Produces on `SoundAndTactile`: `playSpec(spec: HttycSoundSpec, force?: boolean): boolean` so `ActionRegistry` per-action sound configs play directly with their tuned `url`, `volume`, `playbackRate`, and `maxDurationMs`.

- [ ] **Step 1: Add `playSpec` unit test in `/home/ubuntu/Desktop/HTTYC/tests/httyc.test.mjs`**

Assert `SoundAndTactile.prototype.playSpec` exists and returns `false` cleanly when muted (respecting muted-by-default constraint).

- [ ] **Step 2: Wire `SoundAndTactile.playSpec` and `ActionRegistry` into `apps/embed/runtime.ts`**

- Instantiate `const actionRegistry = new ActionRegistry({ storageKey: ..., stickerBaseUrl: opts.stickerBaseUrl ?? '/images/httyc/stickers/', defaultSoundUrl: ... })` and subscribe `actionRegistry.onChange(notifyUi)`.
- Track `activeActionId: string` alongside `behavior: CatBehavior`:
  - When `startBehavior(actOrActionId, fromAuto)` receives a built-in or cloned custom action ID, look up `const actionObj = actionRegistry.get(actOrActionId)`.
  - Resolve `const pose = (actionObj?.basePose || actOrActionId) as CatBehavior` so custom cloned stickers drive the exact 2.5D CSS class & 3D `Noir3DRenderer` animation cleanly!
  - Apply `actionObj`'s tuned `durationSec` (`stateTimer`), `pickEmote()` (when customized or for cloned actions, overriding the default emote), and play `actionObj.sound` via `soundTactile.playSpec(...)` when `actionObj.sound.enabled` (respecting `soundTactile.isEnabled()`).
  - If an active cloned sticker is deleted via `removeCustom`, reset `activeActionId` & `testBehavior` safely to `'idle'` / `'blep'`.
- In `chooseNextState()`: if `!testMode`, check `actionObj.enabled` & `actionObj.autoWeight` — if an intent was disabled (`enabled === false` or `autoWeight <= 0`), pick an enabled weighted fallback from `actionRegistry.pickWeightedAutoAction(...)` (or `'idle'` if all disabled).
- In `talkToCat(rawText)`: check `actionRegistry.matchTalkback(clean)` first (prioritizing custom/tuned stickers' keywords & replies) before falling back to object/mode/default rules!
- Pass `actions: actionRegistry` and `previewActionSound(id)` into `mountPlaygroundArena(...)`.

- [ ] **Step 3: Run `npm run build && npm test`**

Run: `cd /home/ubuntu/Desktop/HTTYC && npm run build && npm test`
Expected: PASS.

- [ ] **Step 4: Commit Task 2**

```bash
git -C /home/ubuntu/Desktop/HTTYC add apps/embed/runtime.ts packages/core/SoundAndTactile.ts scripts/build.mjs tests/httyc.test.mjs dist
git -C /home/ubuntu/Desktop/HTTYC commit -m "feat(runtime): drive behaviors, audio, talkback & auto-roam from ActionRegistry"
```

---

### Task 3: LINE-Sticker-Style Browser & Inline Action Tuner UI (`StickerInspector`)

**Files:**
- Create: `/home/ubuntu/Desktop/HTTYC/packages/ui/StickerInspector.ts`
- Modify: `/home/ubuntu/Desktop/HTTYC/packages/ui/PlaygroundArena.ts`
- Modify: `/home/ubuntu/Desktop/HTTYC/packages/ui/httyc-ui.css`
- Modify: `/home/ubuntu/Desktop/HTTYC/packages/ui/index.ts`

**Interfaces:**
- Consumes: `ActionRegistry`, `CatAction`, `CatActionPatch` from `packages/actions/index.ts`.
- Produces: `mountStickerInspector(container: HTMLElement, opts: { registry: ActionRegistry; getSelectedId: () => string | null; onClose: () => void; onPlay: (id: string) => void; onTestSound: (id: string) => void; onSelect: (id: string) => void }): { sync(): void; destroy(): void }`.

- [ ] **Step 1: Create `packages/ui/StickerInspector.ts`**

Inline LINE-Sticker action tuner panel rendered right above the sticker grid when any sticker's `⚙` tune icon is clicked:
- Header: Animated sticker thumbnail, action `title` input, `basePose` badge, `Enabled` toggle, `🔊 Test Sound`, `▶ Play`, `✕ Close`.
- **Text & Talkback section:** `Emote Bubbles` (newline-separated lines), `Talkback Reply` input, `Trigger Keywords` (comma-separated).
- **Sound section:** `Sound ON/OFF` toggle, `Audio URL` input (defaults to `meow.mp3`), `Upload Audio (.mp3/.wav/.ogg <= 512 KB)` file picker with inline size/type error feedback, `Pitch` slider (`0.5x – 2.0x`), `Volume` slider (`0% – 100%`), `Clip Length` slider (`0.3s – 5.0s`).
- **Behavior Properties section:** `Duration (sec)` slider (`1s – 15s`), `Auto-Roam Frequency` slider (`0 = Manual Only` to `3x`).
- Footer buttons: `✨ Clone as New Sticker`, `↺ Reset to Default` (or `🗑 Delete Custom Sticker` for cloned stickers).

- [ ] **Step 2: Upgrade `packages/ui/PlaygroundArena.ts` Behaviors Tab into LINE-Sticker Studio**

- Rename Behaviors tab label to `🎨 Stickers (${count})`.
- Inside the Stickers panel:
  - Top toolbar: Category filter pills (`All`, `Face & Ears`, `Paws & Beans`, `Care & Rest`, `Acrobatics`, `Custom`), search input, plus `⬇ Export Pack` & `⬆ Import Pack` (file input / JSON loader with inline status message).
  - Mount `StickerInspector` slot directly above the grid (hidden until a sticker's `⚙` button is clicked).
  - Render a responsive **LINE-Sticker-style square card grid** (`.httyc-stk-grid`):
    - Each card displays lazy-loaded `<img loading="lazy" decoding="async" src="${previewUrl}" alt="${title}" />`, bold short title, subtle sound/tuned/custom badge pills, active ring when playing, and a corner `⚙` Tune button.
    - Clicking the card plays the sticker immediately (and loops if `🧪 Test Loop` is ON; syncs 3D `Noir3DRenderer` to `action.basePose`).
    - Clicking `⚙` opens/focuses the `StickerInspector` for that action.

- [ ] **Step 3: Style LINE-Sticker grid & Inspector cleanly in `packages/ui/httyc-ui.css`**

- Responsive grid (`repeat(auto-fill, minmax(112px, 1fr))` on mobile, `minmax(128px, 1fr)` on desktop), crisp rounded cards (`border-radius: 0.95rem`), subtle hover lift, warm `--card`/`--surface` palette, accessible touch targets (`>= 36px`), clean Inspector form layout with 2-column grid on desktop and 1-column stack on phones.

- [ ] **Step 4: Build & test HTTYC**

Run: `cd /home/ubuntu/Desktop/HTTYC && npm run build && npm test`
Expected: PASS (`dist/httyc.es.js` & `dist/httyc.css` compile cleanly).

- [ ] **Step 5: Commit Task 3**

```bash
git -C /home/ubuntu/Desktop/HTTYC add packages/ui dist
git -C /home/ubuntu/Desktop/HTTYC commit -m "feat(ui): add LINE-Sticker visual grid & inline StickerInspector action tuner"
```

---

### Task 4: Sync Stickers into Purrfolio, Update Docs/Logs, Live Visual Audit & Push

**Files:**
- Modify: `/home/ubuntu/Desktop/HTTYC/apps/playground/index.html` (`stickerBaseUrl: '/dist/stickers/'`)
- Modify: `/home/ubuntu/Desktop/HTTYC/README.md` & `/home/ubuntu/Desktop/HTTYC/docs/ARCHITECTURE_AND_DECISIONS.md`
- Modify: `/home/ubuntu/Desktop/Web/scripts/sync-httyc.mjs` (sync `dist/stickers/*.gif` → `public/images/httyc/stickers/`)
- Modify: `/home/ubuntu/Desktop/Web/src/components/FloatingAgent.astro` (`stickerBaseUrl: '/images/httyc/stickers/'`)
- Modify: `/home/ubuntu/Desktop/Web/docs/adr/ADR-008-modular-httyc-companion-25d-3d-and-perf.md`
- Modify: `/home/ubuntu/Desktop/Web/src/content/notes/build-log-2026-12-30-v61-httyc-modular-companion-25d-3d-and-perf.md`

- [ ] **Step 1: Update `sync-httyc.mjs`, `FloatingAgent.astro`, `apps/playground/index.html` and docs**

Sync `dist/stickers/*.gif` into `public/images/httyc/stickers/` and document the OOP `CatAction` + `ActionRegistry` + LINE-Sticker Studio architecture in both repos.

- [ ] **Step 2: Build HTTYC, sync into Purrfolio, run all tests & restart `khw-web.service`**

Run:
- `cd /home/ubuntu/Desktop/HTTYC && npm run build && npm test`
- `cd /home/ubuntu/Desktop/Web && npm run sync:httyc && python3 -B -m unittest discover -s tests -p "test_*.py" -v && npm run build && npm run verify && npm run test:pc && npm run test:phone && node scripts/test-publication.mjs`
- `systemctl --user restart khw-web.service`

- [ ] **Step 3: Live headless Chromium visual & functional verification on `/kitty/` (PC + Phone)**

Verify with `0` console errors:
1. Open the `🎨 Stickers` tab: confirm animated sticker GIFs load with HTTP `200`, category filter pills work, and square LINE-sticker layout looks crisp on both PC (`1280×800`) and Phone (`390×844`).
2. Click `⚙` on `blep`, tune its emote text + pitch + keyword, save, play it, and verify Noir displays the custom emote.
3. Click `✨ Clone as New Sticker` on `headbonk`, verify the new custom sticker appears under `Custom` and triggers via Talkback.
4. Test `Export Pack` → `Import Pack` round-trip.
5. Capture & visually inspect both PC and Phone screenshots via `read_file`.

- [ ] **Step 4: Commit & push both repos cleanly**

Commit HTTYC & push to `origin main`; commit Purrfolio (excluding `.codex/`, `AGENTS.md`, `public/images/cats/3086-*.jpg`).
