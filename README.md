# HTTYC — How To Train Your Cat

A standalone, framework-free **2.5D autonomous cat companion SDK** extracted from **Purrfolio** (*Noir*). HTTYC keeps all companion physics, pluggable world objects, and configuration UI cleanly separated from host websites while exposing a tiny versioned API (`apiVersion = 1`) and an optional OpenAI-compatible LLM client.

## Features
- **Zero framework overhead & 60fps zero-reflow engine:** Pure TypeScript + SVG + scoped CSS (`dist/httyc.es.js` + `dist/httyc.css`) with zero per-frame layout reflows (`getBoundingClientRect` cached outside `rAF`), dirty-checked `translate3d` + CSS variable writes, and scoped surface scanning.
- **Decoupled Coat vs. Website Theme:** Switch freely between **🧡 Calico** and **🖤 Obsidian** coats (`setCoat('calico' | 'obsidian')`) in both 2.5D and 3D independently of whether the host website is in Light or Dark mode!
- **Real 2.5D physics on PC & Phone:** Fixed `60 Hz` timestep, downward gravity (`+1650 px/s²`), friction, momentum, ballistic jump reachability, swept landings on page cards, lines, buttons, and bottom navigation docks, plus real-DOM occlusion.
- **Independent feline brain, Behavior Test Loop & Trace Mouse:** Continuous needs, personality traits, `156°` perception cone, procedural breathing/tail/slow-blinks, circadian phase drift, a **🧪 Test Loop** mode (`setTestMode(true)`) that pauses random motion switching to repeatedly test one behavior at a time, and a toggleable **Trace Mouse** mode (`setCursorTrackEnabled`).
- **Interactive Kitty Talkback & Extensible Real Cat Audio (`meow.mp3`):** Built-in talkback textbox (`talkToCat(text)`) where Noir responds in text and performs matching actions/objects, paired with opt-in real cat voice playback (`assets/sounds/meow.mp3`, muted by default) and `registerSound(behavior, url)` for per-behavior custom audio clips.
- **Two Care System Modes (`Instant` vs. `World Objects`):**
  - **Instant Mode:** Eat, drink, use litter, and nap immediately anywhere.
  - **World Objects Mode:** Places draggable, gravity-obeying **Food Bowl**, **Water / Milk Dish** (click to swap water↔milk & refill), **Litter Box**, and **Cat Bed** objects inside `#httyc-objects-layer` — Noir only eats, drinks, uses litter, and naps at the corresponding object regions.
- **Draggable World Objects & Toys:** Self-contained **Paper Box**, **Yarn Ball**, **Catnip**, **Feather Wand**, and **Red Laser Pointer** (plus custom pluggable `HttycWorldObject` registration via `pet.objects.register(...)`).
- **OOP Cat Actions & LINE-Sticker Studio (`CatAction` + `ActionRegistry`):** Every one of the 58 behaviors is a self-contained OOP `CatAction` object browsed in a visual LINE-sticker-style grid (`🎨 Stickers`). Tap any sticker to play/loop it, or click `⚙` to tune its **Emote Bubbles**, **Talkback Reply & Trigger Keywords**, **Sound URL / Upload / Pitch / Volume / Clip Length**, **Duration**, and **Auto-Roam Weight** — plus **✨ Clone as New Sticker** and **Export / Import Sticker Pack JSON**.
- **Mountable UI Panels:** `pet.mountPlaygroundArena(el)` (Free Page ↔ Mini Stage, live `🎨 2.5D ↔ 🧊 3D` switcher, `🧪 Test Loop`, Kitty Talkback bar, World Objects & LINE-Sticker Studio) and `pet.mountConfigPanel(el)` (Profile, Coat Color, Test Loop, Care Mode, Trace Mouse, Roam, `meow.mp3` Sound, Size, Energy & Quick Care).
- **Guided pointing (`goTo`):** Walk/hop Noir beside any `Element` or `Range` with an optional non-blocking highlight ring and emote.
- **Optional OpenAI-compatible client:** `HttycLlmClient` connects standalone/desktop HTTYC to any `/v1` endpoint (such as Purrfolio's optional, **disabled-by-default** read-only `/v1/*` gateway, Ollama, or llama.cpp).

## Quickstart
```bash
npm run build        # emits dist/httyc.es.js, dist/httyc.css, dist/index.d.ts
npm test             # runs 18 Node built-in unit tests (physics, objects, OOP actions, sticker packs, audio, LLM client)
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

pet.setCoat('obsidian');       // decoupled from website light/dark theme!
pet.setTestMode(true);         // loop selected behavior without random switching
pet.talkToCat('slow blink');   // triggers behavior + sound + feline text reply
pet.registerSound('hiss', '/sounds/hiss.mp3'); // extensible per-behavior audio
pet.actions.update('blep', { emotes: ['😛 custom!'], sound: { playbackRate: 1.3 } });
pet.actions.clone('headbonk', { title: '💥 Mega Bonk', keywords: ['megabonk'] });
const packJson = JSON.stringify(pet.exportActionPack('My Pack'));
pet.importActionPack(packJson);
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

## 🎨 OOP Cat Actions & LINE-Sticker Studio

Every one of HTTYC's 58 cat behaviors is modeled as a self-contained OOP **`CatAction`** instance managed by **`ActionRegistry`** (`packages/actions/`), mirroring the LINE Sticker Store paradigm: browse square animated stickers, tap to play (or loop continuously in `🧪 Test Loop`), click **`⚙`** to tune sound, text, keywords, duration, and auto-roam weight action-by-action, clone any pose with **`✨ Clone as New Sticker`**, and share packs via **`httyc-sticker-pack-v1` JSON Export/Import**.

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
      <p align="center"><em>Desktop — 6-column LINE-Sticker Grid &amp; Inline <code>StickerInspector</code> (Text, Talkback, Audio Upload, Pitch, Volume &amp; Auto-Roam)</em></p>
    </td>
    <td width="28%" valign="top">
      <img src="./docs/assets/sticker-studio-phone.png" alt="Mobile LINE-Sticker Studio — 2-column responsive animated sticker browser" />
      <p align="center"><em>Mobile (390×844) — 2-column Sticker Browser</em></p>
    </td>
  </tr>
</table>

## 🧊 Optional 3D Three.js Renderer (`httyc/3d`)

Need true 3D orbital views? HTTYC ships an optional, lazy-loaded **Three.js WebGL 3D cat renderer** (`packages/renderer-3d/Noir3DRenderer.ts`, `dist/httyc-3d.es.js`) that shares all **58 behaviors**, decoupled Calico/Obsidian procedural coat textures, 3D pink toe beans, 5-segment articulated tail, and interactive 360° drag-to-orbit while keeping the core 2.5D SDK (`dist/httyc.es.js`) 100% zero-dependency. All 3D demos below use the same warm light-mode studio backdrop as the 2.5D wardrobe.

| 3D Showcase | 3D Showcase | 3D Showcase |
| :---: | :---: | :---: |
| ![3D Calico Turntable](./docs/gifs/3d_light_turntable_calico.gif)<br/>**3D Calico Turntable** (`slow_blink`)<br/><sub>360° orbital view with procedural Calico coat & floating 3D heart.</sub> | ![3D Obsidian Turntable](./docs/gifs/3d_light_turntable_obsidian.gif)<br/>**3D Obsidian Turntable** (`blep`)<br/><sub>Sleek velvety Obsidian coat on light studio backdrop with luminous amber eyes & blep.</sub> | ![3D 3AM Zoomies](./docs/gifs/3d_light_zoomie.gif)<br/>**3D 3AM Zoomies** (`zoomie`)<br/><sub>True 3D mid-air bounding 4-legged gallop & dynamic contact shadow.</sub> |
| ![3D Toe Beans](./docs/gifs/3d_light_show_beans.gif)<br/>**3D Toe Beans** (`show_beans`)<br/><sub>Real 3D pink toe-bean pads raised on the same 4 articulated legs.</sub> | ![3D Belly Roll](./docs/gifs/3d_light_belly_roll.gif)<br/>**3D Belly Roll** (`belly_trap`)<br/><sub>Calico coat full 3D roll onto back showing all 4 pink-padded paws & happy eyes.</sub> | ![3D Ear Scratch](./docs/gifs/3d_light_hind_scratch.gif)<br/>**3D Ear Scratch** (`hind_scratch`)<br/><sub>Articulated 3D right hind leg fluttering behind the tilted ear.</sub> |

<p align="center">
  <img src="./docs/assets/demo-3d-light-mode.png" alt="Live 3D Obsidian Noir on a light-mode page demonstrating decoupled coat and theme" width="85%" /><br/>
  <sub><em>Live Three.js 3D mode with <strong>Obsidian coat</strong> on a warm <strong>light-mode page</strong> (coat color is decoupled from website theme), plus <code>🧪 Test Loop</code> and Kitty Talkback.</em></sub>
</p>

```ts
pet.mountPlaygroundArena(document.getElementById('httyc-arena'), {
  load3DRenderer: () => import('httyc/3d'), // unlocks live 🎨 2.5D <-> 🧊 3D toggle!
});
```

## 🎭 2.5D Volumetric Behavior Wardrobe (58 Visually Verified Motions)

Every 2.5D animation below uses volumetric fur gradients, neck ambient-occlusion shadows, glassy eye domes, and Live2D-style multi-layer depth parallax (`--px`/`--py`), rendered directly from HTTYC's engine and audited frame-by-frame for feline anatomy (strictly 2 ears, ≤ 4 legs/paws, shoulder-pivoted limbs, and 2.5D contact shadows).

### Face, Tongue & Ears (12)

| Action | Action | Action |
| :---: | :---: | :---: |
| ![💭 Think](./docs/gifs/thinking.gif)<br/>**💭 Think** (`thinking`)<br/><sub>Curious head tilt with animated thought bubble and rhythmic paw tap.</sub> | ![😛 Blep](./docs/gifs/blep.gif)<br/>**😛 Blep** (`blep`)<br/><sub>Tiny pink tongue accidentally left poking out in serene confusion.</sub> | ![💕 Slow Blink](./docs/gifs/slow_blink.gif)<br/>**💕 Slow Blink** (`slow_blink`)<br/><sub>Classic feline "I love you" slow eye close with floating heart.</sub> |
| ![🥰 Headbonk](./docs/gifs/headbonk.gif)<br/>**🥰 Headbonk** (`headbonk`)<br/><sub>Affectionate forehead bunting nudge with happy closed eyes.</sub> | ![🥱 Fang Yawn](./docs/gifs/yawn.gif)<br/>**🥱 Fang Yawn** (`yawn`)<br/><sub>Wide sleepy stretch-yawn revealing tiny white feline fangs.</sub> | ![😋 Lip Lick](./docs/gifs/lip_lick.gif)<br/>**😋 Lip Lick** (`lip_lick`)<br/><sub>Quick flicking pink tongue after a tasty treat or meal.</sub> |
| ![🗣️ Ekekek](./docs/gifs/ekekek.gif)<br/>**🗣️ Ekekek** (`ekekek`)<br/><sub>Rapid bird-watching jaw chatter with wide dilated pupils.</sub> | ![💫 Head Shake](./docs/gifs/head_shake.gif)<br/>**💫 Head Shake** (`head_shake`)<br/><sub>Brisk side-to-side head shake to reset whiskers and ears.</sub> | ![😊 Chin Rub](./docs/gifs/chin_rub.gif)<br/>**😊 Chin Rub** (`chin_rub`)<br/><sub>Blissful cheek-and-chin scent marking with closed eyes.</sub> |
| ![🤧 Sneeze](./docs/gifs/sneeze.gif)<br/>**🤧 Sneeze** (`sneeze`)<br/><sub>Flattened ears and scrunched face followed by a snappy achoo recoil.</sub> | ![✈️ Airplane Ears](./docs/gifs/airplane_ears.gif)<br/>**✈️ Airplane Ears** (`airplane_ears`)<br/><sub>Ears swept flat sideways in annoyed or hyper-alert mode.</sub> | ![📡 Radar Ears](./docs/gifs/radar_ears.gif)<br/>**📡 Radar Ears** (`radar_ears`)<br/><sub>Independent left/right ear swivels scanning ambient sounds.</sub> |

### Paws, Beans & Claws (14)

| Action | Action | Action |
| :---: | :---: | :---: |
| ![🐾 Toe Beans](./docs/gifs/show_beans.gif)<br/>**🐾 Toe Beans** (`show_beans`)<br/><sub>Shows off raised pink toe-bean paw pads (strictly 4 legs!).</sub> | ![🖐️ Spready Toes](./docs/gifs/spready_toes.gif)<br/>**🖐️ Spready Toes** (`spready_toes`)<br/><sub>Stretches both pink-padded paws wide apart in a luxurious toe spread.</sub> | ![🪟 Tap Glass](./docs/gifs/screen_tap.gif)<br/>**🪟 Tap Glass** (`screen_tap`)<br/><sub>Alternating paw taps against the browser glass for attention.</sub> |
| ![🪤 Belly Roll](./docs/gifs/belly_trap.gif)<br/>**🪤 Belly Roll** (`belly_trap`)<br/><sub>Inviting grounded belly-up roll showing soft tummy and toe beans.</sub> | ![🐇 Bunny Kick](./docs/gifs/bunny_kick.gif)<br/>**🐇 Bunny Kick** (`bunny_kick`)<br/><sub>Rapid alternating hind/front kicks like wrestling a plush toy.</sub> | ![👉 Slow Poke](./docs/gifs/slow_poke.gif)<br/>**👉 Slow Poke** (`slow_poke`)<br/><sub>Polite single-paw reach-and-tap pivoting naturally from the shoulder.</sub> |
| ![💦 Wet Paw Flick](./docs/gifs/paw_shake.gif)<br/>**💦 Wet Paw Flick** (`paw_shake`)<br/><sub>Disgusted rapid front-paw flick shaking off imaginary water drops.</sub> | ![🥐 Air Biscuits](./docs/gifs/air_biscuits.gif)<br/>**🥐 Air Biscuits** (`air_biscuits`)<br/><sub>Blissful mid-air alternating kneading with visible toe beans.</sub> | ![🧼 Ear Wash](./docs/gifs/ear_wash.gif)<br/>**🧼 Ear Wash** (`ear_wash`)<br/><sub>Shoulder-pivoted front paw curving over the face to wash behind an ear.</sub> |
| ![🦵 Ear Scratch](./docs/gifs/hind_scratch.gif)<br/>**🦵 Ear Scratch** (`hind_scratch`)<br/><sub>Classic rapid hind-leg flutter scratching behind the right ear.</sub> | ![🪑 Claw Scars](./docs/gifs/scratch_post.gif)<br/>**🪑 Claw Scars** (`scratch_post`)<br/><sub>Energetic vertical clawing motion that stamps temporary fading scratches.</sub> | ![🍞 Knead](./docs/gifs/knead.gif)<br/>**🍞 Knead** (`knead`)<br/><sub>Rhythmic happy "making biscuits" massage with alternating front paws.</sub> |
| ![👅 Groom](./docs/gifs/groom.gif)<br/>**👅 Groom** (`groom`)<br/><sub>Delicate paw-licking face wash with rhythmic tongue animation.</sub> | ![🏮 Lucky Cat](./docs/gifs/lucky.gif)<br/>**🏮 Lucky Cat** (`lucky`)<br/><sub>Maneki-neko beckoning paw with red collar, gold bell, and Koban coin.</sub> |   |

### Care, Rest & Cozy Poses (13)

| Action | Action | Action |
| :---: | :---: | :---: |
| ![🐟 Eat](./docs/gifs/eat.gif)<br/>**🐟 Eat** (`eat`)<br/><sub>Happy head-bobbing kibble crunch (walks to Food Bowl in Objects mode).</sub> | ![🥛 Drink](./docs/gifs/drink.gif)<br/>**🥛 Drink** (`drink`)<br/><sub>Rhythmic tongue lapping from dish (walks to Water/Milk Dish in Objects mode).</sub> | ![🪣 Litter](./docs/gifs/use_litter.gif)<br/>**🪣 Litter** (`use_litter`)<br/><sub>Tidy digging & burying paws with flying sand specks (at Litter Box in Objects mode).</sub> |
| ![🛏️ Nap](./docs/gifs/nap.gif)<br/>**🛏️ Nap** (`nap`)<br/><sub>Peaceful breathing slumber with closed eyes (curls up on Cat Bed in Objects mode).</sub> | ![🍞 Cat Loaf](./docs/gifs/loaf.gif)<br/>**🍞 Cat Loaf** (`loaf`)<br/><sub>All four paws neatly tucked beneath a plump, cozy bread-loaf silhouette.</sub> | ![🥐 Croissant](./docs/gifs/croissant_nap.gif)<br/>**🥐 Croissant** (`croissant_nap`)<br/><sub>Curled into a compact warm cinnamon-roll nap posture.</sub> |
| ![🫠 Trust Flop](./docs/gifs/side_flop.gif)<br/>**🫠 Trust Flop** (`side_flop`)<br/><sub>Dramatic relaxed flop onto its side showing complete comfort.</sub> | ![💧 Sploot](./docs/gifs/liquid_cat.gif)<br/>**💧 Sploot** (`liquid_cat`)<br/><sub>Melted flat cat-is-liquid posture while keeping a cute round head.</sub> | ![🧘 Big Stretch](./docs/gifs/stretch.gif)<br/>**🧘 Big Stretch** (`stretch`)<br/><sub>Long horizontal morning stretch with happy closed eyes.</sub> |
| ![☀️ Cozy Perch](./docs/gifs/sunbeam_nap.gif)<br/>**☀️ Cozy Perch** (`sunbeam_nap`)<br/><sub>Warm sunbeam / stargazing perch nap with gentle breathing.</sub> | ![🐈 Tail Dangle](./docs/gifs/tail_dangle.gif)<br/>**🐈 Tail Dangle** (`tail_dangle`)<br/><sub>Perches tidily with its tail hanging and swaying lazily like a pendulum.</sub> | ![📖 Read Buddy](./docs/gifs/reading_buddy.gif)<br/>**📖 Read Buddy** (`reading_buddy`)<br/><sub>Curious tilted gaze with a cozy floating book icon keeping you company.</sub> |
| ![🙈 Back-Turned Sit](./docs/gifs/back_sit.gif)<br/>**🙈 Back-Turned Sit** (`back_sit`)<br/><sub>Classic aloof back-view sit calmly swishing its tail away from you.</sub> |   |   |

### Playground, Acrobatics & Quirks (19)

| Action | Action | Action |
| :---: | :---: | :---: |
| ![🐾 Walk](./docs/gifs/walk.gif)<br/>**🐾 Walk** (`walk`)<br/><sub>Natural 4-beat quadruped side-profile stroll across page surfaces.</sub> | ![⚡ 3AM Zoomies](./docs/gifs/zoomie.gif)<br/>**⚡ 3AM Zoomies** (`zoomie`)<br/><sub>High-speed bounding gallop with flying ears and tail.</sub> | ![🎯 Butt Wiggle](./docs/gifs/butt_wiggle.gif)<br/>**🎯 Butt Wiggle** (`butt_wiggle`)<br/><sub>Pre-pounce 3/4 haunch shimmy with blown-out attack pupils.</sub> |
| ![👀 Predator Stare](./docs/gifs/predator_stare.gif)<br/>**👀 Predator Stare** (`predator_stare`)<br/><sub>Locked-on Night Fury crouch stare before exploding into a sprint.</sub> | ![🦀 Crab Hop](./docs/gifs/crab_walk.gif)<br/>**🦀 Crab Hop** (`crab_walk`)<br/><sub>Sideways Halloween-arched spiky-fur crab bounce.</sub> | ![👻 Greebles!](./docs/gifs/greebles.gif)<br/>**👻 Greebles!** (`greebles`)<br/><sub>Spiky-furred frantic alert stance staring at invisible wall ghosts.</sub> |
| ![🎃 Halloween Arch](./docs/gifs/arch.gif)<br/>**🎃 Halloween Arch** (`arch`)<br/><sub>High arched spine with upright tail and ruffled back fur.</sub> | ![🐡 Puff Up](./docs/gifs/puff.gif)<br/>**🐡 Puff Up** (`puff`)<br/><sub>Full spiky fur halo and dilated eyes when startled.</sub> | ![🐍 Hiss](./docs/gifs/hiss.gif)<br/>**🐍 Hiss** (`hiss`)<br/><sub>Flattened ears, spiky fur aura, and tiny fangs bared.</sub> |
| ![😳 Startle](./docs/gifs/startle.gif)<br/>**😳 Startle** (`startle`)<br/><sub>Sudden arched spiky-fur spook jump.</sub> | ![🎪 Tightrope](./docs/gifs/tightrope.gif)<br/>**🎪 Tightrope** (`tightrope`)<br/><sub>Delicate side-to-side balancing walk along narrow UI edges.</sub> | ![🫣 Edge Peek](./docs/gifs/curtain_peek.gif)<br/>**🫣 Edge Peek** (`curtain_peek`)<br/><sub>Sly sideways head-peek with dilated curious eyes.</sub> |
| ![🫥 Shy Hide](./docs/gifs/peek_hide.gif)<br/>**🫥 Shy Hide** (`peek_hide`)<br/><sub>Tucks softly behind opaque cards with ears and eyes peeking out.</sub> | ![🌀 Tail Chase](./docs/gifs/tail_chase.gif)<br/>**🌀 Tail Chase** (`tail_chase`)<br/><sub>Grounded rapid left-right spin chasing its own swishing tail.</sub> | ![👃 Sniff Inspect](./docs/gifs/sniff_inspect.gif)<br/>**👃 Sniff Inspect** (`sniff_inspect`)<br/><sub>3/4 diagonal curious nose-dip sniffing nearby page elements.</sub> |
| ![🪜 Stair Hop](./docs/gifs/stair_step.gif)<br/>**🪜 Stair Hop** (`stair_step`)<br/><sub>Ballistic side-profile leap climbing between card ledges.</sub> | ![🧗 Wall Climb](./docs/gifs/climb.gif)<br/>**🧗 Wall Climb** (`climb`)<br/><sub>Sleek back-view alternating shoulder climb scaling tall panels.</sub> | ![🌿 Catnip Rush](./docs/gifs/catnip_rush.gif)<br/>**🌿 Catnip Rush** (`catnip_rush`)<br/><sub>Euphoric blep-faced wiggle and dilated eyes after sniffing catnip.</sub> |
| ![🧶 Graph Yarn](./docs/gifs/yarn_play.gif)<br/>**🧶 Graph Yarn** (`yarn_play`)<br/><sub>Playful chase and bat pose for yarn balls and knowledge-graph lines.</sub> |   |   |

## Acknowledgments & Inspiration
- **[jchen790/HowToTrainYourCat](https://github.com/jchen790/HowToTrainYourCat)** — An earlier (2017) web-cat project sharing the playful *How To Train Your Cat* pun, the joyful premise of hanging out with an independent virtual cat in the browser, and the charming real `meow.mp3` audio asset bundled in HTTYC's extensible sound engine.
- **[YCkao5888/doro_avatar](https://github.com/YCkao5888/doro_avatar)** — Architectural inspiration for cleanly separating a standalone, framework-free embeddable avatar companion SDK (`apiVersion` embed contract, character pack separation, and guided element pointing) from host web applications.

## Docs
- [docs/HANDOFF.md](./docs/HANDOFF.md) — Engineering handoff, invariants, build/sync commands & polish backlog
- [docs/ARCHITECTURE_AND_DECISIONS.md](./docs/ARCHITECTURE_AND_DECISIONS.md) — Architecture Decision Records, 60fps performance audit & anatomy log
- [KITTY_AGENT.md](./KITTY_AGENT.md) — 2.5D physics & autonomy architecture
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Character packs, guided UX, and planned Linux Desktop Pet
