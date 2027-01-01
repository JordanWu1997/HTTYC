#!/usr/bin/env node
/**
 * HTTYC 3D Three.js Showcase GIF Renderer & Visual Anatomy Auditor
 * Renders real WebGL Three.js 3D Noir animations (Calico + Obsidian coats, 360° turntable,
 * zoomie gallop, toe beans, belly roll, hind-leg ear scratch) into docs/gifs/3d_*.gif
 * and a multi-angle visual inspection contact sheet!
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GIF_DIR = path.join(ROOT, 'docs', 'gifs');
const TMP_DIR = '/tmp/httyc-3d-frames';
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

const SHOWCASES = [
  { id: '3d_light_turntable_calico', label: '3D Calico Turntable', coat: 'calico', behavior: 'slow_blink', spin: true },
  { id: '3d_light_turntable_obsidian', label: '3D Obsidian Turntable', coat: 'obsidian', behavior: 'blep', spin: true },
  { id: '3d_light_zoomie', label: '3D 3AM Zoomies', coat: 'calico', behavior: 'zoomie', yaw: 0.72 },
  { id: '3d_light_show_beans', label: '3D Toe Beans', coat: 'calico', behavior: 'show_beans', yaw: 0.12 },
  { id: '3d_light_belly_roll', label: '3D Belly Roll', coat: 'calico', behavior: 'belly_trap', yaw: 0.25 },
  { id: '3d_light_hind_scratch', label: '3D Ear Scratch', coat: 'calico', behavior: 'hind_scratch', yaw: 0.35 },
];

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/httyc-3d.es.js') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    res.end(fs.readFileSync(path.join(ROOT, 'dist', 'httyc-3d.es.js')));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html><html><head><meta charset="utf-8"/><style>
    html,body{margin:0;padding:0;width:240px;height:200px;overflow:hidden;background:#faf7f0;}
    body.dark{background:radial-gradient(circle at 50% 60%, #262420, #141413);}
    body.light{background:radial-gradient(circle at 50% 60%, #fffaf2, #efe6d6);}
    #host{width:240px;height:200px;}
  </style></head><body class="light"><div id="host"></div>
  <script type="module">
    import { Noir3DRenderer } from '/httyc-3d.es.js';
    const host = document.getElementById('host');
    const r = new Noir3DRenderer({ container: host, coat: 'calico', width: 240, height: 200, interactiveOrbit: false });
    window.__r3d = r;
    window.setScene = (coat, behavior, yaw, pitch, t) => {
      // Consistent light-mode studio backdrop for ALL 3D demos (decoupled from coat color!)
      document.body.className = 'light';
      r.setCoat(coat);
      r.setBehavior(behavior);
      r.setOrbit(yaw, pitch);
      r.renderFrame(t);
    };
  </script></body></html>`);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const userDataDir = `/tmp/httyc-3d-chrome-${Date.now()}`;
const cleanEnv = { ...process.env };
delete cleanEnv.DISPLAY;
const chromeProc = spawn(
  CHROME,
  [
    '--headless=new',
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--remote-debugging-port=9242',
    `--user-data-dir=${userDataDir}`,
    '--window-size=240,200',
    'about:blank',
  ],
  { env: cleanEnv, stdio: 'ignore' }
);

let wsUrl = null;
for (let i = 0; i < 50; i++) {
  try {
    const r = await fetch('http://127.0.0.1:9242/json/list');
    if (r.ok) {
      const list = await r.json();
      const page = list.find((t) => t.type === 'page');
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    }
  } catch {}
  await sleep(150);
}
if (!wsUrl) throw new Error('Chrome 3D failed to start');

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
  await send('Emulation.setDeviceMetricsOverride', { width: 240, height: 200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
  await sleep(800);

  const FRAMES = 24;
  for (const sc of SHOWCASES) {
    const dir = path.join(TMP_DIR, sc.id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });

    for (let f = 0; f < FRAMES; f++) {
      const frac = f / FRAMES;
      const yaw = sc.spin ? frac * Math.PI * 2 : (sc.yaw ?? 0.25) + Math.sin(frac * Math.PI * 2) * 0.22;
      const pitch = sc.spin ? 0.18 : 0.16;
      const tSec = frac * 2.0;
      await send('Runtime.evaluate', {
        expression: `window.setScene(${JSON.stringify(sc.coat)}, ${JSON.stringify(sc.behavior)}, ${yaw}, ${pitch}, ${tSec})`,
      });
      await sleep(30);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(dir, `f_${String(f).padStart(2, '0')}.png`), Buffer.from(data, 'base64'));
    }

    const outGif = path.join(GIF_DIR, `${sc.id}.gif`);
    const palette = path.join(dir, 'palette.png');
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '12',
      '-i', path.join(dir, 'f_%02d.png'),
      '-vf', 'palettegen=max_colors=128:stats_mode=diff',
      palette,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-framerate', '12',
      '-i', path.join(dir, 'f_%02d.png'),
      '-i', palette,
      '-lavfi', 'paletteuse=dither=bayer:bayer_scale=3',
      '-loop', '0',
      outGif,
    ]);
    console.log(`Rendered 3D GIF: ${sc.id}.gif`);
  }

  // Build 3D Visual Audit Contact Sheet
  const rowsHtml = SHOWCASES.map((sc) => {
    const dir = path.join(TMP_DIR, sc.id);
    const picks = ['f_00.png', 'f_06.png', 'f_12.png', 'f_18.png']
      .map((fn) => `data:image/png;base64,${fs.readFileSync(path.join(dir, fn)).toString('base64')}`);
    return `<div class="row"><div class="lbl"><strong>${sc.id}</strong><br/><span>${sc.label}</span></div>${picks.map((src) => `<img src="${src}" />`).join('')}</div>`;
  }).join('');
  const htmlPath = path.join(SHEET_DIR, 'sheet_3d.html');
  fs.writeFileSync(htmlPath, `<!doctype html><html><head><meta charset="utf-8"/><style>
    body{margin:12px;background:#fff;font-family:system-ui,sans-serif;color:#222;}
    .row{display:flex;align-items:center;gap:8px;margin-bottom:8px;border-bottom:1px solid #eee;padding-bottom:6px;}
    .lbl{width:155px;font-size:12px;line-height:1.3;}
    img{width:160px;height:133px;border:1px solid #ddd;border-radius:8px;}
  </style></head><body>${rowsHtml}</body></html>`);
  await send('Emulation.setDeviceMetricsOverride', { width: 860, height: SHOWCASES.length * 148 + 30, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `file://${htmlPath}` });
  await sleep(300);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHEET_DIR, 'audit_sheet_3d.png'), Buffer.from(data, 'base64'));
  console.log('Generated 3D visual audit sheet -> audit_sheet_3d.png');
} finally {
  ws.close();
  chromeProc.kill();
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
