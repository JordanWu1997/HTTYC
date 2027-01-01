#!/usr/bin/env node
/**
 * HTTYC Visual Behavior Studio & GIF Wardrobe Renderer
 * Renders every single behavior in BEHAVIOR_WARDROBE into a smooth 2.5D animated GIF
 * (docs/gifs/<id>.gif) using headless Chromium + ffmpeg 2-pass palettegen/paletteuse,
 * AND generates multi-frame visual inspection contact sheets so every single motion
 * can be visually audited for anatomy (<= 4 legs, 2 ears, zero clipping) & 2.5D quality!
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GIF_DIR = path.join(ROOT, 'docs', 'gifs');
const TMP_DIR = '/tmp/httyc-gif-frames';
const SHEET_DIR = process.env.HTTYC_AUDIT_DIR || '/tmp/httyc-audit-sheets';

function findChrome() {
  if (process.env.HTTYC_CHROME && fs.existsSync(process.env.HTTYC_CHROME)) return process.env.HTTYC_CHROME;
  const pwDir = path.join(process.env.HOME || '/home/ubuntu', '.cache', 'ms-playwright');
  if (fs.existsSync(pwDir)) {
    for (const d of fs.readdirSync(pwDir).filter((n) => n.startsWith('chromium-')).sort().reverse()) {
      const candidate = path.join(pwDir, d, 'chrome-linux', 'chrome');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  for (const sys of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']) {
    if (fs.existsSync(sys)) return sys;
  }
  throw new Error('Chromium binary not found. Set HTTYC_CHROME=/path/to/chrome.');
}
const CHROME = findChrome();

fs.mkdirSync(GIF_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });
fs.mkdirSync(SHEET_DIR, { recursive: true });

const { BEHAVIOR_WARDROBE } = await import(path.join(ROOT, 'dist/httyc.es.js'));
const ALL_ITEMS = BEHAVIOR_WARDROBE.flatMap((g) => g.items.map((it) => ({ ...it, group: g.title })));

// Optional filter via CLI args: node scripts/render-behavior-gifs.mjs blep yawn
const filterIds = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const TARGET_ITEMS = filterIds.length ? ALL_ITEMS.filter((it) => filterIds.includes(it.id)) : ALL_ITEMS;

// Exact CSS class + perspective mapping for studio-controlled deterministic frame capture
const BEHAVIOR_STAGE_CONFIG = {
  thinking: { cls: ['cat-thinking'] },
  blep: { cls: ['cat-blep'] },
  slow_blink: { cls: ['cat-slow-blink'] },
  headbonk: { cls: ['cat-headbonk'] },
  yawn: { cls: ['cat-yawn'] },
  lip_lick: { cls: ['cat-lip-lick'] },
  ekekek: { cls: ['cat-ekekek'] },
  head_shake: { cls: ['cat-head-shake'] },
  chin_rub: { cls: ['cat-chin-rub'] },
  sneeze: { cls: ['cat-sneeze'] },
  airplane_ears: { cls: ['cat-airplane-ears'] },
  radar_ears: { cls: ['cat-radar-ears'] },
  show_beans: { cls: ['cat-show-beans'] },
  spready_toes: { cls: ['cat-spready-toes'] },
  screen_tap: { cls: ['cat-screen-tap'] },
  belly_trap: { cls: ['cat-belly-trap'] },
  bunny_kick: { cls: ['cat-bunny-kick'] },
  slow_poke: { cls: ['cat-slow-poke'] },
  paw_shake: { cls: ['cat-paw-shake'] },
  air_biscuits: { cls: ['cat-air-biscuits'] },
  ear_wash: { cls: ['cat-ear-wash'] },
  hind_scratch: { cls: ['cat-hind-scratch'] },
  scratch_post: { cls: ['cat-scratch'] },
  knead: { cls: ['cat-knead'] },
  groom: { cls: ['cat-groom'] },
  lucky: { cls: ['cat-lucky'] },
  eat: { cls: ['cat-eating'] },
  drink: { cls: ['cat-drinking'] },
  use_litter: { cls: ['cat-litter'] },
  nap: { cls: ['cat-sleeping'] },
  loaf: { cls: ['cat-loaf'] },
  croissant_nap: { cls: ['cat-croissant'] },
  side_flop: { cls: ['cat-side-flop'] },
  liquid_cat: { cls: ['cat-liquid'] },
  stretch: { cls: ['cat-side', 'cat-stretch'] },
  sunbeam_nap: { cls: ['cat-sleeping', 'cat-sunbeam'] },
  tail_dangle: { cls: ['cat-tail-dangle'], prop: 'ledge' },
  reading_buddy: { cls: ['cat-reading-buddy'] },
  back_sit: { cls: ['cat-back'] },
  walk: { cls: ['cat-side', 'cat-walking'], motion: 'walk' },
  zoomie: { cls: ['cat-side', 'cat-zoomie'], motion: 'zoomie' },
  butt_wiggle: { cls: ['cat-3q', 'cat-butt-wiggle'] },
  predator_stare: { cls: ['cat-3q', 'cat-stare'] },
  crab_walk: { cls: ['cat-side', 'cat-crab-walk', 'cat-zoomie'], motion: 'crab' },
  greebles: { cls: ['cat-side', 'cat-greebles'], motion: 'greebles' },
  arch: { cls: ['cat-side', 'cat-arch'] },
  puff: { cls: ['cat-puff'] },
  hiss: { cls: ['cat-hiss'] },
  startle: { cls: ['cat-side', 'cat-arch', 'cat-startle'], motion: 'startle' },
  tightrope: { cls: ['cat-side', 'cat-walking', 'cat-tightrope'], prop: 'tightrope', motion: 'walk' },
  curtain_peek: { cls: ['cat-curtain-peek'], prop: 'curtain' },
  peek_hide: { cls: ['cat-peek'], prop: 'peekCard' },
  tail_chase: { cls: ['cat-tail-chase'] },
  sniff_inspect: { cls: ['cat-3q', 'cat-sniff'] },
  stair_step: { cls: ['cat-side', 'cat-pounce'], prop: 'stairs', motion: 'stair' },
  climb: { cls: ['cat-back', 'cat-climbing'], prop: 'wall', motion: 'climb' },
  catnip_rush: { cls: ['cat-catnip'], prop: 'catnip' },
  yarn_play: { cls: ['cat-side', 'cat-zoomie', 'cat-yarn-play'], motion: 'yarn' },
};

const cssText = fs.readFileSync(path.join(ROOT, 'dist', 'httyc.css'), 'utf8');
const { HTTYC_MARKUP } = await import('data:text/javascript,' + encodeURIComponent(
  fs.readFileSync(path.join(ROOT, 'packages', 'renderer-2d', 'spriteTemplate.ts'), 'utf8')
    .replace(/export function injectHttycDom[\s\S]*$/, '')
));

const STUDIO_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  :root {
    --bg: #faf9f5; --surface: #f2eee5; --card: #fffefa;
    --ink: #20201e; --text: #3e3e39; --muted: #67655f;
    --line: #e4dfd6; --line-strong: #cfc8bc; --accent: #a34e37;
    --accent-soft: #c7775e; --accent-tint: #f6ebe6; --ok: #2e7d57;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; width: 180px; height: 150px; overflow: hidden;
    background: linear-gradient(180deg, #faf7f0 0%, #f3ece0 74%, #e9dfd0 100%);
    font-family: system-ui, -apple-system, sans-serif;
  }
  /* 2.5D Studio Stage Floor Plane + Perspective Horizon */
  #stage {
    position: relative; width: 180px; height: 150px; overflow: hidden;
    border-radius: 12px;
  }
  #stage-floor {
    position: absolute; left: 0; right: 0; bottom: 0; height: 34px;
    background: linear-gradient(180deg, rgba(180,162,140,0.22) 0%, rgba(163,142,118,0.34) 100%);
    border-top: 1px solid rgba(163,142,118,0.32);
  }
  #stage-prop { position: absolute; inset: 0; pointer-events: none; z-index: 20; }
  ${cssText}
  /* Center Noir nicely in the 180x150 2.5D studio frame at 1.28x crisp detail */
  #fa-launcher {
    position: absolute !important;
    left: 34px;
    top: 38px;
    width: 112px !important;
    height: 94px !important;
    transform: translate3d(0, 0, 0) !important;
    z-index: 26;
    pointer-events: none !important;
  }
  #fa-launcher .cat-sprite { overflow: visible !important; }
  #fa-status-dot, #fa-tooltip, #fa-energy-wrap, #fa-emote { display: none !important; }
  /* 2.5D Stage Props for contextual behaviors */
  .prop-ledge {
    position: absolute; left: 18px; right: 18px; bottom: 26px; height: 18px;
    border-radius: 8px; background: #fffefa; border: 1.5px solid #d5cab8;
    box-shadow: 0 5px 10px rgba(0,0,0,0.1);
  }
  .prop-tightrope {
    position: absolute; left: 10px; right: 10px; bottom: 27px; height: 3px;
    border-radius: 99px; background: linear-gradient(90deg, #b89f86, #a34e37, #b89f86);
  }
  .prop-wall {
    position: absolute; left: 26px; right: 26px; top: 14px; bottom: 18px;
    border-radius: 10px; background: #fffefa; border: 1.5px solid #d8cfc0;
    box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  }
  .prop-stairs-1 {
    position: absolute; left: 16px; bottom: 24px; width: 64px; height: 16px;
    border-radius: 6px; background: #fffefa; border: 1.5px solid #d5cab8;
  }
  .prop-stairs-2 {
    position: absolute; right: 16px; bottom: 48px; width: 68px; height: 16px;
    border-radius: 6px; background: #fffefa; border: 1.5px solid #d5cab8;
  }
  .prop-peek-card {
    position: absolute; left: 22px; right: 22px; bottom: 16px; height: 50px;
    border-radius: 10px; background: #fffefa; border: 1.5px solid #cfc4b2;
    box-shadow: 0 6px 14px rgba(0,0,0,0.11); z-index: 32;
  }
  .prop-curtain {
    position: absolute; left: 0; top: 0; bottom: 0; width: 46px;
    background: linear-gradient(90deg, #e7ded0, #f4eee4);
    border-right: 2px solid #cfc4b2; z-index: 32;
  }
  .prop-catnip {
    position: absolute; right: 24px; bottom: 22px; width: 38px; height: 24px; z-index: 28;
  }
</style>
</head>
<body>
  <div id="stage">
    <div id="stage-floor"></div>
    <div id="stage-prop"></div>
    <div id="pet-host">${HTTYC_MARKUP}</div>
  </div>
  <script>
    const launcher = document.getElementById('fa-launcher');
    const propHost = document.getElementById('stage-prop');
    const BASE_CLS = ['group', 'httyc-launcher'];
    window.setBehavior = (cfg) => {
      launcher.className = BASE_CLS.concat(cfg.cls || []).join(' ');
      launcher.style.setProperty('--tail-angle', '0deg');
      launcher.style.setProperty('--ear-rot', '0deg');
      launcher.style.setProperty('--head-rot', '0deg');
      launcher.style.setProperty('--cat-tilt', '0deg');
      launcher.style.setProperty('--breath-scale', '1');
      launcher.style.left = '34px';
      launcher.style.top = '38px';
      propHost.innerHTML = '';
      if (cfg.prop === 'ledge') {
        propHost.innerHTML = '<div class="prop-ledge"></div>';
        launcher.style.top = '20px';
      } else if (cfg.prop === 'tightrope') {
        propHost.innerHTML = '<div class="prop-tightrope"></div>';
        launcher.style.top = '32px';
      } else if (cfg.prop === 'wall') {
        propHost.innerHTML = '<div class="prop-wall"></div>';
        launcher.style.top = '32px';
      } else if (cfg.prop === 'stairs') {
        propHost.innerHTML = '<div class="prop-stairs-1"></div><div class="prop-stairs-2"></div>';
      } else if (cfg.prop === 'peekCard') {
        propHost.innerHTML = '<div class="prop-peek-card"></div>';
        launcher.style.zIndex = '24';
        launcher.style.top = '48px';
      } else if (cfg.prop === 'curtain') {
        propHost.innerHTML = '<div class="prop-curtain"></div>';
        launcher.style.zIndex = '24';
        launcher.style.left = '6px';
        launcher.style.top = '40px';
      } else if (cfg.prop === 'catnip') {
        propHost.innerHTML = '<svg class="prop-catnip" viewBox="0 0 40 26"><ellipse cx="14" cy="18" rx="6" ry="3.5" fill="#4f9d69" transform="rotate(-18 14 18)"/><ellipse cx="24" cy="16" rx="6.5" ry="3.5" fill="#67c296" transform="rotate(14 24 16)"/><circle cx="19" cy="12" r="2.6" fill="#88d8b0"/></svg>';
      }
    };
    window.stepMotion = (motion, t) => {
      // Subtle natural procedural tail + Live2D-style 2.5D multi-layer depth parallax per frame t in [0, 1)
      const tailDeg = Math.round(Math.sin(t * Math.PI * 2) * 11);
      const px = (Math.sin(t * Math.PI * 2) * 2.1).toFixed(2);
      const py = (Math.cos(t * Math.PI * 2) * 0.9).toFixed(2);
      launcher.style.setProperty('--tail-angle', tailDeg + 'deg');
      launcher.style.setProperty('--px', px + 'px');
      launcher.style.setProperty('--py', py + 'px');
      if (motion === 'walk') {
        const dx = Math.round(Math.sin(t * Math.PI * 2) * 14);
        launcher.style.left = (34 + dx) + 'px';
      } else if (motion === 'zoomie') {
        const dx = Math.round(Math.sin(t * Math.PI * 4) * 24);
        launcher.style.left = (34 + dx) + 'px';
        launcher.style.setProperty('--cat-tilt', (Math.cos(t * Math.PI * 4) > 0 ? 7 : -7) + 'deg');
      } else if (motion === 'crab') {
        const dx = Math.round(Math.sin(t * Math.PI * 2) * 18);
        launcher.style.left = (34 + dx) + 'px';
      } else if (motion === 'greebles') {
        const dx = Math.round(Math.sin(t * Math.PI * 4) * 10);
        launcher.style.left = (34 + dx) + 'px';
        launcher.classList.toggle('cat-facing-left', t >= 0.5);
      } else if (motion === 'startle') {
        const arc = Math.sin(t * Math.PI);
        const dy = Math.round(-arc * 24);
        launcher.style.top = (38 + dy) + 'px';
      } else if (motion === 'stair') {
        // Parabolic 2.5D leap from lower step to upper step!
        const p = t < 0.7 ? t / 0.7 : 1;
        const x = Math.round(14 + p * 44);
        const y = Math.round(36 - p * 24 - Math.sin(p * Math.PI) * 22);
        launcher.style.left = x + 'px';
        launcher.style.top = y + 'px';
      } else if (motion === 'climb') {
        const dy = Math.round(Math.sin(t * Math.PI * 2) * -10);
        launcher.style.top = (34 + dy) + 'px';
      } else if (motion === 'yarn') {
        const dx = Math.round(Math.sin(t * Math.PI * 2) * 10);
        launcher.style.left = (28 + dx) + 'px';
      }
    };
  </script>
</body>
</html>`;

// Serve STUDIO_HTML on a temporary local port
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(STUDIO_HTML);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const userDataDir = `/tmp/httyc-gif-chrome-${Date.now()}`;
const chromeProc = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--remote-debugging-port=9241',
    `--user-data-dir=${userDataDir}`,
    '--window-size=180,150',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

let wsUrl = null;
for (let i = 0; i < 50; i++) {
  try {
    const r = await fetch('http://127.0.0.1:9241/json/list');
    if (r.ok) {
      const list = await r.json();
      const page = list.find((t) => t.type === 'page');
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    }
  } catch {}
  await sleep(120);
}
if (!wsUrl) throw new Error('Chrome failed to start');

const ws = new WebSocket(wsUrl);
let seq = 0;
const pending = new Map();
await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true });
  ws.addEventListener('error', rej, { once: true });
});
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(m.error.message));
    else resolve(m.result);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 180, height: 150, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
  await sleep(500);

  const FRAMES = 16;
  const FRAME_MS = 95; // ~10.5 fps smooth loop (~1.5s)

  for (let idx = 0; idx < TARGET_ITEMS.length; idx++) {
    const item = TARGET_ITEMS[idx];
    const cfg = BEHAVIOR_STAGE_CONFIG[item.id] || { cls: [] };
    const frameDir = path.join(TMP_DIR, item.id);
    fs.rmSync(frameDir, { recursive: true, force: true });
    fs.mkdirSync(frameDir, { recursive: true });

    await send('Runtime.evaluate', { expression: `window.setBehavior(${JSON.stringify(cfg)})` });
    await sleep(60);

    for (let f = 0; f < FRAMES; f++) {
      const t = f / FRAMES;
      await send('Runtime.evaluate', { expression: `window.stepMotion(${JSON.stringify(cfg.motion || '')}, ${t})` });
      await sleep(FRAME_MS);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(frameDir, `f_${String(f).padStart(2, '0')}.png`), Buffer.from(data, 'base64'));
    }

    const outGif = path.join(GIF_DIR, `${item.id}.gif`);
    const palette = path.join(frameDir, 'palette.png');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-framerate', '11',
      '-i', path.join(frameDir, 'f_%02d.png'),
      '-vf', 'palettegen=max_colors=96:stats_mode=diff',
      palette,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-framerate', '11',
      '-i', path.join(frameDir, 'f_%02d.png'),
      '-i', palette,
      '-lavfi', 'paletteuse=dither=bayer:bayer_scale=3',
      '-loop', '0',
      outGif,
    ]);
    if ((idx + 1) % 10 === 0 || idx === TARGET_ITEMS.length - 1) {
      console.log(`Rendered ${idx + 1}/${TARGET_ITEMS.length}: ${item.id}.gif`);
    }
  }

  // Generate 4-keyframe-per-behavior visual audit contact sheets (12 behaviors per PNG sheet!)
  const PER_SHEET = 12;
  const sheetCount = Math.ceil(ALL_ITEMS.length / PER_SHEET);
  for (let s = 0; s < sheetCount; s++) {
    const slice = ALL_ITEMS.slice(s * PER_SHEET, (s + 1) * PER_SHEET);
    const rowsHtml = slice.map((it) => {
      const dir = path.join(TMP_DIR, it.id);
      const picks = ['f_00.png', 'f_05.png', 'f_10.png', 'f_14.png']
        .map((fn) => {
          const p = path.join(dir, fn);
          return fs.existsSync(p) ? `data:image/png;base64,${fs.readFileSync(p).toString('base64')}` : '';
        });
      return `<div class="row"><div class="lbl"><strong>${it.id}</strong><br/><span>${it.label}</span></div>${picks.map((src) => `<img src="${src}" />`).join('')}</div>`;
    }).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"/><style>
      body{margin:12px;background:#fff;font-family:system-ui,sans-serif;color:#222;}
      .row{display:flex;align-items:center;gap:8px;margin-bottom:8px;border-bottom:1px solid #eee;padding-bottom:6px;}
      .lbl{width:140px;font-size:12px;line-height:1.3;}
      img{width:135px;height:112px;border:1px solid #ddd;border-radius:8px;}
    </style></head><body>${rowsHtml}</body></html>`;
    const sheetHtmlPath = path.join(SHEET_DIR, `sheet_${s + 1}.html`);
    fs.writeFileSync(sheetHtmlPath, html);
    const sheetH = slice.length * 127 + 28;
    await send('Emulation.setDeviceMetricsOverride', { width: 760, height: sheetH, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `file://${sheetHtmlPath}` });
    await sleep(300);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHEET_DIR, `audit_sheet_${s + 1}.png`), Buffer.from(data, 'base64'));
  }
  console.log(`Generated ${sheetCount} visual audit contact sheets in ${SHEET_DIR}`);
} finally {
  ws.close();
  chromeProc.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
