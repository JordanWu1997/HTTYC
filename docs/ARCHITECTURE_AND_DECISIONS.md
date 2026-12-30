# HTTYC Architecture Decisions & Engineering Log

This document records the core architectural decisions, design trade-offs, performance investigations, and visual/audio engineering logs behind **HTTYC (How To Train Your Cat)**.

---

## ADR-01: Standalone Zero-Dependency Core (`apiVersion = 1`) + Clean Host Separation
- **Context:** Originally, *Noir* lived inside Purrfolio's AI chatbot (`FloatingAgent.astro`), tightly coupled to Purrfolio's DOM, chat tabs, and website-mutating LLM actions.
- **Decision:** Extract HTTYC into an independent repository (`dist/httyc.es.js`, `dist/httyc.css`, `dist/index.d.ts`) with a stable `apiVersion = 1` contract (`mountHttyc`, `mountPlaygroundArena`, `mountConfigPanel`, `goTo`, `destroy`) and a framework-free `#httyc-objects-layer`. Keep all website-mutating LLM actions strictly inside host websites; expose only an optional, read-only OpenAI-compatible client (`HttycLlmClient`) for standalone/desktop companions.
- **Consequence:** HTTYC can be embedded in Purrfolio (`/kitty/`), any third-party site, or a future Linux Desktop Pet without Astro, Tailwind, or backend coupling.

---

## ADR-02: Dual-Renderer Architecture — Volumetric 2.5D Default + Optional Lazy-Loaded Three.js 3D (`httyc/3d`)
- **Context:** Users wanted genuine 2.5D depth *and* true 3D orbital views, without forcing a ~500 KB WebGL library onto lightweight websites that only want the classic 2.5D roaming cat.
- **Decision:**
  1. **Volumetric 2.5D Default (`dist/httyc.es.js`):** Zero external runtime dependencies. Enhances the SVG rig with radial/linear volumetric fur gradients, neck ambient-occlusion shadows, glassy eye domes, and Live2D-style multi-layer depth parallax (`--px`/`--py`) + dynamic height-responsive contact shadow.
  2. **Optional 3D Three.js Renderer (`dist/httyc-3d.es.js`, `httyc/3d`):** Built from `packages/renderer-3d/Noir3DRenderer.ts` with `three` declared in `optionalDependencies`. Lazy-loaded only when the user clicks `🧊 3D` in `PlaygroundArena`. Features procedural canvas Calico/Obsidian fur textures, 4 articulated legs with real 3D pink toe beans, a 5-segment kinematic tail, interactive 360° drag-to-orbit, and support for all **58 behaviors**.
  3. **Consistent Light-Mode Showcase Presentation:** All 3D showcase GIFs (`docs/gifs/3d_*.gif`) render on the same warm light studio backdrop (`#fffaf2 → #efe6d6`) so both Calico and Obsidian coats match the 58 2.5D wardrobe demos consistently.

---

## ADR-03: Decoupling Cat Coat (`calico` | `obsidian`) from Website Light/Dark Theme
- **Context:** Previously, `.httyc-coat-dark` / `.httyc-coat-light` toggled via `html.dark`, coupling the cat's fur color to the host website's color scheme (making it impossible to keep an Obsidian cat on a light website or a Calico cat in dark mode).
- **Decision:** Introduce an independent `coat: 'calico' | 'obsidian'` state persisted under `httyc_coat_v1` with `getCoat()`, `setCoat(coat)`, and `data-httyc-coat="obsidian"` DOM attributes.
  - 2.5D CSS switches coats strictly via `[data-httyc-coat="obsidian"]` (zero reliance on `html.dark`).
  - 3D `Noir3DRenderer` receives `coat` via `setCoat('calico' | 'obsidian')` directly from the runtime, independent of `document.documentElement.classList.contains('dark')`.
  - `setTheme('light' | 'dark')` affects UI chrome tokens only.

---

## ADR-04: Pluggable World Objects & Two Care System Modes (`Instant` vs. `World Objects`)
- **Context:** Mixing quick care buttons with floating toys cluttered the UI, and objects previously dropped behind mobile bottom navigation docks.
- **Decision:**
  - Isolate all interactive objects inside `ObjectRegistry` (`#httyc-objects-layer`), split into **Care Station Objects** (`FoodBowlObject`, `WaterDishObject` with water↔milk swap, `LitterBoxObject`, `CatBedObject`) and **Interactive Toys** (`PaperBoxObject`, `YarnBallObject`, `CatnipObject`, `FeatherWandObject`, `LaserPointerObject`).
  - Offer two explicit Care Modes: **Instant** (immediate care anywhere) and **World Objects** (Noir physically walks/hops to the corresponding placed object).
  - Every object obeys downward gravity (`+1650 px/s²`), lands on real page surfaces (cards, headings, buttons, lines) and respects `#mobile-bottom-dock` clearance via cached `getViewportFloorBottom()`.
  - Add an optional **Trace Mouse (Cursor)** toggle (`setCursorTrackEnabled`) so users can disable cursor chasing while keeping toys and laser active.

---

## ADR-05: Behavior Test Loop Mode & Interactive Kitty Talkback
- **Context:** Testing individual behaviors out of 58 motions was difficult because the autonomous utility brain (`KittyBrain.chooseIntent`) and cursor reflexes switched behaviors after a few seconds. Users also wanted a text feedback box where Noir visibly replies in text.
- **Decision:**
  - **Behavior Test Loop (`isTestMode` / `setTestMode`):** Persisted under `httyc_test_mode_v1`. When enabled, `chooseNextState()` repeats `testBehavior` continuously, suppressing autonomous random switching, care emergency hijacks, idle/scroll auto-triggers, and autonomous cursor chases.
  - **Kitty Talkback (`talkToCat` / `getFeedbackLog`):** Embedded directly in `PlaygroundArena`. Displays live action feedback and parses typed text (English + CJK commands for coats, objects, test mode, and all iconic behaviors), triggering the corresponding motion, voice clip, and in-character feline text reply.

---

## ADR-06: Real Cat Voice (`meow.mp3`) & Extensible Per-Behavior Sound Registry
- **Context:** Synthesized Web Audio sine/triangle chirps sounded robotic; users requested using the classic `meow.mp3` from `jchen790/HowToTrainYourCat` while keeping the sound engine extensible for future per-behavior clips.
- **Decision:**
  - Bundle `assets/sounds/meow.mp3` (attributed to [jchen790/HowToTrainYourCat](https://github.com/jchen790/HowToTrainYourCat)) into `dist/sounds/meow.mp3` (synced to host `public/sounds/httyc/meow.mp3`).
  - Refactor `SoundAndTactile` around a `Map<string, HttycSoundSpec>` registry (`registerSound(behaviorOrCue, spec)` + `playBehaviorSound(behaviorOrCue)`), defaulting cues (`meow`, `chirp`, `purr`) to crisp clipped bursts of `meow.mp3` with automatic Web Audio fallback if browser autoplay blocks playback.
  - Remain **muted by default** (`noir_sound_on_v1`) until explicitly opted in by the user.

---

## ADR-07: 60fps Zero-Reflow Performance Optimization Audit
- **Symptom Reported:** Occasional frame drops / sluggishness when Noir roamed on pages with many UI buttons (especially `/kitty/` with 70+ behavior buttons).
- **Root Causes Identified:**
  1. **Forced Synchronous Layout Thrashing inside `rAF`:** `floorY()` and `getViewportFloorBottom()` invoked `dock.getBoundingClientRect()` on every 60fps frame (and once per active world object per frame), triggering 300–600 synchronous layout reflows/sec.
  2. **Heavy DOM Surface Scanning:** `EnvironmentScanner` queried `'main button'` (matching 70+ buttons inside `PlaygroundArena`) and invoked `window.getComputedStyle()` every `420ms` on DOM mutations caused by HTTYC's own panels.
  3. **Un-Dirty-Checked Per-Frame Style Writes:** `renderCatPosition()` and `bodyLang.step()` wrote CSS custom properties (`--shadow-scale`, `--shadow-opacity`, `--breath-scale`, `--tail-angle`, `--ear-rot`) and scanned `heightAboveGround()` even when Noir was stationary on the ground.
- **Fixes Applied:**
  1. **Zero-Reflow Floor & Arena Caching:** Cache `cachedDockClearance` and `cachedFloorBottom`, invalidating *only* on `resize` / `orientationchange`. Cache `getArenaRect()` with a `240ms` window.
  2. **Scoped, Low-Overhead Surface Scanner:** Removed `'main button'` from `SURFACE_SELECTORS`, ignored `.httyc-pg-panel`, `.httyc-cfg-body`, `#httyc-objects-layer`, and `#fa-window` in both scans and `MutationObserver`, raised scan cooldown to `1100ms`, and capped tracked surfaces at `34`.
  3. **Dirty-Checked GPU Compositing & 30Hz Secondary Motion:** Dirty-check `translate3d(...)` and all CSS variable writes; skip `heightAboveGround()` & `refreshLedges()` completely when grounded and stationary with no active objects; skip `objectRegistry.stepAll()` when zero objects are active; throttle procedural breathing/tail/ear CSS variables to `~30Hz` while keeping main `translate3d` motion at `60Hz`; add `will-change: transform; contain: layout style;` on moving world objects.

---

## ADR-08: OOP `CatAction` & `ActionRegistry` + LINE-Sticker Studio
- **Context:** While world objects already used an OOP `ObjectRegistry`, the 58 cat actions were previously split across static label lists, hardcoded `if/else` emote/duration branches, and a separate sound map — making per-action customization hard.
- **Decision:** Model every behavior as a first-class `CatAction` OOP instance inside `ActionRegistry` (`packages/actions/`), owning its `basePose`, `title`, `emotes[]`, `talkbackReply`, `keywords[]`, `durationSec`, `autoWeight`, `enabled`, `sound` (`url`, `volume`, `playbackRate`, `maxDurationMs`, `enabled`), and lazy-loaded animated `previewUrl`.
  - Surface all 58 actions (plus user-cloned custom stickers) as a **LINE-Sticker-style visual grid** inside `PlaygroundArena` with category tabs, search, `⚙` inline `StickerInspector`, audio upload validation (`<= 360 KB` raw / `<= 512 KB` Data URL), `✨ Clone as New Sticker`, and portable `httyc-sticker-pack-v1` JSON Export/Import.
- **Consequence:** Users can tune how Noir sounds, speaks, and behaves action-by-action without touching code, while cloned custom stickers reuse verified 2.5D/3D `basePose` rigs safely.

---

## Visual Anatomy Audit Summary (58 Behaviors)
All 58 behaviors were rendered via headless Chromium + `ffmpeg` into animated GIFs (`docs/gifs/*.gif`) and inspected frame-by-frame:
- **Fixed 6-leg overlap bug** in `show_beans`, `screen_tap`, `spready_toes`, `air_biscuits`, `belly_trap`, and `bunny_kick` by hiding resting front paws whenever the raised toe-beans overlay is active and removing duplicate dots in `.cat-belly-overlay`.
- **Fixed detached limbs & silhouette issues** in `ear_wash`, `slow_poke`, `thinking` (thought bubble clipping), `side_flop` (grounded trust flop), `liquid_cat` (clean sploot), and `tail_chase` (eliminated 1D pancake frame).
- **Added 6 iconic feline behaviors:** `slow_blink`, `headbonk`, `hind_scratch`, `paw_shake`, `butt_wiggle`, `side_flop`.
