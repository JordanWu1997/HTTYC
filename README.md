# HTTYC — How To Train Your Cat

A standalone, framework-free **2.5D autonomous cat companion SDK** extracted from **Purrfolio** (*Noir*). Inspired architecturally by clean embeddable avatar contracts, HTTYC keeps all website-specific LLM actions, RAG, and write permissions inside the host website while exposing a tiny versioned API (`apiVersion = 1`) and an optional OpenAI-compatible LLM client.

## Features
- **Zero framework overhead:** Pure TypeScript + SVG + scoped CSS (`dist/httyc.es.js` + `dist/httyc.css`).
- **Real 2.5D physics:** Fixed `60 Hz` timestep, downward gravity (`+1650 px/s²`), friction, momentum, ballistic jump reachability, swept landings, and real-DOM occlusion.
- **Independent feline brain:** Continuous needs, personality traits, `156°` perception cone, procedural breathing/tail/slow-blinks, circadian phase drift, and opt-in Web Audio purr/chirp/meow.
- **Interactive toys & care:** Yarn ball, cardboard box trap, feather wand, catnip pinch, red laser pointer, and optional Food/Water/Litter care dock.
- **Guided pointing (`goTo`):** Walk/hop Noir beside any `Element` or `Range` with an optional non-blocking highlight ring and emote.
- **Optional OpenAI-compatible client:** `HttycLlmClient` connects standalone/desktop HTTYC to any `/v1` endpoint (such as Purrfolio's optional, **disabled-by-default** read-only `/v1/*` gateway, Ollama, or llama.cpp).

## Quickstart
```bash
npm run build        # emits dist/httyc.es.js, dist/httyc.css, dist/index.d.ts
npm test             # runs Node built-in unit tests (physics, navigation, schema, LLM client)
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
  onNarrate: (text, mood) => updateStatusBar(text, mood),
});

pet.startBehavior('blep');
await pet.goTo(document.querySelector('#submit-btn'), { mark: true, say: 'Click here!' });
// Later:
pet.destroy();
```

## Connecting to Purrfolio
- **As Purrfolio's embedded companion:** Purrfolio runs `npm run sync:httyc` to copy `dist/httyc.es.js` + `dist/httyc.css` into `src/vendor/httyc/` and drives Noir through `HttycHandle`. All website-mutating LLM actions stay in Purrfolio.
- **Standalone / future Linux Desktop Pet:** Enable **External OpenAI Gateway (`/v1/*`)** in Purrfolio Studio → LLM Settings (disabled by default), generate a Bearer key, add your origin to Allowed CORS Origins, and point `HttycLlmClient` (or the Playground panel) at `https://<your-domain>/v1`.

## Docs
- [KITTY_AGENT.md](./KITTY_AGENT.md) — 2.5D physics & autonomy architecture
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Character packs, guided UX, and planned Linux Desktop Pet
