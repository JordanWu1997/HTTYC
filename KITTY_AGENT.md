# KITTY_AGENT.md — 2.5D & 3D Autonomous Kitty Simulator Guide (Noir)

> **Canonical companion guide to [2.5D & 3D Cat Spec](./docs/superpowers/specs/2027-01-01-25d-3d-cat-spec.md)** and [ARCHITECTURE_AND_DECISIONS.md](./docs/ARCHITECTURE_AND_DECISIONS.md).

```yaml
agent_name: Noir
coats: # Strictly decoupled from website light/dark theme via [data-httyc-coat]
  calico: "Atelier Paper Calico (#fffaf0 cream / #262422 charcoal / #c9673b ginger / #eab02d eyes)"
  obsidian: "Observatory Night Obsidian (#171616 velvet / #3b3732 rim / #f9cf4a luminous eyes & closed lids)"
personality_archetype: "Toothless-inspired — curious, clever, fiercely loyal, playfully mischievous, gently independent"
stack: "Standalone zero-dependency TypeScript SDK (dist/httyc.es.js + dist/httyc.css) + Optional Three.js 3D (dist/httyc-3d.es.js)"
simulation_contract:
  physics_timestep_hz: 60
  gravity_px_s2: 1650        # Strictly downward (+Y)
  terminal_vy_px_s: 1280
  body_mass_kg: 4.2
  ai_decision_hz: 4          # Utility AI & perception run lower-frequency than 60 FPS physics
  zero_external_api: true    # Autonomous cat brain runs 100% locally in-browser (no LLM polling)
```

---

## 0. Core Objectives & Non-Negotiable Rules

Noir is **not** a decorative floating sticker or hardcoded CSS patrol loop. The webpage itself is her physical 2.5D playground.

1. **Physics determines movement outcomes.** Downward gravity (`+1650 px/s²`), velocity, momentum, friction, and solid surface collisions govern every step, jump, slip, and fall.
2. **Zero teleporting or unsupported floating.** Never snap `catY = floorY()` from an elevated ledge; never float across empty space without a physical launch arc or climbing surface. If a platform scrolls away or disappears, Noir naturally enters `airborne` and falls under gravity.
3. **Reachability before jumping.** Before leaping to any platform, solve the exact ballistic trajectory (`solveJumpTrajectory`) and verify ceiling clearance, landing span (`≥ 48px`), and feline jump limits (`maxJumpHeight ≤ 270px`).
4. **Motivated feline behavior, not random dice rolls.** Every action emerges from continuous internal needs, personality traits, spatial memory, and limited perception — with cooldowns, hysteresis, and minimum durations.
5. **Animations reflect physical state & anatomy invariants.** Strictly 2 ears, ≤ 4 legs/paws visible, 1 articulated tail, non-fanged `ekekek` chatter mouth, luminous `#f9cf4a` closed smile lids on Obsidian, and height-responsive contact shadows across both 2.5D and 3D renderers.
6. **Preserve webpage usability & accessibility.** Never block links, forms, scrolling (`touch-action` safe on mobile), or keyboard focus. Respect `prefers-reduced-motion`, pause on background tabs (`document.hidden`), and keep pause/hide controls accessible in Settings.
7. **Zero continuous LLM calls for cat behavior.** The cat's autonomy runs purely client-side at 0 network cost; optional OpenAI-compatible `/v1` calls only run when the human explicitly chats.

---

## 1. Standalone Repository Architecture Map

| Module | Path | Responsibility |
| --- | --- | --- |
| **Core Simulation & Palette** | `packages/core/` | `PhysicsEngine.ts`, `EnvironmentScanner.ts`, `NavigationSystem.ts`, `NeedsAndPersonality.ts`, `PerceptionSystem.ts`, `BodyLanguage.ts`, `LivingEnvironment.ts`, `InteractiveProps.ts`, `SoundAndTactile.ts`, and canonical `palette.ts` |
| **2.5D Volumetric SVG Renderer** | `packages/renderer-2d/` | `spriteTemplate.ts` (clean 4-perspective SVG rig with volumetric fur & eye gradients) + `httyc.css` (self-contained keyframes, coat decoupling, `prefers-reduced-motion`) |
| **Optional 3D Three.js Renderer** | `packages/renderer-3d/` | `Noir3DRenderer.ts` (`dist/httyc-3d.es.js`, lazy-loaded via `httyc/3d`, 360° orbit, 58/58 behavior parity, shared palette, full GPU disposal, `document.hidden` pause) |
| **OOP Actions & Stickers** | `packages/actions/` | `CatAction.ts`, `defaultActions.ts` (58 actions), `ActionRegistry.ts` (`httyc-sticker-pack-v1` JSON export/import) |
| **Pluggable World Objects** | `packages/objects/` | Care stations (`FoodBowlObject`, `WaterDishObject`, `LitterBoxObject`, `CatBedObject`) & draggable toys (`PaperBoxObject`, `YarnBallObject`, `CatnipObject`, `FeatherWandObject`, `LaserPointerObject`) |
| **Mountable UI Panels** | `packages/ui/` | `PlaygroundArena.ts` (with `ResizeObserver` 3D sizing), `StickerInspector.ts`, `ConfigPanel.ts`, `CareDockPanel.ts`, `TrickBarPanel.ts`, `behaviors.ts`, `httyc-ui.css` |
| **Embed SDK Runtime** | `apps/embed/` | `index.ts` & `runtime.ts` exposing `mountHttyc(opts)` → `HttycHandle` (`apiVersion = 1`) |
| **Standalone Kitty Page** | `apps/playground/index.html` | Interactive demo page with sticky quick-access nav, 1-click 3D/Sticker/Toy actions, Settings & Care, `goTo`, and optional `/v1` client |
| **Character Pack & Schema** | `character/` | `packs/noir/character.json` (`calico` / `obsidian` + `light` / `dark` aliases) & `schema/character.schema.json` |
| **Standard Pipeline** | `scripts/` | `build.mjs`, `audit-materials.mjs`, `verify-pipeline.mjs`, `render-behavior-gifs.mjs`, `render-3d-showcase.mjs`, `serve-playground.mjs` |

---

## 2. 2.5D & 3D World Coordinate & Depth Model

- **Axes (2.5D viewport):** `x` left→right, `y` top→bottom (**gravity is strictly `+y`**), `z` depth layer (`-1` behind opaque occluders, `0` standard foreground, `+1` dragged/clinging).
- **Dynamic Contact Shadows:** `heightAboveSupport` drives `--shadow-scale` (`0.32..1.00`) and `--shadow-opacity` (`0.04..0.26`). Grounded resting poses widen the shadow softly.
- **Real-DOM Occlusion:** Standard roaming sits at `z-index: 26`; during `peek_hide` behind an opaque card/element, Noir ducks to `z-index: 12` (`cat-behind-surface`) and promotes that single element to `.cat-occluder-front` (`z-index: 18`).
- **60fps Zero-Reflow Performance:** Floor clearance and arena rects are cached outside `rAF`, `translate3d`/CSS custom property writes are dirty-checked, and `objectRegistry.stepAll()` is skipped when no objects are active.

---

## 3. Coat & Theme Decoupling

- **Coat (`'calico' | 'obsidian'`):** Controlled via `pet.getCoat()` / `pet.setCoat(coat)`, persisted in `httyc_coat_v1`, applied via `[data-httyc-coat="obsidian"]` (2.5D) and `renderer3d.setCoat(coat)` (3D).
- **Website Theme (`'light' | 'dark'`):** Controlled via `pet.setTheme(theme)`, applied via `[data-httyc-theme="dark"]` (UI chrome & paw-print contrast only).
- Both renderers read canonical hex values from `packages/core/palette.ts` (`HTTYC_COAT_PALETTE`, `HTTYC_PROP_PALETTE`).

---

## 4. Standard Test-Update Pipeline

Every visual, material, or runtime change must pass the single-command pipeline before shipping:

```bash
npm run pipeline        # Build -> 2.5D/3D Material Audit -> Unit & Parity Tests
npm run audit:materials # Standalone material consistency check
npm run pipeline:gifs   # Re-render all 58 2.5D + 6 3D GIFs -> Build -> Audit -> Tests
```

See [docs/superpowers/specs/2027-01-01-25d-3d-cat-spec.md](./docs/superpowers/specs/2027-01-01-25d-3d-cat-spec.md) for the complete anatomy, palette, renderer, and 58-behavior parity specification.
