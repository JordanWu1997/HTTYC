# HTTYC — How To Train Your Cat

A standalone, framework-free **2.5D autonomous cat companion SDK** extracted from **Purrfolio** (*Noir*). HTTYC keeps all companion physics, pluggable world objects, and configuration UI cleanly separated from host websites while exposing a tiny versioned API (`apiVersion = 1`) and an optional OpenAI-compatible LLM client.

## Features
- **Zero framework overhead:** Pure TypeScript + SVG + scoped CSS (`dist/httyc.es.js` + `dist/httyc.css`) that inherits host CSS theme variables (`--card`, `--surface`, `--line`, `--ink`, `--accent`, `--ok`) with warm defaults.
- **Real 2.5D physics on PC & Phone:** Fixed `60 Hz` timestep, downward gravity (`+1650 px/s²`), friction, momentum, ballistic jump reachability, swept landings on page cards, lines, buttons, and bottom navigation docks, plus real-DOM occlusion.
- **Independent feline brain & optional Trace Mouse mode:** Continuous needs, personality traits, `156°` perception cone, procedural breathing/tail/slow-blinks, circadian phase drift, opt-in Web Audio purr/chirp/meow, and a toggleable **Trace Mouse (Cursor)** mode (`setCursorTrackEnabled`).
- **Two Care System Modes (`Instant` vs. `World Objects`):**
  - **Instant Mode:** Eat, drink, use litter, and nap immediately anywhere.
  - **World Objects Mode:** Places draggable, gravity-obeying **Food Bowl**, **Water / Milk Dish** (click to swap water↔milk & refill), **Litter Box**, and **Cat Bed** objects inside `#httyc-objects-layer` — Noir only eats, drinks, uses litter, and naps at the corresponding object regions.
- **Draggable World Objects & Toys:** Self-contained **Paper Box**, **Yarn Ball**, **Catnip**, **Feather Wand**, and **Red Laser Pointer** (plus custom pluggable `HttycWorldObject` registration via `pet.objects.register(...)`).
- **Mountable UI Panels:** `pet.mountPlaygroundArena(el)` (Free Page ↔ Mini Stage + World Objects & 40+ Realistic Behaviors tabs) and `pet.mountConfigPanel(el)` (Companion Profile, Care Mode, Trace Mouse, Roam, Sound, Size, Energy & Quick Care).
- **Guided pointing (`goTo`):** Walk/hop Noir beside any `Element` or `Range` with an optional non-blocking highlight ring and emote.
- **Optional OpenAI-compatible client:** `HttycLlmClient` connects standalone/desktop HTTYC to any `/v1` endpoint (such as Purrfolio's optional, **disabled-by-default** read-only `/v1/*` gateway, Ollama, or llama.cpp).

## Quickstart
```bash
npm run build        # emits dist/httyc.es.js, dist/httyc.css, dist/index.d.ts
npm test             # runs Node built-in unit tests (physics, navigation, world objects, schema, LLM client)
npm run playground   # serves apps/playground/ at http://127.0.0.1:5173/
```

## Embed SDK (`apiVersion: 1`)
```ts
import { apiVersion, mountHttyc } from 'httyc';
import 'httyc/httyc.css';

if (apiVersion !== 1) throw new Error('Unsupported HTTYC API');

const pet = mountHttyc({
  rootEl: document.getElementById('pet-root'),
  onActivate: () => openChat(),
  narrate: (text, mood) => updateStatusBar(text, mood),
});

pet.mountPlaygroundArena(document.getElementById('httyc-arena'));
pet.mountConfigPanel(document.getElementById('httyc-config'), {
  expanded: true,
  showToybox: false,
  showTricks: false,
});

pet.setCareMode('objects');
pet.setCursorTrackEnabled(true);
pet.toggleObject('paper_box', true);
await pet.goTo(document.querySelector('#submit-btn'), { mark: true, say: 'Click here!' });
// Later:
pet.destroy();
```

## Connecting to Purrfolio
- **As Purrfolio's embedded companion:** Purrfolio runs `npm run sync:httyc` to copy `dist/httyc.es.js` + `dist/httyc.css` into `src/vendor/httyc/` and mounts the companion controls on its dedicated `/kitty/` integration page. All website-mutating LLM actions stay strictly in Purrfolio.
- **Standalone / future Linux Desktop Pet:** Enable **External OpenAI Gateway (`/v1/*`)** in Purrfolio Studio → LLM Settings (disabled by default), generate a Bearer key, add your origin to Allowed CORS Origins, and point `HttycLlmClient` (or the Playground panel) at `https://<your-domain>/v1`.

## Acknowledgments & Inspiration
- **[jchen790/HowToTrainYourCat](https://github.com/jchen790/HowToTrainYourCat)** — An earlier (2017) web-cat project sharing the playful *How To Train Your Cat* pun and the same joyful premise: letting anyone hang out with a virtual cat in the browser that walks around, lounges, and responds to commands while keeping a real cat's independent streak.
- **[YCkao5888/doro_avatar](https://github.com/YCkao5888/doro_avatar)** — Architectural inspiration for cleanly separating a standalone, framework-free embeddable avatar companion SDK (`apiVersion` embed contract, character pack separation, and guided element pointing) from host web applications.

## Docs
- [KITTY_AGENT.md](./KITTY_AGENT.md) — 2.5D physics & autonomy architecture
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Character packs, guided UX, and planned Linux Desktop Pet
