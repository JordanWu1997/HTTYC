# HTTYC Roadmap

**HTTYC** (*How To Train Your Cat*) is currently **web-first**, powering Noir inside **Purrfolio** and running standalone via `apps/playground/`.

## Completed (v1.0 — Web Core & SDK)
- [x] Framework-free 2.5D physics core (`+1650 px/s²` gravity, ballistic jump solver, swept landings, friction, momentum).
- [x] Real-DOM playground scanner (`EnvironmentScanner`) + true DOM occlusion (`.cat-occluder-front`).
- [x] Utility AI brain (`NeedsAndPersonality`), `156°` perception cone, procedural body language & event moods.
- [x] Interactive props & toys (Yarn Ball, Cardboard Box, Feather Wand, Catnip, Laser Pointer) + opt-in Web Audio soundscape.
- [x] Versioned embed SDK (`apiVersion = 1`, `mountHttyc(opts)` → `HttycHandle`) with `goTo(Element | Range, { mark, say })` guided pointing.
- [x] Optional OpenAI-compatible client (`packages/llm-client`) for connecting to Purrfolio's optional read-only `/v1/*` gateway or any local OpenAI server.
- [x] Standalone Web Playground (`apps/playground/`).

## Completed (v1.1 — Modular Companion, 2.5D/3D, OOP Actions & LINE-Sticker Studio)
- [x] Pluggable Care Station & Toy World Objects (`FoodBowlObject`, `WaterDishObject` water↔milk swap, `LitterBoxObject`, `CatBedObject`, draggable `PaperBoxObject`, `YarnBallObject`, `CatnipObject`, `FeatherWandObject`, `LaserPointerObject`) with `Instant` vs. `World Objects` care modes, surface gravity, and bottom-dock clearance.
- [x] Toggleable **Trace Mouse (Cursor)** mode (`setCursorTrackEnabled`).
- [x] 58 anatomically audited behaviors with Volumetric 2.5D shading + Live2D-style depth parallax (`--px`/`--py`) and 58 animated wardrobe GIFs.
- [x] Optional lazy-loaded **Three.js 3D renderer** (`packages/renderer-3d`, `dist/httyc-3d.es.js`, `httyc/3d`) with procedural Calico/Obsidian coats, 3D pink toe beans, 360° drag-to-orbit, live `🎨 2.5D ↔ 🧊 3D` switcher, and 6 consistent light-backdrop 3D showcase GIFs.
- [x] Decoupled Cat Coat (`calico` | `obsidian`) independent of website Light/Dark mode (`setCoat`), **🧪 Behavior Test Loop** (`setTestMode`), **Interactive Kitty Talkback** (`talkToCat`), bundled real `meow.mp3` (`jchen790/HowToTrainYourCat`) + extensible `SoundAndTactile` registry, and 60fps zero-reflow physics optimizations.
- [x] **OOP `CatAction` & `ActionRegistry` + LINE-Sticker Studio (`StickerInspector`):** Per-action tuning of emotes, talkback replies & keywords, sound URL/upload (`<= 360 KB` raw / `<= 512 KB` Data URL)/pitch/volume/clip max, duration, and auto-roam weight, plus `✨ Clone as New Sticker` and portable `httyc-sticker-pack-v1` JSON Export/Import.

## Planned (Next)
### 1. Data-Driven Character Packs
- [ ] Render coats, eye shapes, ears, and accessories directly from `character/packs/<id>/character.json` instead of hardcoded SVG fills.
- [ ] Community / custom pack switcher inside `apps/playground/`.

### 2. Richer Guided Interactions (`goTo`)
- [ ] Multi-hop climbing pathfinding to reach elevated elements (`Range` / table rows / form fields).
- [ ] Speech bubble placement solver avoiding viewport clipping on narrow phones.

### 3. Linux Desktop Pet *(Planned Target)*
- [ ] Transparent, always-on-top, click-through desktop overlay wrapping the exact same `packages/core` + `packages/renderer-2d` bundle.
- [ ] Evaluate **Tauri 2 (GTK3/WebKitGTK)** vs **Electron** for:
  - X11 input-region masking (`shape` / click-through everywhere except Noir's hitbox)
  - Wayland (`layer-shell` support on Sway / Hyprland / GNOME caveats)
  - Window edge snapping so Noir walks along desktop panels & open window titlebars
- [ ] Connects via `packages/llm-client` to Purrfolio's optional `/v1/*` gateway (or local Ollama / llama.cpp) for quick desktop Q&A, while keeping website-mutating actions strictly inside Purrfolio.
- [ ] Optional tray icon for coat/size/roam/care/mute controls and global summon shortcut.

### 4. Custom 3D Packs, Floating Sticker Bubbles & VS Code Pet
- [ ] Drive Three.js 3D renderer (`packages/renderer-3d`) coats, ear geometry, and accessories directly from `character.json` packs.
- [ ] Floating LINE-style animated sticker bubble pop-outs (caption + sound) triggered from chat or action clicks.
- [ ] Lightweight VS Code sidebar/panel webview companion.
