# HTTYC Engineering Handoff Document

> **Last Updated:** `2026-12-30` · **Status:** `v1.1` shipped on `main` (`apiVersion = 1`) · **Ready to pivot back to Purrfolio**

This document captures everything a future agent or contributor needs to maintain, extend, debug, or embed **HTTYC (*How To Train Your Cat*)** cleanly without re-reading prior sessions.

---

## 1. Project Identity & Repositories

| Repo | Path / Remote | Role |
| --- | --- | --- |
| **HTTYC** *(Standalone SDK)* | `/home/ubuntu/Desktop/HTTYC` (`git@github.com:JordanWu1997/HTTYC.git`) | Framework-free 2.5D/3D companion engine, 58 OOP actions, LINE-Sticker Studio, pluggable World Objects, optional `/v1` client |
| **Purrfolio** *(Host Website)* | `/home/ubuntu/Desktop/Web` (public sync → `JordanWu1997/Purrfolio` & `JordanWu1997.github.io`) | Host Astro 5 website mounting HTTYC on `/kitty/`; keeps all website-mutating LLM tools strictly inside Purrfolio |

**Sync bridge:** Purrfolio runs `npm run sync:httyc` (`scripts/sync-httyc.mjs`) to copy:
- `dist/httyc.es.js`, `dist/httyc-3d.es.js`, `dist/httyc.css`, `dist/index.d.ts`, `character/packs/noir/character.json` → `src/vendor/httyc/`
- `dist/sounds/*` → `public/sounds/httyc/`
- `dist/stickers/*.gif` (58 animated 2.5D GIFs) → `public/images/httyc/stickers/`

---

## 2. Architecture & Key Modules

- **`packages/core/`** — Simulation engines:
  - `PhysicsEngine.ts` (fixed `60 Hz`, `+1650 px/s²` downward gravity, friction, momentum, ballistic jump reachability)
  - `EnvironmentScanner.ts` (scoped real-DOM surface detector; excludes HTTYC UI panels, `1100ms` cooldown, capped at `34` surfaces)
  - `NavigationSystem.ts`, `NeedsAndPersonality.ts`, `PerceptionSystem.ts` (`156°` cone), `BodyLanguage.ts`, `LivingEnvironment.ts`
  - `SoundAndTactile.ts` (bundled real `meow.mp3` from `jchen790/HowToTrainYourCat`, `playSpec()`, `registerSound(behavior, spec)`, Web Audio fallback, muted by default)
- **`packages/actions/`** — OOP Cat Actions & LINE-Sticker model:
  - `CatAction.ts` (first-class tunable action instance with clamped sliders, `512 KB` Data-URL cap, regex-safe `matchesText()`, safe `pickEmote()` fallback)
  - `defaultActions.ts` (canonical 58 action definitions seeded from `BEHAVIOR_WARDROBE`)
  - `ActionRegistry.ts` (`localStorage` persistence under `httyc_actions_v1` with `getStorageError()` quota reporting, `clone()`, `removeCustom()`, `isBuiltIn()`, `matchTalkback()`, `pickWeightedAutoAction()`, `httyc-sticker-pack-v1` JSON `exportPack()` / `importPack()`)
- **`packages/objects/`** — Self-contained pluggable World Objects inside `#httyc-objects-layer`:
  - Care Objects: `FoodBowlObject`, `WaterDishObject` (water ↔ milk toggle), `LitterBoxObject`, `CatBedObject`
  - Toy Objects: `PaperBoxObject` (draggable), `YarnBallObject` (draggable), `CatnipObject` (draggable), `FeatherWandObject`, `LaserPointerObject`
  - `types.ts` (zero-reflow cached `getViewportFloorBottom()` respecting `#mobile-bottom-dock` / `#studio-mobile-dock`)
- **`packages/renderer-2d/`** — Volumetric 2.5D SVG + CSS rig with Live2D-style depth parallax (`--px`/`--py`) and coat styling driven strictly by `[data-httyc-coat="obsidian"]` (decoupled from `html.dark`).
- **`packages/renderer-3d/`** — Optional lazy-loaded Three.js WebGL renderer (`Noir3DRenderer.ts`, emitted to `dist/httyc-3d.es.js`, `three` in `optionalDependencies`) supporting all 58 behaviors, procedural Calico/Obsidian coats, 3D pink toe beans, 5-segment articulated tail, and 360° drag-to-orbit.
- **`packages/ui/`** — Framework-free mountable UI panels:
  - `PlaygroundArena.ts` (Free Page ↔ Mini Stage, `🎨 2.5D ↔ 🧊 3D` switcher, `🧪 Test Loop`, Kitty Talkback bar, World Objects tab, LINE-Sticker grid tab)
  - `StickerInspector.ts` (inline per-action tuner: title, emotes, talkback reply, trigger keywords, sound URL/upload `<= 360 KB` raw, pitch, volume, clip max, duration, auto-roam weight, `✨ Clone as New Sticker`, reset/delete)
  - `ConfigPanel.ts`, `CareDockPanel.ts`, `TrickBarPanel.ts`, `httyc-ui.css`
- **`apps/embed/`** — `runtime.ts` & `index.ts` exposing `mountHttyc(opts)` → `HttycHandle` (`apiVersion = 1`).
- **`apps/playground/`** — Standalone local demo page (`index.html`).

---

## 3. Key Invariants & Guardrails

1. **Zero external runtime dependencies in core SDK:** `dist/httyc.es.js` stays dependency-free; `three` stays strictly optional in `dist/httyc-3d.es.js`.
2. **Stable `apiVersion = 1` contract:** New handle methods/options (`actions`, `exportActionPack`, `importActionPack`, `stickerBaseUrl`, `soundBaseUrl`, `defaultCoat`, `setCoat`, `setTestMode`, `talkToCat`) are strictly additive.
3. **60fps zero-reflow loop:** Never call `getBoundingClientRect()` or `getComputedStyle()` inside per-frame `rAF`; floor clearance & arena rect are cached, CSS transform/variable writes are dirty-checked, secondary procedural motion is throttled to `~30Hz`, and `objectRegistry.stepAll()` is skipped when no objects are active.
4. **Coat ↔ Theme decoupling:** `getCoat()` / `setCoat('calico' | 'obsidian')` never modifies `html.dark`, and `setTheme('light' | 'dark')` only affects UI chrome.
5. **Host security boundary:** All website-mutating LLM tools stay strictly inside host sites (Purrfolio); Purrfolio's optional `/v1/*` OpenAI gateway stays **disabled by default**.
6. **Audio safety & storage caps:** Sounds stay muted by default (`noir_sound_on_v1`); uploaded audio files stay `<= 360 KB` raw (`<= 512 KB` Data URL); JSON sticker pack imports are capped at `2 MB` and strictly validated (`schema === 'httyc-sticker-pack-v1'`).
7. **GitHub GIF cache-busting:** When re-rendering showcase GIFs with visual changes, rename the GIF file (e.g. `3d_light_belly_roll.gif`) so GitHub's Camo CDN serves the updated asset immediately.

---

## 4. Build, Test, Render & Sync Commands

```bash
export PATH="/home/ubuntu/.local/node/bin:$PATH"

# Build & test HTTYC (18 Node built-in unit tests)
cd /home/ubuntu/Desktop/HTTYC
npm run build && npm test

# Run standalone Playground
npm run playground   # http://127.0.0.1:5173/

# Re-render 2.5D wardrobe GIFs (58) or 3D showcase GIFs (6, light backdrop)
# Note: headless Chromium WebGL on SSH Linux requires unsetting DISPLAY (already handled in render-3d-showcase.mjs)
npm run gifs
npm run gifs:3d

# Sync HTTYC into Purrfolio & verify host build
cd /home/ubuntu/Desktop/Web
npm run sync:httyc
python3 -B -m unittest discover -s tests -p "test_*.py" -v
npm run build && npm run verify && npm run test:pc && npm run test:phone && node scripts/test-publication.mjs

# Push clean public Purrfolio + GitHub Pages showcase (strips all personal notes/media/secrets)
bash scripts/sync-public-github.sh --dry-run
bash scripts/sync-public-github.sh --push-all
```

---

## 5. Deferred Minor Polish Backlog (from `v1.1` Whole-Branch Review)

All Critical & Important review findings were fixed and verified (`9c0574a`). Remaining minor polish items:
- Deduplicate sound start & emote/reply log entry when `talkToCat()` triggers a customized sticker (`apps/embed/runtime.ts`).
- Check `act.sound.enabled` before enabling global audio in `previewActionSound()` (`apps/embed/runtime.ts`).
- `StickerInspector.ts` UX polish: clear status banner when switching stickers; check file extension only when MIME `file.type` is empty in `validateAudioUpload()`; avoid mutating source sticker on `Clone`; auto-save checkbox toggles; enlarge `.httyc-stk-tune-btn` to `36px` on phones; use theme-adaptive danger red in dark mode; defer `URL.revokeObjectURL()` on Export Pack.
- Schema alignment: include `category` / `previewUrl` in `CatAction.isCustomized()` & `exportPack()`; match Inspector slider bounds to `CatAction` clamps; replace `'calibrat'` stem keyword in `defaultActions.ts` with `'calibrate'`; clear `inspectedActionId` on programmatic `removeCustom()`.

---

## 6. Next Roadmap Priorities

1. **Data-Driven Character Packs:** Drive 2.5D & Three.js 3D coats, ears, and accessories directly from `character/packs/<id>/character.json` with a live pack switcher.
2. **Richer Guided Interactions (`goTo`):** Multi-hop climbing pathfinding to elevated elements and mobile speech-bubble placement solver.
3. **Floating Sticker Bubbles:** Pop-out LINE-style animated sticker + caption + sound bubbles in chat/pages.
4. **Linux Desktop Pet:** Transparent, always-on-top, click-through overlay (evaluating Tauri 2 vs Electron for X11/Wayland) connecting to Purrfolio's optional `/v1/*` gateway or local Ollama/llama.cpp.
5. **VS Code Pet:** Lightweight webview companion reusing `dist/httyc.es.js`.

---

## Related Docs
- [README.md](../README.md) — Overview, LINE-Sticker Studio showcase, 3D & 58-behavior 2.5D wardrobe
- [ARCHITECTURE_AND_DECISIONS.md](./ARCHITECTURE_AND_DECISIONS.md) — ADRs (`ADR-01`–`ADR-08`), 60fps perf audit & anatomy fixes
- [ROADMAP.md](./ROADMAP.md) — Completed milestones & planned targets
- [KITTY_AGENT.md](../KITTY_AGENT.md) — Physics & autonomous AI design spec
