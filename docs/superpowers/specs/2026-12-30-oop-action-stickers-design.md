# HTTYC Object-Oriented Cat Actions & LINE-Sticker Studio — Design Spec

| Field | Value |
|---|---|
| **Date** | `2026-12-30` |
| **Status** | Approved by User |
| **Repo** | `HTTYC` (`/home/ubuntu/Desktop/HTTYC`) + sync to `Purrfolio` (`/home/ubuntu/Desktop/Web`) |

---

## 1. Intent & Why
Today, HTTYC's world objects (`PaperBoxObject`, `YarnBallObject`, `FoodBowlObject`, etc.) follow a clean OOP `ObjectRegistry` pattern, whereas the **58 cat actions** are scattered across static UI arrays (`behaviors.ts`), hardcoded `if/else` chains (`startBehavior` & `talkToCat` in `runtime.ts`), and a separate sound map (`SoundAndTactile`).

This feature refactors every cat action into a first-class, tunable **`CatAction` object** inside an **`ActionRegistry`**, paired with a **LINE-Sticker-style visual browser and inline Action Tuner** in `PlaygroundArena` so users can visually browse actions like a sticker pack, tap to play/loop them, and customize each action's sound, text/emotes, duration, talkback keywords, and auto-roam weight — or clone any pose into a new custom sticker and export/import Sticker Packs as JSON.

## 2. Goals, Non-Goals & Anti-Goals
- **Goals:**
  1. Model every cat behavior as a `CatAction` OOP instance managed by `ActionRegistry` (`packages/actions/`).
  2. Persist per-action user overrides and cloned custom stickers in `localStorage`, with full `exportPack()` / `importPack()` JSON support and per-action / full reset.
  3. Wire `runtime.ts` (`startBehavior`, `chooseNextState`, `talkToCat`, `SoundAndTactile`) to read action emotes, duration, sound spec, auto-roam weight/enabled, and talkback keywords directly from `ActionRegistry`.
  4. Replace the plain text-button behavior list in `PlaygroundArena` with a **LINE-Sticker-style visual grid** (category tabs, lazy-loaded animated sticker GIF previews, sound/tuned badges, 1-click play/loop, and `⚙` inline Sticker Inspector + `+ Clone as New Sticker` + `Export / Import Pack`).
  5. Bundle action sticker GIFs into `dist/stickers/` and sync them into Purrfolio (`public/images/httyc/stickers/`) via `sync-httyc.mjs`.
- **Non-Goals:**
  - Server-side sticker marketplace or cloud storage (stays 100% client-side + JSON pack export/import).
  - Uploading custom 3D `.glb` rigs or arbitrary SVG animation scripts.
- **Anti-Goals:**
  - Breaking existing `apiVersion = 1` methods (`startBehavior(id)`, `playRandomTrick()`, `talkToCat(text)`, `setTestMode(on)`).
  - Causing initial page load bloat or layout reflows (sticker GIFs must be `loading="lazy"` and only rendered inside the Stickers tab).
  - Adding external npm runtime dependencies to `dist/httyc.es.js`.

## 3. Global Constraints
- `dist/httyc.es.js` remains **zero runtime dependencies**; `three` stays optional in `dist/httyc-3d.es.js`.
- `apiVersion` stays `1` (strictly additive methods on `HttycHandle`: `actions`, `playAction`, `exportActionPack`, `importActionPack`).
- Custom audio upload/data-URL size capped cleanly (≤ 512 KB per custom clip in `localStorage` to avoid quota exhaustion; external/local URLs unrestricted).
- Sounds remain **muted by default** (`noir_sound_on_v1`) until enabled by the user.
- Every UI component uses existing HTTYC CSS variables (`--card`, `--surface`, `--line`, `--ink`, `--accent`, `--ok`) with readable typography on both PC (`1280×800`) and Phone (`390×844`).

## 4. Approaches Considered
1. **Option 1 — Tune & Pack the 58 Built-In Actions + Pose-Cloning Hook (Chosen):**
   - Full `CatAction` + `ActionRegistry` OOP layer, visual LINE-Sticker grid with animated previews, inline Sticker Inspector (caption/emotes, talkback reply & keywords, sound URL / audio file upload / pitch / volume / maxDuration + `🔊 Test`, duration, auto-roam weight, enabled toggle), `+ Clone as New Sticker` (clones any base pose ID with custom text/sound/keywords), and Export/Import Sticker Pack JSON.
   - *Trade-off:* Keeps rendering fast and anatomically clean (every custom sticker reuses a verified 2.5D/3D pose animation) while unlocking full per-action customization.
2. **Option 2 — Full Custom Animation / Asset Uploader:**
   - Upload arbitrary sprite sheets/GIFs as roaming body replacements.
   - *Rejected for v1:* Breaks physics hitbox/2.5D parallax/3D rig parity and balloons storage quota.
3. **Option 3 — Chat Sticker Pop-Out Only:**
   - Big floating sticker bubbles without refactoring actions into OOP tunable objects.
   - *Rejected:* Misses the core OOP per-action sound/text/property tuning architecture requested.

## 5. Architecture Overview
- **`packages/actions/CatAction.ts`:** OOP `CatAction` class holding immutable defaults (`basePose`, `category`, `defaults`) + mutable user tuning (`title`, `caption`, `emotes[]`, `talkbackReply`, `keywords[]`, `durationSec`, `autoWeight`, `enabled`, `sound: { url, volume, playbackRate, maxDurationMs }`, `previewUrl`, `custom`), plus `pickEmote()`, `matchesText(input)`, `update(patch)`, `reset()`, `isCustomized()`, and `toJSON()`.
- **`packages/actions/ActionRegistry.ts`:** Manages built-in 58 `CatAction`s + cloned custom stickers, `localStorage` persistence (`httyc_actions_v1`), `get(id)`, `list(category?)`, `update(id, patch)`, `reset(id?)`, `clone(sourceId, overrides)`, `removeCustom(id)`, `matchTalkback(text)`, `pickWeightedAutoAction(allowedIds)`, `exportPack()`, `importPack(json)`, and `onChange(cb)`.
- **`packages/actions/defaultActions.ts`:** Canonical data definitions for all 58 actions (single source of truth replacing scattered hardcoded emotes/durations/keywords/sound cues).
- **`apps/embed/runtime.ts`:** Instantiates `ActionRegistry`, routes `startBehavior`, `chooseNextState` (respecting `enabled` & `autoWeight`), `talkToCat` (matching custom + built-in keywords/replies), and `SoundAndTactile` (playing each action's tuned `sound` spec) through `ActionRegistry`.
- **`packages/ui/PlaygroundArena.ts` + `packages/ui/StickerInspector.ts` + `packages/ui/httyc-ui.css`:** LINE-Sticker-style grid (category pills, search/filter, square animated cards with `⚙` tune trigger) + inline Sticker Inspector panel (text, sound URL/file upload, pitch/volume sliders, `🔊 Test`, duration, auto-roam weight, enable switch, `+ Clone`, `Reset`, `Export / Import Pack`).
