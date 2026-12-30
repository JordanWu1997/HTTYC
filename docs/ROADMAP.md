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

### 4. Optional 3D Renderer & VS Code Pet
- [ ] Optional Three.js renderer (`packages/renderer-3d`) sharing the same `character.json` schema.
- [ ] Lightweight VS Code sidebar/panel webview companion.
