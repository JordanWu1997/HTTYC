# Updating Kitty (HTTYC) in Host Pages

Whenever you update the main **`HTTYC`** repository (`packages/renderer-2d`, `packages/renderer-3d`, `packages/core/palette.ts`, `packages/actions`, `packages/ui`, or `character/packs/noir/character.json`), follow this guide to safely rebuild and roll out the update to **Purrfolio (`JordanWu1997.github.io/kitty/`)** and **any other host website**.

---

## Part 1 — Release Checklist in the Main `HTTYC` Repo

```bash
cd /path/to/HTTYC

# 1. (First time only, or if system Node is unavailable) Bootstrap project-local Node v22
npm run setup:node
export PATH="$PWD/.tools/node/bin:$PATH"

# 2. Run the standard test-update pipeline:
#    Build (dist/ + sounds + stickers) -> 2.5D/3D Material Audit -> Unit & Parity Tests
npm run pipeline

# Optional: if you changed 2.5D/3D visuals and want refreshed showcase/sticker GIFs:
#   npm run pipeline:gifs                                 # all 58 2.5D + 6 3D GIFs
#   node scripts/verify-pipeline.mjs --gifs=thinking,ekekek  # targeted 2.5D IDs
#   node scripts/verify-pipeline.mjs --gifs-3d               # only 3D showcase GIFs

# 3. Commit & push the main HTTYC repo
git add -A
git commit -m "feat: update HTTYC companion"
git push origin main
```

**Verify before syncing:** `npm run pipeline` exits `0` with:
- `dist/httyc.es.js` (zero-dependency 2.5D core)
- `dist/httyc-3d.es.js` (optional lazy-loaded Three.js 3D renderer)
- `dist/httyc.css`, `dist/index.d.ts`
- `dist/sounds/meow.mp3` & 58 `dist/stickers/*.gif`
- 100% `[PASS]` in `scripts/audit-materials.mjs` and `tests/httyc.test.mjs`

---

## Part 2 — Updating Purrfolio & GitHub Pages (`JordanWu1997.github.io/kitty/`)

Purrfolio copies built artifacts from `HTTYC` via `scripts/sync-httyc.mjs` and deploys a leak-proof clean public snapshot via `scripts/sync-public-github.sh`.

```bash
cd /path/to/Web

# If using HTTYC's project-local Node:
export PATH="/path/to/HTTYC/.tools/node/bin:$PATH"

# 1. Copy dist/ bundles, types, character.json, sounds & 58 sticker GIFs from HTTYC
#    (Override source folder if HTTYC lives elsewhere: HTTYC_DIR=/custom/path npm run sync:httyc)
npm run sync:httyc

# 2. Rebuild Astro + Pagefind to verify zero regressions on /kitty/ and across the site
npm run build

# 3. Dry-run the clean public export (verifies 0 leaked notes/cats/sheets/secrets)
bash scripts/sync-public-github.sh --dry-run

# 4. Publish to BOTH JordanWu1997/Purrfolio and JordanWu1997/JordanWu1997.github.io
bash scripts/sync-public-github.sh --push-all
```

> **Tip:** To update *only* GitHub Pages (`https://jordanwu1997.github.io/kitty/`), run `--push-pages` instead of `--push-all`. To update *only* the public code repo, run `--push-code`.

---

## Part 3 — Updating Any Other Website (Static HTML, Astro, Next.js, Vite, etc.)

### Pattern A: Vendor Copy Script (Recommended for Zero-Registry Static Sites)

Add a small sync script (`scripts/sync-httyc.mjs`) to your host site that copies the exact release files from your local `HTTYC` checkout:

| Source in `HTTYC` | Destination in Host Site |
| --- | --- |
| `dist/httyc.es.js` | `src/vendor/httyc/httyc.es.js` (or `public/httyc/`) |
| `dist/httyc-3d.es.js` | `src/vendor/httyc/httyc-3d.es.js` *(optional 3D)* |
| `dist/httyc.css` | `src/vendor/httyc/httyc.css` |
| `dist/index.d.ts` | `src/vendor/httyc/index.d.ts` *(optional TS types)* |
| `character/packs/noir/character.json` | `src/vendor/httyc/noir.character.json` |
| `dist/sounds/*` | `public/sounds/httyc/` |
| `dist/stickers/*.gif` | `public/images/httyc/stickers/` |

Whenever you pull or rebuild `HTTYC`:
```bash
HTTYC_DIR=/path/to/HTTYC node scripts/sync-httyc.mjs && npm run build
```

### Pattern B: Direct Git Dependency (npm / pnpm / bun)

Install directly from GitHub (optionally pinned to a commit or tag):
```bash
npm install git+https://github.com/JordanWu1997/HTTYC.git#main
```
When `HTTYC` updates:
```bash
npm update httyc
# Copy updated public/ assets (sounds & stickers) from node_modules/httyc/dist/
npm run build
```

### Minimal Drop-In Embed Snippet (`apiVersion = 1`)

```ts
import { apiVersion, mountHttyc } from './vendor/httyc/httyc.es.js';
import './vendor/httyc/httyc.css';

if (apiVersion !== 1) throw new Error('Incompatible HTTYC apiVersion');

const pet = mountHttyc({
  rootEl: document.getElementById('httyc-root'),
  soundBaseUrl: '/sounds/httyc/',
  stickerBaseUrl: '/images/httyc/stickers/',
  defaultCoat: 'calico', // or 'obsidian' — decoupled from site theme!
});

pet.mountPlaygroundArena(document.getElementById('httyc-arena'), {
  load3DRenderer: () => import('./vendor/httyc/httyc-3d.es.js'), // optional 3D
});
pet.mountConfigPanel(document.getElementById('httyc-config'), {
  expanded: true,
  showToybox: false,
  showTricks: false,
});
```

---

## Part 4 — Troubleshooting & Cache-Busting

- **GitHub README GIFs still show old animation:** GitHub's Camo CDN caches image URLs aggressively. When visually changing a showcase GIF, rename the file (e.g., `3d_light_belly_roll_v2.gif`) and update its reference in `README.md`.
- **Browser still serves old `httyc.es.js` / `httyc-3d.es.js` on a static site:** Hard-refresh (`Ctrl+Shift+R` / `Cmd+Shift+R`), or append a version query string when importing directly from `public/` without a bundler.
- **`Missing .../dist/httyc.es.js` during `sync:httyc`:** Rebuild `HTTYC` first with `npm run pipeline`.
- **Check live `apiVersion` and state in DevTools Console:**
  ```js
  window.__httyc?.apiVersion; // 1
  window.__httyc?.getState(); // { behavior, energy, x, y, roam, laser, coat, testMode }
  ```
- **Local `HTTYC` assets missing in Purrfolio export:** Make sure `public/sounds/` and `public/images/httyc/` stay included in your deploy allowlist (already included in Purrfolio's `scripts/sync-public-github.sh`).
