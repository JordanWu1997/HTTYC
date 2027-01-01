# HTTYC — How To Train Your Cat

A standalone, framework-free **2.5D & 3D autonomous cat companion SDK** (`apiVersion = 1`) featuring **Noir** — real 2.5D physics, decoupled **Calico / Obsidian** coats, **58 OOP cat actions** in a LINE-Sticker Studio, pluggable gravity-obeying World Objects, optional lazy-loaded **Three.js 3D** orbital views, real cat audio (`meow.mp3`), and an optional OpenAI-compatible `/v1` client.

<p align="center">
  <strong>Quick Links:</strong>
  <a href="#quickstart">Quickstart</a> ·
  <a href="#kitty-playground-page">Kitty Page</a> ·
  <a href="#25d-vs-3d-spec">2.5D vs 3D Spec</a> ·
  <a href="#3d-showcase">3D Showcase</a> ·
  <a href="#sticker-studio">Sticker Studio</a> ·
  <a href="#behavior-wardrobe">58 Behaviors</a> ·
  <a href="#embed-sdk">Embed SDK</a> ·
  <a href="#test-update-pipeline">Test-Update Pipeline</a> ·
  <a href="#docs">Docs</a>
</p>

<p align="center">
  <img src="./docs/assets/demo-3d-light-mode.png" alt="Live 3D Obsidian Noir on a warm light-mode page demonstrating decoupled coat and theme" width="88%" /><br/>
  <sub><em>Live Three.js 3D mode with <strong>Obsidian coat</strong> on a warm <strong>light-mode page</strong> — coat color is decoupled from website theme, paired with <code>🧪 Test Loop</code> and Kitty Talkback.</em></sub>
</p>

---

## Quickstart

Try Noir locally in 10 seconds:

```bash
npm run build        # emits dist/httyc.es.js, dist/httyc-3d.es.js, dist/httyc.css, dist/index.d.ts, sounds & 58 stickers
npm run playground   # opens the Kitty Page at http://127.0.0.1:5173/
npm run pipeline     # runs Build -> 2.5D/3D Material Audit -> Unit & Parity Tests
```

---

## Kitty Playground Page

`apps/playground/index.html` is the standalone, easy-access **Kitty Page** served by `npm run playground`:

- **Sticky Quick-Access Bar:** Jump straight to **Play & 3D**, **Stickers**, **Settings & Care**, **Guided `goTo`**, or **AI `/v1`**, plus live top-right toggles for **Coat** (`🧡 Calico` / `🖤 Obsidian`), **Page Theme** (`☀️` / `🌙`), and **Sound** (`🔇` / `🔊`).
- **1-Click Hero Strip:** Immediately see Noir's current behavior, coat, and energy `%`, and trigger **🧊 Open 3D View**, **🎨 Browse Stickers**, **🧪 Test Loop**, **📦 Box**, **🧶 Yarn**, **🔴 Laser**, **🎲 Random Trick**, or **🥰 Pet** without scrolling.
- **Full Mountable Panels:** `PlaygroundArena` (Free Page ↔ Mini Stage, `2.5D ↔ 3D`, Talkback bar, World Objects & LINE-Sticker Studio) + `ConfigPanel` + Guided Pointing (`goTo`) demo + Optional `/v1` LLM Client.

---

## 2.5D vs 3D Spec

Both renderers obey the canonical **[2.5D & 3D Cat Specification](./docs/superpowers/specs/2027-01-01-25d-3d-cat-spec.md)** and share one single palette source of truth (`packages/core/palette.ts` ↔ `character/packs/noir/character.json`).

| Capability | 2.5D Volumetric SVG (`httyc`) | 3D Three.js WebGL (`httyc/3d`) |
| --- | --- | --- |
| **Bundle / Deps** | `dist/httyc.es.js` — **0 runtime deps** | `dist/httyc-3d.es.js` — lazy-loaded (`three` optional) |
| **Perspectives / Camera** | 4 clean views (Front, 3/4, Side, Back) + Live2D `--px`/`--py` parallax | Full **360° interactive drag-to-orbit** + `ResizeObserver` sizing |
| **Anatomy Invariants** | Strictly 2 ears, ≤ 4 legs/paws, 1 tail, pink toe beans, height-scaled shadow | Strictly 2 ears, 4 articulated legs + 3D toe beans, 5-segment tail |
| **Decoupled Coats** | `[data-httyc-coat="calico" \| "obsidian"]` independent of `html.dark` | `renderer3d.setCoat('calico' \| 'obsidian')` + luminous `#f9cf4a` Obsidian closed lids |
| **58-Behavior Parity** | All 58 behaviors + 4-view volumetric gradients & zero-reflow CSS | All 58 behaviors + non-fanged `ekekek`, Koban coin, thought bubble, Zzz & clean frame reset |
| **Accessibility & Perf** | `prefers-reduced-motion` guard, 60fps dirty-checked `translate3d` | Pauses `rAF` on `document.hidden`, full GPU disposal on `destroy()` |

### Shared Key Features
- **Decoupled Coat vs. Theme:** Switch freely between **🧡 Calico** and **🖤 Obsidian** independently of site Light/Dark mode.
- **Two Care System Modes (`Instant` vs. `World Objects`):** Eat, drink, use litter, and nap anywhere (`Instant`) or physically walk to draggable **Food Bowl**, **Water / Milk Dish** (click to toggle water↔milk & refill), **Litter Box**, and **Cat Bed** objects (`World Objects`).
- **Real 2.5D Physics & Occlusion:** Fixed `60 Hz` timestep, downward gravity (`+1650 px/s²`), friction, ballistic jump reachability, swept DOM landings, and real-DOM occlusion behind opaque cards.
- **Talkback & Real Audio:** Built-in Kitty Talkback (`talkToCat(text)`) + opt-in `meow.mp3` (muted by default) + `registerSound(behavior, url)` per-behavior clip registry.
- **Trace Mouse & Test Loop:** Toggleable cursor chasing (`setCursorTrackEnabled`) and **🧪 Test Loop** (`setTestMode(true)`) to repeat one behavior continuously.

---

## 3D Showcase

All 3D demos render on the same warm light-mode studio backdrop as the 2.5D wardrobe (`docs/gifs/3d_*.gif`), unlocked live via `load3DRenderer: () => import('httyc/3d')`:

| 3D Showcase | 3D Showcase | 3D Showcase |
| :---: | :---: | :---: |
| ![3D Calico Turntable](./docs/gifs/3d_light_turntable_calico.gif)<br/>**3D Calico Turntable** (`slow_blink`)<br/><sub>360° orbital view with procedural Calico coat & floating 3D heart.</sub> | ![3D Obsidian Turntable](./docs/gifs/3d_light_turntable_obsidian.gif)<br/>**3D Obsidian Turntable** (`blep`)<br/><sub>Sleek velvety Obsidian coat with luminous amber eyes & blep.</sub> | ![3D 3AM Zoomies](./docs/gifs/3d_light_zoomie.gif)<br/>**3D 3AM Zoomies** (`zoomie`)<br/><sub>True 3D mid-air bounding 4-legged gallop & contact shadow.</sub> |
| ![3D Toe Beans](./docs/gifs/3d_light_show_beans.gif)<br/>**3D Toe Beans** (`show_beans`)<br/><sub>Real 3D pink toe-bean pads raised on the 4 articulated legs.</sub> | ![3D Belly Roll](./docs/gifs/3d_light_belly_roll.gif)<br/>**3D Belly Roll** (`belly_trap`)<br/><sub>Full 3D belly-up roll showing all 4 pink-padded paws & happy eyes.</sub> | ![3D Ear Scratch](./docs/gifs/3d_light_hind_scratch.gif)<br/>**3D Ear Scratch** (`hind_scratch`)<br/><sub>Articulated 3D right hind leg fluttering behind the tilted ear.</sub> |

---

## Sticker Studio

Every one of HTTYC's 58 cat behaviors is modeled as an OOP **`CatAction`** inside **`ActionRegistry`** (`packages/actions/`). Browse square animated stickers, tap to play (or loop in `🧪 Test Loop`), click **`⚙`** to tune sound, text, keywords, duration, and auto-roam weight, clone any pose with **`✨ Clone as New Sticker`**, and share packs via **`httyc-sticker-pack-v1` JSON Export/Import**.

| Property | Type | What You Can Tune |
| --- | --- | --- |
| `title` | `string` | Display label shown on the sticker card and inspector header |
| `emotes[]` | `string[]` | Floating speech/emote bubbles rotated when the action plays |
| `talkbackReply` | `string` | Reply printed inside the interactive Kitty Talkback feed |
| `keywords[]` | `string[]` | EN / CJK trigger words that fire this sticker from Talkback |
| `sound` | `object` | `{ url / upload <= 360 KB, volume, playbackRate, maxDurationMs, enabled }` |
| `durationSec` | `number` | How long the pose holds before transitioning (`0.5–30s`) |
| `autoWeight` | `number` | Autonomous roaming frequency (`0 = Manual Only` up to `5×`) |
| `enabled` | `boolean` | Enable/disable this action during autonomous roaming |
| `basePose` | `string` | Verified 2.5D / 3D animation pose inherited by cloned custom stickers |

<table>
  <tr>
    <td width="72%" valign="top">
      <img src="./docs/assets/sticker-studio-pc.png" alt="Desktop LINE-Sticker Studio — 6-column sticker grid with inline StickerInspector action tuner" />
      <p align="center"><em>Desktop — 6-column LINE-Sticker Grid &amp; Inline <code>StickerInspector</code></em></p>
    </td>
    <td width="28%" valign="top">
      <img src="./docs/assets/sticker-studio-phone.png" alt="Mobile LINE-Sticker Studio — 2-column responsive animated sticker browser" />
      <p align="center"><em>Mobile (390×844) — 2-column Sticker Browser</em></p>
    </td>
  </tr>
</table>

---

## Behavior Wardrobe

All **58** visually verified 2.5D animations rendered directly from HTTYC's engine. Click any category below to expand its GIF grid:

<details open>
<summary><strong>Face, Tongue &amp; Ears (12)</strong></summary>

| Action | Action | Action |
| :---: | :---: | :---: |
| ![💭 Think](./docs/gifs/thinking.gif)<br/>**💭 Think** (`thinking`)<br/><sub>Curious head tilt with animated thought bubble and rhythmic paw tap.</sub> | ![😛 Blep](./docs/gifs/blep.gif)<br/>**😛 Blep** (`blep`)<br/><sub>Tiny pink tongue accidentally left poking out in serene confusion.</sub> | ![💕 Slow Blink](./docs/gifs/slow_blink.gif)<br/>**💕 Slow Blink** (`slow_blink`)<br/><sub>Classic feline "I love you" slow eye close with floating heart.</sub> |
| ![🥰 Headbonk](./docs/gifs/headbonk.gif)<br/>**🥰 Headbonk** (`headbonk`)<br/><sub>Affectionate forehead bunting nudge with happy closed eyes.</sub> | ![🥱 Fang Yawn](./docs/gifs/yawn.gif)<br/>**🥱 Fang Yawn** (`yawn`)<br/><sub>Wide sleepy stretch-yawn revealing tiny white feline fangs.</sub> | ![😋 Lip Lick](./docs/gifs/lip_lick.gif)<br/>**😋 Lip Lick** (`lip_lick`)<br/><sub>Quick flicking pink tongue after a tasty treat or meal.</sub> |
| ![🗣️ Ekekek](./docs/gifs/ekekek.gif)<br/>**🗣️ Ekekek** (`ekekek`)<br/><sub>Rapid bird-watching jaw chatter with wide dilated pupils.</sub> | ![💫 Head Shake](./docs/gifs/head_shake.gif)<br/>**💫 Head Shake** (`head_shake`)<br/><sub>Brisk side-to-side head shake to reset whiskers and ears.</sub> | ![😊 Chin Rub](./docs/gifs/chin_rub.gif)<br/>**😊 Chin Rub** (`chin_rub`)<br/><sub>Blissful cheek-and-chin scent marking with closed eyes.</sub> |
| ![🤧 Sneeze](./docs/gifs/sneeze.gif)<br/>**🤧 Sneeze** (`sneeze`)<br/><sub>Flattened ears and scrunched face followed by a snappy achoo recoil.</sub> | ![✈️ Airplane Ears](./docs/gifs/airplane_ears.gif)<br/>**✈️ Airplane Ears** (`airplane_ears`)<br/><sub>Ears swept flat sideways in annoyed or hyper-alert mode.</sub> | ![📡 Radar Ears](./docs/gifs/radar_ears.gif)<br/>**📡 Radar Ears** (`radar_ears`)<br/><sub>Independent left/right ear swivels scanning ambient sounds.</sub> |

</details>

<details>
<summary><strong>Paws, Beans &amp; Claws (14)</strong></summary>

| Action | Action | Action |
| :---: | :---: | :---: |
| ![🐾 Toe Beans](./docs/gifs/show_beans.gif)<br/>**🐾 Toe Beans** (`show_beans`)<br/><sub>Shows off raised pink toe-bean paw pads (strictly 4 legs!).</sub> | ![🖐️ Spready Toes](./docs/gifs/spready_toes.gif)<br/>**🖐️ Spready Toes** (`spready_toes`)<br/><sub>Stretches both pink-padded paws wide apart in a luxurious toe spread.</sub> | ![🪟 Tap Glass](./docs/gifs/screen_tap.gif)<br/>**🪟 Tap Glass** (`screen_tap`)<br/><sub>Alternating paw taps against the browser glass for attention.</sub> |
| ![🪤 Belly Roll](./docs/gifs/belly_trap.gif)<br/>**🪤 Belly Roll** (`belly_trap`)<br/><sub>Inviting grounded belly-up roll showing soft tummy and toe beans.</sub> | ![🐇 Bunny Kick](./docs/gifs/bunny_kick.gif)<br/>**🐇 Bunny Kick** (`bunny_kick`)<br/><sub>Rapid alternating hind/front kicks like wrestling a plush toy.</sub> | ![👉 Slow Poke](./docs/gifs/slow_poke.gif)<br/>**👉 Slow Poke** (`slow_poke`)<br/><sub>Polite single-paw reach-and-tap pivoting naturally from the shoulder.</sub> |
| ![💦 Wet Paw Flick](./docs/gifs/paw_shake.gif)<br/>**💦 Wet Paw Flick** (`paw_shake`)<br/><sub>Disgusted rapid front-paw flick shaking off imaginary water drops.</sub> | ![🥐 Air Biscuits](./docs/gifs/air_biscuits.gif)<br/>**🥐 Air Biscuits** (`air_biscuits`)<br/><sub>Blissful mid-air alternating kneading with visible toe beans.</sub> | ![🧼 Ear Wash](./docs/gifs/ear_wash.gif)<br/>**🧼 Ear Wash** (`ear_wash`)<br/><sub>Shoulder-pivoted front paw curving over the face to wash behind an ear.</sub> |
| ![🦵 Ear Scratch](./docs/gifs/hind_scratch.gif)<br/>**🦵 Ear Scratch** (`hind_scratch`)<br/><sub>Classic rapid hind-leg flutter scratching behind the right ear.</sub> | ![🪑 Claw Scars](./docs/gifs/scratch_post.gif)<br/>**🪑 Claw Scars** (`scratch_post`)<br/><sub>Energetic vertical clawing motion that stamps temporary fading scratches.</sub> | ![🍞 Knead](./docs/gifs/knead.gif)<br/>**🍞 Knead** (`knead`)<br/><sub>Rhythmic happy "making biscuits" massage with alternating front paws.</sub> |
| ![👅 Groom](./docs/gifs/groom.gif)<br/>**👅 Groom** (`groom`)<br/><sub>Delicate paw-licking face wash with rhythmic tongue animation.</sub> | ![🏮 Lucky Cat](./docs/gifs/lucky.gif)<br/>**🏮 Lucky Cat** (`lucky`)<br/><sub>Maneki-neko beckoning paw with red collar, gold bell, and Koban coin.</sub> |   |

</details>

<details>
<summary><strong>Care, Rest &amp; Cozy Poses (13)</strong></summary>

| Action | Action | Action |
| :---: | :---: | :---: |
| ![🐟 Eat](./docs/gifs/eat.gif)<br/>**🐟 Eat** (`eat`)<br/><sub>Happy head-bobbing kibble crunch (walks to Food Bowl in Objects mode).</sub> | ![🥛 Drink](./docs/gifs/drink.gif)<br/>**🥛 Drink** (`drink`)<br/><sub>Rhythmic tongue lapping from dish (walks to Water/Milk Dish in Objects mode).</sub> | ![🪣 Litter](./docs/gifs/use_litter.gif)<br/>**🪣 Litter** (`use_litter`)<br/><sub>Tidy digging & burying paws with flying sand specks (at Litter Box in Objects mode).</sub> |
| ![🛏️ Nap](./docs/gifs/nap.gif)<br/>**🛏️ Nap** (`nap`)<br/><sub>Peaceful breathing slumber with closed eyes (curls up on Cat Bed in Objects mode).</sub> | ![🍞 Cat Loaf](./docs/gifs/loaf.gif)<br/>**🍞 Cat Loaf** (`loaf`)<br/><sub>All four paws neatly tucked beneath a plump, cozy bread-loaf silhouette.</sub> | ![🥐 Croissant](./docs/gifs/croissant_nap.gif)<br/>**🥐 Croissant** (`croissant_nap`)<br/><sub>Curled into a compact warm cinnamon-roll nap posture.</sub> |
| ![🫠 Trust Flop](./docs/gifs/side_flop.gif)<br/>**🫠 Trust Flop** (`side_flop`)<br/><sub>Dramatic relaxed flop onto its side showing complete comfort.</sub> | ![💧 Sploot](./docs/gifs/liquid_cat.gif)<br/>**💧 Sploot** (`liquid_cat`)<br/><sub>Melted flat cat-is-liquid posture while keeping a cute round head.</sub> | ![🧘 Big Stretch](./docs/gifs/stretch.gif)<br/>**🧘 Big Stretch** (`stretch`)<br/><sub>Long horizontal morning stretch with happy closed eyes.</sub> |
| ![☀️ Cozy Perch](./docs/gifs/sunbeam_nap.gif)<br/>**☀️ Cozy Perch** (`sunbeam_nap`)<br/><sub>Warm sunbeam / stargazing perch nap with gentle breathing.</sub> | ![🐈 Tail Dangle](./docs/gifs/tail_dangle.gif)<br/>**🐈 Tail Dangle** (`tail_dangle`)<br/><sub>Perches tidily with its tail hanging and swaying lazily like a pendulum.</sub> | ![📖 Read Buddy](./docs/gifs/reading_buddy.gif)<br/>**📖 Read Buddy** (`reading_buddy`)<br/><sub>Curious tilted gaze with a cozy floating book icon keeping you company.</sub> |
| ![🙈 Back-Turned Sit](./docs/gifs/back_sit.gif)<br/>**🙈 Back-Turned Sit** (`back_sit`)<br/><sub>Classic aloof back-view sit calmly swishing its tail away from you.</sub> |   |   |

</details>

<details>
<summary><strong>Playground, Acrobatics &amp; Quirks (19)</strong></summary>

| Action | Action | Action |
| :---: | :---: | :---: |
| ![🐾 Walk](./docs/gifs/walk.gif)<br/>**🐾 Walk** (`walk`)<br/><sub>Natural 4-beat quadruped side-profile stroll across page surfaces.</sub> | ![⚡ 3AM Zoomies](./docs/gifs/zoomie.gif)<br/>**⚡ 3AM Zoomies** (`zoomie`)<br/><sub>High-speed bounding gallop with flying ears and tail.</sub> | ![🎯 Butt Wiggle](./docs/gifs/butt_wiggle.gif)<br/>**🎯 Butt Wiggle** (`butt_wiggle`)<br/><sub>Pre-pounce 3/4 haunch shimmy with blown-out attack pupils.</sub> |
| ![👀 Predator Stare](./docs/gifs/predator_stare.gif)<br/>**👀 Predator Stare** (`predator_stare`)<br/><sub>Locked-on Night Fury crouch stare before exploding into a sprint.</sub> | ![🦀 Crab Hop](./docs/gifs/crab_walk.gif)<br/>**🦀 Crab Hop** (`crab_walk`)<br/><sub>Sideways Halloween-arched spiky-fur crab bounce.</sub> | ![👻 Greebles!](./docs/gifs/greebles.gif)<br/>**👻 Greebles!** (`greebles`)<br/><sub>Spiky-furred frantic alert stance staring at invisible wall ghosts.</sub> |
| ![🎃 Halloween Arch](./docs/gifs/arch.gif)<br/>**🎃 Halloween Arch** (`arch`)<br/><sub>High arched spine with upright tail and ruffled back fur.</sub> | ![🐡 Puff Up](./docs/gifs/puff.gif)<br/>**🐡 Puff Up** (`puff`)<br/><sub>Full spiky fur halo and dilated eyes when startled.</sub> | ![🐍 Hiss](./docs/gifs/hiss.gif)<br/>**🐍 Hiss** (`hiss`)<br/><sub>Flattened ears, spiky fur aura, and tiny fangs bared.</sub> |
| ![😳 Startle](./docs/gifs/startle.gif)<br/>**😳 Startle** (`startle`)<br/><sub>Sudden arched spiky-fur spook jump.</sub> | ![🎪 Tightrope](./docs/gifs/tightrope.gif)<br/>**🎪 Tightrope** (`tightrope`)<br/><sub>Delicate side-to-side balancing walk along narrow UI edges.</sub> | ![🫣 Edge Peek](./docs/gifs/curtain_peek.gif)<br/>**🫣 Edge Peek** (`curtain_peek`)<br/><sub>Sly sideways head-peek with dilated curious eyes.</sub> |
| ![🫥 Shy Hide](./docs/gifs/peek_hide.gif)<br/>**🫥 Shy Hide** (`peek_hide`)<br/><sub>Tucks softly behind opaque cards with ears and eyes peeking out.</sub> | ![🌀 Tail Chase](./docs/gifs/tail_chase.gif)<br/>**🌀 Tail Chase** (`tail_chase`)<br/><sub>Grounded rapid left-right spin chasing its own swishing tail.</sub> | ![👃 Sniff Inspect](./docs/gifs/sniff_inspect.gif)<br/>**👃 Sniff Inspect** (`sniff_inspect`)<br/><sub>3/4 diagonal curious nose-dip sniffing nearby page elements.</sub> |
| ![🪜 Stair Hop](./docs/gifs/stair_step.gif)<br/>**🪜 Stair Hop** (`stair_step`)<br/><sub>Ballistic side-profile leap climbing between card ledges.</sub> | ![🧗 Wall Climb](./docs/gifs/climb.gif)<br/>**🧗 Wall Climb** (`climb`)<br/><sub>Sleek back-view alternating shoulder climb scaling tall panels.</sub> | ![🌿 Catnip Rush](./docs/gifs/catnip_rush.gif)<br/>**🌿 Catnip Rush** (`catnip_rush`)<br/><sub>Euphoric blep-faced wiggle and dilated eyes after sniffing catnip.</sub> |
| ![🧶 Graph Yarn](./docs/gifs/yarn_play.gif)<br/>**🧶 Graph Yarn** (`yarn_play`)<br/><sub>Playful chase and bat pose for yarn balls and knowledge-graph lines.</sub> |   |   |

</details>

---

## Embed SDK

```ts
import { apiVersion, mountHttyc } from 'httyc';
import 'httyc/httyc.css';

if (apiVersion !== 1) throw new Error('Unsupported HTTYC API');

const pet = mountHttyc({
  rootEl: document.getElementById('pet-root'),
  onActivate: () => openChat(),
  narrate: (text, mood) => updateStatusBar(text, mood),
});

pet.mountPlaygroundArena(document.getElementById('httyc-arena'), {
  load3DRenderer: () => import('httyc/3d'), // optional lazy Three.js 3D toggle
});
pet.mountConfigPanel(document.getElementById('httyc-config'), {
  expanded: true,
  showToybox: false,
  showTricks: false,
});

pet.setCoat('obsidian');       // decoupled from website light/dark theme!
pet.setTestMode(true);         // loop selected behavior without random switching
pet.talkToCat('slow blink');   // triggers behavior + sound + feline text reply
pet.registerSound('hiss', '/sounds/hiss.mp3');
pet.setCareMode('objects');
await pet.goTo(document.querySelector('#submit-btn'), { mark: true, say: 'Click here!' });
```

### Connecting to Purrfolio
- **Embedded companion:** Purrfolio runs `npm run sync:httyc` to copy `dist/httyc.es.js`, `dist/httyc-3d.es.js`, `dist/httyc.css`, `dist/index.d.ts`, `dist/sounds/*`, and `dist/stickers/*.gif` into `/kitty/`. Website-mutating LLM tools stay strictly inside Purrfolio.
- **Standalone / future Linux Desktop Pet:** Enable **External OpenAI Gateway (`/v1/*`)** in Purrfolio Studio (disabled by default) and point `HttycLlmClient` at `https://<your-domain>/v1` or local Ollama / llama.cpp.
- **Update tutorial:** See [docs/UPDATE_IN_HOST_PAGES.md](./docs/UPDATE_IN_HOST_PAGES.md) for step-by-step instructions to update Purrfolio, GitHub Pages, and any other host website whenever the main `HTTYC` repo changes.

---

## Test-Update Pipeline

HTTYC uses a standardized single-command pipeline (`scripts/verify-pipeline.mjs`) so every 2.5D, 3D, palette, and doc change stays verified:

```bash
# Standard fast pipeline: Build -> 2.5D/3D Material Audit -> Unit & Parity Tests
npm run pipeline

# Run only the 2.5D/3D material & link consistency audit
npm run audit:materials

# Full visual update: Re-render 58 2.5D GIFs + 6 3D GIFs -> Build -> Audit -> Tests
npm run pipeline:gifs

# Targeted GIF refresh for specific behaviors (uses headless Chromium + ffmpeg)
node scripts/verify-pipeline.mjs --gifs=thinking,ekekek,lucky
node scripts/verify-pipeline.mjs --gifs-3d
```

What `audit-materials.mjs` enforces:
1. Canonical palette sync between `packages/core/palette.ts` and `character/packs/noir/character.json` (`calico`, `obsidian`, `light`, `dark`).
2. Clean 4-perspective 2.5D SVG (volumetric gradients in all 4 views, zero stray cross-view crown highlights or yarn balls, aligned care bowl colors).
3. Self-contained CSS (zero undefined `@keyframes`, `prefers-reduced-motion` guard, decoupled `[data-httyc-coat]` and `[data-httyc-theme="dark"]`).
4. Clean runtime class toggles (zero duplicate/dead classes, 58/58 `startBehavior` coverage).
5. Full 3D parity & lifecycle hygiene (58/58 behaviors, Obsidian amber closed lids, `headPivot.scale` reset, non-fanged `ekekek`, Koban coin, thought bubble, Zzz, `visibilitychange` pause, `scene.traverse` GPU disposal, `ResizeObserver` sizing).
6. Bundle, audio, sticker GIF sync, and zero broken relative links/images in `README.md`.

---

## Acknowledgments & Inspiration
- **[jchen790/HowToTrainYourCat](https://github.com/jchen790/HowToTrainYourCat)** — An earlier (2017) web-cat project sharing the playful *How To Train Your Cat* pun and the real `meow.mp3` audio asset bundled in HTTYC's sound engine.
- **[YCkao5888/doro_avatar](https://github.com/YCkao5888/doro_avatar)** — Architectural inspiration for separating a standalone, framework-free embeddable avatar companion SDK (`apiVersion` contract, character packs, and guided element pointing).

## Docs
- [2.5D & 3D Cat Specification](./docs/superpowers/specs/2027-01-01-25d-3d-cat-spec.md) — Canonical anatomy, palette, renderer parity & pipeline spec
- [KITTY_AGENT.md](./KITTY_AGENT.md) — Standalone 2.5D/3D physics, autonomy & architecture guide
- [docs/ARCHITECTURE_AND_DECISIONS.md](./docs/ARCHITECTURE_AND_DECISIONS.md) — ADRs (`ADR-01`–`ADR-08`), 60fps perf audit & anatomy fixes
- [docs/UPDATE_IN_HOST_PAGES.md](./docs/UPDATE_IN_HOST_PAGES.md) — Step-by-step tutorial for updating Kitty in Purrfolio, GitHub Pages & other host sites
- [docs/HANDOFF.md](./docs/HANDOFF.md) — Engineering handoff, invariants & sync commands
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Completed milestones & planned targets
