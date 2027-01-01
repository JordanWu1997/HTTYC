import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {
  apiVersion,
  PhysicsEngine,
  PHYSICS,
  NavigationSystem,
  HttycLlmClient,
  parseOpenAiSseLine,
  ObjectRegistry,
  createDefaultObjectRegistry,
  FoodBowlObject,
  WaterDishObject,
  LitterBoxObject,
  CatBedObject,
  PaperBoxObject,
  YarnBallObject,
} = await import(path.join(ROOT, 'dist/httyc.es.js'));

test('HTTYC SDK exports apiVersion 1', () => {
  assert.equal(apiVersion, 1);
});

test('Noir character.json pack matches schema requirements', () => {
  const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'character/packs/noir/character.json'), 'utf8'));
  assert.equal(pack.id, 'noir');
  assert.equal(pack.name, 'Noir');
  assert.ok(pack.coats?.light?.primary && pack.coats?.dark?.primary);
  assert.equal(pack.physics.gravityPxS2, PHYSICS.GRAVITY);
  assert.ok(Array.isArray(pack.sizePresets) && pack.sizePresets.length >= 3);
});

test('PhysicsEngine applies strictly downward gravity and clamps terminal velocity', () => {
  const engine = new PhysicsEngine();
  const body = engine.createBody(100, 50, 86, 72);
  body.onGround = false;
  for (let i = 0; i < 180; i++) {
    engine.advance(1 / 60, body, { minX: 0, maxX: 900, minY: 0, maxY: 5000, floorY: 5000 }, [], {});
  }
  assert.ok(body.y > 50, 'Gravity must pull body downward (+Y)');
  assert.ok(body.vy <= PHYSICS.TERMINAL_VY + 0.001, 'vy must clamp at terminal velocity');
});

test('NavigationSystem rejects unreachable high platforms', () => {
  const engine = new PhysicsEngine();
  const nav = new NavigationSystem(engine);
  const body = engine.createBody(100, 600, 86, 72);
  const impossible = {
    id: 'moon',
    kind: 'platform',
    semantic: 'card',
    left: 200,
    right: 340,
    top: 80,
    bottom: 120,
    width: 140,
    height: 40,
    standY: 8,
    priority: 1,
    hideable: false,
    opaque: true,
    el: null,
  };
  const plan = nav.planPlatformHop(body, [impossible]);
  assert.equal(plan, null);
});

test('ObjectRegistry manages self-contained Care Station and Toy objects independently of host DOM', () => {
  const { registry, box, yarn, foodBowl, waterDish, litterBox, catBed } = createDefaultObjectRegistry();
  const ids = registry.list().map((o) => o.id);
  for (const req of ['food_bowl', 'water_dish', 'litter_box', 'cat_bed', 'paper_box', 'yarn_ball', 'feather_wand', 'catnip', 'laser_pointer']) {
    assert.ok(ids.includes(req), `Missing object ${req}`);
  }
  assert.equal(foodBowl.kind, 'care');
  assert.equal(waterDish.kind, 'care');
  assert.equal(litterBox.kind, 'care');
  assert.equal(catBed.kind, 'care');

  // Care objects obey downward gravity cleanly with zero DOM mounted
  foodBowl.active = true;
  foodBowl.y = 120;
  foodBowl.vy = 0;
  foodBowl.onGround = false;
  catBed.active = true;
  catBed.y = 140;
  catBed.vy = 0;
  catBed.onGround = false;
  for (let i = 0; i < 60; i++) registry.stepAll(1 / 60, []);
  assert.ok(foodBowl.y > 120 && foodBowl.onGround, 'FoodBowlObject lands under gravity');
  assert.ok(catBed.y > 140 && catBed.onGround, 'CatBedObject lands under gravity');
  assert.ok(foodBowl.getPosition() !== null && catBed.getPosition() !== null);

  // Fill level + class exports check
  foodBowl.setFillLevel(45);
  assert.equal(foodBowl.fillLevel, 45);
  assert.equal(waterDish.liquidKind, 'water');
  assert.ok(new FoodBowlObject().id === 'food_bowl' && new WaterDishObject().id === 'water_dish');
  assert.ok(new LitterBoxObject().id === 'litter_box' && new CatBedObject().id === 'cat_bed');

  // Toggle & step PaperBoxObject and CatnipObject under gravity cleanly with zero DOM mounted
  box.active = true;
  box.y = 100;
  box.vy = 0;
  box.onGround = false;
  const catnip = registry.get('catnip');
  catnip.drop(240, 110);
  for (let i = 0; i < 60; i++) registry.stepAll(1 / 60, []);
  assert.ok(box.y > 100, 'PaperBoxObject falls downward under gravity');
  assert.equal(box.onGround, true, 'PaperBoxObject lands on floor');
  assert.ok(catnip.y > 110 && catnip.onGround, 'CatnipObject falls downward under gravity and lands');

  // Toggle & bat YarnBallObject
  yarn.active = true;
  yarn.x = 200;
  yarn.y = 200;
  yarn.bat(1, 1);
  assert.ok(yarn.vx > 0 && yarn.vy < 0, 'YarnBallObject arcs on bat impulse');

  // Custom pluggable object registration works cleanly
  const customReg = new ObjectRegistry();
  let stepped = 0;
  customReg.register({
    id: 'scratching_post',
    domId: 'httyc-post',
    label: 'Scratching Post',
    icon: '🪵',
    kind: 'prop',
    mount() {},
    unmount() {},
    isActive: () => true,
    toggle: () => true,
    step() { stepped++; },
    getPosition: () => ({ x: 50, y: 50 }),
  });
  customReg.stepAll(1 / 60, []);
  assert.equal(stepped, 1);
  assert.ok(new PaperBoxObject().id === 'paper_box' && new YarnBallObject().id === 'yarn_ball');
});

test('parseOpenAiSseLine handles deltas, comments, and [DONE]', () => {
  assert.equal(parseOpenAiSseLine(''), null);
  assert.equal(parseOpenAiSseLine(': keepalive'), null);
  assert.deepEqual(parseOpenAiSseLine('data: {"choices":[{"delta":{"content":"meow"}}]}'), { delta: 'meow' });
  assert.deepEqual(parseOpenAiSseLine('data: [DONE]'), { done: true });
});

test('HttycLlmClient sends Bearer token and parses streaming SSE', async () => {
  let capturedUrl = '';
  let capturedAuth = '';
  const fakeFetch = async (url, init) => {
    capturedUrl = String(url);
    capturedAuth = init?.headers?.Authorization || '';
    const stream = new ReadableStream({
      start(ctrl) {
        const enc = new TextEncoder();
        ctrl.enqueue(enc.encode('data: {"choices":[{"delta":{"content":"Purr"}}]}\n\n'));
        ctrl.enqueue(enc.encode('data: {"choices":[{"delta":{"content":"!"}}]}\n\n'));
        ctrl.enqueue(enc.encode('data: [DONE]\n\n'));
        ctrl.close();
      },
    });
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };
  const client = new HttycLlmClient({
    baseUrl: 'https://example.test/v1/',
    apiKey: 'sk-test-123',
    model: 'httyc-core',
    fetchImpl: fakeFetch,
  });
  const tokens = [];
  const full = await client.streamChat([{ role: 'user', content: 'hi' }], (t) => tokens.push(t));
  assert.equal(capturedUrl, 'https://example.test/v1/chat/completions');
  assert.equal(capturedAuth, 'Bearer sk-test-123');
  assert.equal(full, 'Purr!');
  assert.deepEqual(tokens, ['Purr', '!']);
});

test('Real meow.mp3 asset is bundled and SoundAndTactile supports per-behavior registration', async () => {
  const { SoundAndTactile } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/sounds/meow.mp3')), 'assets/sounds/meow.mp3 exists');
  assert.ok(fs.existsSync(path.join(ROOT, 'dist/sounds/meow.mp3')), 'dist/sounds/meow.mp3 built');
  const st = new SoundAndTactile({ soundBaseUrl: '/sounds/httyc/' });
  assert.equal(st.isEnabled(), false, 'Sounds must be muted by default');
  assert.ok(st.listRegisteredSounds().includes('meow'));
  st.registerSound('hiss', '/sounds/httyc/hiss.mp3');
  assert.ok(st.listRegisteredSounds().includes('hiss'));
});

test('ActionRegistry seeds all 58 built-in CatAction instances across 4 categories', async () => {
  const { ActionRegistry, CatAction } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const reg = new ActionRegistry({ storageKey: '' });
  const all = reg.list();
  assert.equal(all.length, 58);
  assert.equal(reg.categories().length, 4);
  for (const act of all) {
    assert.ok(act instanceof CatAction);
    assert.ok(act.title.length > 0 && act.basePose.length > 0);
    assert.ok(Array.isArray(act.emotes) && act.emotes.length >= 1);
    assert.ok(act.durationSec > 0);
    assert.equal(typeof act.sound.volume, 'number');
  }
});

test('ActionRegistry supports per-action tuning, keyword sanitization, talkback match, and reset', async () => {
  const { ActionRegistry } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const reg = new ActionRegistry({ storageKey: '' });
  const updated = reg.update('blep', {
    emotes: ['😛 custom blep!'],
    durationSec: 5.5,
    sound: { playbackRate: 1.35, volume: 0.6 },
    keywords: ['superblep', '   ', ''],
  });
  assert.ok(updated);
  assert.equal(updated.isCustomized(), true);
  assert.deepEqual(updated.keywords, ['superblep']);
  assert.equal(updated.durationSec, 5.5);
  assert.equal(updated.sound.playbackRate, 1.35);
  assert.equal(reg.matchTalkback('please superblep now')?.id, 'blep');
  assert.equal(reg.matchTalkback('unrelated sentence'), null);

  reg.reset('blep');
  const restored = reg.get('blep');
  assert.equal(restored.isCustomized(), false);
  assert.notEqual(restored.durationSec, 5.5);
});

test('ActionRegistry clones poses into custom stickers and prevents deleting built-ins', async () => {
  const { ActionRegistry } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const reg = new ActionRegistry({ storageKey: '' });
  const custom = reg.clone('headbonk', {
    title: '💥 Mega Bonk',
    emotes: ['BONK!'],
    keywords: ['megabonk'],
  });
  assert.ok(custom && custom.custom === true);
  assert.equal(custom.basePose, 'headbonk');
  assert.equal(reg.get(custom.id)?.title, '💥 Mega Bonk');
  assert.equal(reg.matchTalkback('give me a megabonk')?.id, custom.id);
  assert.equal(reg.removeCustom('blep'), false);
  assert.equal(reg.removeCustom(custom.id), true);
  assert.equal(reg.get(custom.id), undefined);
});

test('ActionRegistry exportPack / importPack round-trips safely and rejects bad JSON', async () => {
  const { ActionRegistry } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const regA = new ActionRegistry({ storageKey: '' });
  regA.update('slow_blink', { talkbackReply: '💕 Super slow blink!', autoWeight: 2.5 });
  const cloned = regA.clone('zoomie', { title: '🚀 Turbo Zoomie', keywords: ['turbozoom'] });
  const packJson = JSON.stringify(regA.exportPack('My Cat Pack'));

  const regB = new ActionRegistry({ storageKey: '' });
  const bad = regB.importPack('{not valid json');
  assert.equal(bad.ok, false);
  assert.equal(regB.list().length, 58);

  const ok = regB.importPack(packJson);
  assert.equal(ok.ok, true);
  assert.ok(ok.imported >= 2);
  assert.equal(regB.get('slow_blink')?.talkbackReply, '💕 Super slow blink!');
  assert.equal(regB.get(cloned.id)?.title, '🚀 Turbo Zoomie');
});

test('ActionRegistry guards disabled auto-roam pool and empty emotes fallback', async () => {
  const { ActionRegistry } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const reg = new ActionRegistry({ storageKey: '' });
  reg.update('blep', { enabled: false, emotes: [] });
  reg.update('yawn', { autoWeight: 0 });
  assert.equal(reg.pickWeightedAutoAction(['blep', 'yawn']), null);
  assert.equal(reg.get('blep')?.pickEmote(), reg.get('blep')?.title);
});

test('SoundAndTactile.playSpec respects muted-by-default constraint', async () => {
  const { SoundAndTactile } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const st = new SoundAndTactile({ soundBaseUrl: '/sounds/httyc/' });
  assert.equal(typeof st.playSpec, 'function');
  assert.equal(st.playSpec({ url: '/sounds/httyc/meow.mp3', volume: 0.5, playbackRate: 1.2, maxDurationMs: 800 }, true), false);
});

test('validateAudioUpload rejects non-audio files and oversized clips cleanly', async () => {
  const { validateAudioUpload } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  assert.equal(validateAudioUpload({ name: 'pic.png', type: 'image/png', size: 1024 }).ok, false);
  assert.equal(validateAudioUpload({ name: 'huge.mp3', type: 'audio/mpeg', size: 600 * 1024 }).ok, false);
  assert.equal(validateAudioUpload({ name: 'purr.mp3', type: 'audio/mpeg', size: 95 * 1024 }).ok, true);
});

test('CatAction constructor enforces 512 KB data-URL cap and importPack validates schema/overrides/IDs', async () => {
  const { ActionRegistry, CatAction, MAX_CUSTOM_AUDIO_DATA_URL_BYTES } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const hugeDataUrl = 'data:audio/mpeg;base64,' + 'A'.repeat(MAX_CUSTOM_AUDIO_DATA_URL_BYTES + 100);
  const act = new CatAction({
    id: 'custom_huge',
    basePose: 'blep',
    title: 'Huge',
    category: 'Custom',
    caption: '',
    emotes: ['hi'],
    talkbackReply: 'hi',
    keywords: ['huge'],
    durationSec: 3,
    autoWeight: 1,
    enabled: true,
    sound: { url: hugeDataUrl, volume: 0.5, playbackRate: 1, maxDurationMs: 1000, enabled: true },
    custom: true,
  });
  assert.equal(act.sound.url, undefined, 'Constructor must drop data URLs exceeding 512 KB');

  const reg = new ActionRegistry({ storageKey: '' });
  assert.equal(reg.importPack({ overrides: {} }).ok, false, 'Missing schema must be rejected');
  assert.equal(reg.importPack({ schema: 'httyc-sticker-pack-v1', overrides: [] }).ok, false, 'Array overrides must be rejected');
  assert.equal(reg.importPack({ schema: 'httyc-sticker-pack-v1', overrides: 'bad' }).ok, false, 'String overrides must be rejected');
  const resWhitespace = reg.importPack({
    schema: 'httyc-sticker-pack-v1',
    overrides: {},
    customActions: [{ id: '   ', basePose: 'blep', title: 'Bad' }],
  });
  assert.equal(reg.get(''), undefined, 'Whitespace-only ID must not be inserted');
  assert.equal(resWhitespace.imported, 0);

  // Non-custom_-prefixed imported IDs are tracked via isBuiltIn()
  const okImport = reg.importPack({
    schema: 'httyc-sticker-pack-v1',
    overrides: {},
    customActions: [{ id: 'mega_bonk', basePose: 'headbonk', title: 'Mega Bonk' }],
  });
  assert.equal(okImport.ok, true);
  assert.equal(reg.isBuiltIn('blep'), true);
  assert.equal(reg.isBuiltIn('mega_bonk'), false);
  assert.equal(reg.removeCustom('mega_bonk'), true);
});

test('ActionRegistry exposes storageError when localStorage quota is exceeded', async () => {
  const { ActionRegistry } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const prevStorage = globalThis.localStorage;
  try {
    globalThis.localStorage = {
      getItem: () => null,
      setItem: () => { throw new Error('QuotaExceededError'); },
      removeItem: () => {},
    };
    const reg = new ActionRegistry({ storageKey: 'quota_test_key' });
    reg.update('blep', { title: 'Test Quota' });
    assert.ok(reg.getStorageError(), 'Expected non-null storageError on QuotaExceededError');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('runtime startBehavior routes 14 action sounds through ActionRegistry and talkToCat avoids duplicate built-in talkRules', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/embed/runtime.ts'), 'utf8');
  const startBlock = src.slice(src.indexOf('function startBehavior('), src.indexOf('function chooseNextState('));
  for (const act of ['slow_blink', 'headbonk', 'side_flop', 'tail_chase', 'show_beans', 'bunny_kick']) {
    const idx = startBlock.indexOf(`next === '${act}'`);
    assert.ok(idx > 0, `Expected branch for ${act}`);
    const branchSlice = startBlock.slice(idx, idx + 320);
    assert.ok(!branchSlice.includes('soundTactile.playChirp') && !branchSlice.includes('soundTactile.playPurr'), `${act} must not bypass ActionRegistry sound config`);
  }
  const talkBlock = src.slice(src.indexOf('function talkToCat('), src.indexOf('// Initial friendly greeting'));
  assert.ok(!talkBlock.includes('const talkRules'), 'talkToCat must not keep duplicate built-in talkRules array');
  assert.ok(!talkBlock.includes('(blep|tongue)'), 'talkToCat must not hardcode blep regex outside ActionRegistry');
});

test('Shared coat & prop palettes match character.json (calico/obsidian/light/dark)', async () => {
  const { HTTYC_COAT_PALETTE, HTTYC_PROP_PALETTE, resolveCoatPalette } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'character/packs/noir/character.json'), 'utf8'));
  assert.equal(pack.coats.calico.primary, HTTYC_COAT_PALETTE.calico.primary);
  assert.equal(pack.coats.calico.closedLid, HTTYC_COAT_PALETTE.calico.closedLid);
  assert.equal(pack.coats.obsidian.primary, HTTYC_COAT_PALETTE.obsidian.primary);
  assert.equal(pack.coats.obsidian.closedLid, '#f9cf4a', 'Obsidian closed lids must stay amber for visibility');
  assert.deepEqual(pack.coats.light, pack.coats.calico);
  assert.deepEqual(pack.coats.dark, pack.coats.obsidian);
  assert.equal(resolveCoatPalette('dark').closedLid, '#f9cf4a');
  assert.equal(resolveCoatPalette('light').primary, '#fffaf0');
  assert.equal(HTTYC_PROP_PALETTE.foodBowl, '#a34e37');
  assert.equal(HTTYC_PROP_PALETTE.waterLiquid, '#5aa9e6');
  assert.equal(HTTYC_PROP_PALETTE.litterTray, '#6f9c88');
});

test('2.5D CSS defines all referenced keyframes and reduced-motion guard', () => {
  const css = fs.readFileSync(path.join(ROOT, 'dist/httyc.css'), 'utf8');
  const definedKf = new Set([...css.matchAll(/@keyframes\s+([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
  const usedKf = new Set([...css.matchAll(/animation(?:-name)?:\s*([a-zA-Z0-9_-]+)/g)].map((m) => m[1]).filter((k) => k !== 'none'));
  const missing = [...usedKf].filter((k) => !definedKf.has(k));
  assert.deepEqual(missing, [], `Undefined @keyframes in dist/httyc.css: ${missing.join(', ')}`);
  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Missing prefers-reduced-motion guard');
  assert.ok(css.includes('[data-httyc-theme="dark"] .fa-paw-print'), 'Paw print should support data-httyc-theme="dark"');
});

test('2.5D spriteTemplate has clean 4 perspectives with volumetric gradients and no stray leaks', () => {
  const tpl = fs.readFileSync(path.join(ROOT, 'packages/renderer-2d/spriteTemplate.ts'), 'utf8');
  const iFront = tpl.indexOf('PERSPECTIVE 1:');
  const iSide = tpl.indexOf('PERSPECTIVE 2:');
  const i3q = tpl.indexOf('PERSPECTIVE 4:');
  const iBack = tpl.indexOf('PERSPECTIVE 3:');
  assert.ok(iFront > 0 && iSide > iFront && i3q > iSide && iBack > i3q);
  const front = tpl.slice(iFront, iSide);
  const side = tpl.slice(iSide, i3q);
  const q3 = tpl.slice(i3q, iBack);
  const back = tpl.slice(iBack);
  assert.ok(!front.includes('Crown Highlight (Side View)'));
  assert.ok(!q3.includes('Crown Highlight (Side View)'));
  assert.ok(!back.includes('Crown Highlight (Side View)'));
  assert.ok(!front.includes('cat-yarn-inline') && !back.includes('cat-yarn-inline'));
  assert.ok(side.includes('cat-yarn-inline') && q3.includes('cat-yarn-inline'));
  assert.ok(back.includes('url(#httycObsidianGrad)') && back.includes('url(#httycCreamGrad)'));
  assert.ok(side.includes('url(#httycAmberEyeGrad)') && q3.includes('url(#httycAmberEyeGrad)'));
});

test('runtime applyCatClasses has zero duplicate or CSS-less toggles', () => {
  const css = fs.readFileSync(path.join(ROOT, 'packages/renderer-2d/httyc.css'), 'utf8');
  const runtime = fs.readFileSync(path.join(ROOT, 'apps/embed/runtime.ts'), 'utf8');
  const applyBlock = runtime.slice(runtime.indexOf('function applyCatClasses('), runtime.indexOf('function renderCatPosition('));
  const toggles = [...applyBlock.matchAll(/classList\.toggle\('([^']+)'/g)].map((m) => m[1]);
  const dups = [...new Set(toggles.filter((c, i) => toggles.indexOf(c) !== i))];
  const dead = [...new Set(toggles.filter((c) => !css.includes('.' + c)))];
  assert.deepEqual(dups, [], `Duplicate toggles: ${dups.join(', ')}`);
  assert.deepEqual(dead, [], `CSS-less toggles: ${dead.join(', ')}`);
});

test('Noir3DRenderer covers all 58 behaviors and preserves state-reset, coat, prop & disposal invariants', async () => {
  const { BEHAVIOR_WARDROBE } = await import(path.join(ROOT, 'dist/httyc.es.js'));
  const allIds = BEHAVIOR_WARDROBE.flatMap((g) => g.items.map((it) => it.id));
  const src3d = fs.readFileSync(path.join(ROOT, 'packages/renderer-3d/Noir3DRenderer.ts'), 'utf8');
  const missing = allIds.filter((id) => !src3d.includes(`'${id}'`));
  assert.deepEqual(missing, [], `Missing 3D behaviors: ${missing.join(', ')}`);
  assert.ok(src3d.includes('this.closedLidMat.color.set(pal.closedLid)'), 'closedLidMat must update on coat switch');
  assert.ok(src3d.includes('this.headPivot.scale.set(1, 1, 1)'), 'stepPose must reset headPivot.scale');
  assert.ok(/b === 'ekekek'[\s\S]{0,220}chatterMouthMesh/.test(src3d), 'ekekek must use non-fanged chatterMouthMesh');
  assert.ok(src3d.includes('kobanCoin'), 'lucky must render Golden Koban coin');
  assert.ok(src3d.includes('thinkBubbleProp'), 'thinking must render thought bubble');
  assert.ok(src3d.includes('zzzProp'), 'nap poses must render Zzz');
  assert.ok(src3d.includes('visibilitychange'), '3D renderer must pause on hidden tab');
  assert.ok(src3d.includes('this.scene.traverse'), '3D destroy must dispose scene GPU resources');
});
