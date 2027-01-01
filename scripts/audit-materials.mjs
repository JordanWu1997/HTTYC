#!/usr/bin/env node
/**
 * HTTYC 2.5D & 3D Material Consistency Auditor
 * Enforces every invariant in docs/superpowers/specs/2027-01-01-25d-3d-cat-spec.md.
 * Exit code 0 = all checks PASS, 1 = one or more checks FAILED.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  const tag = ok ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name}${detail ? ` — ${detail}` : ''}`);
};

// 1. Canonical Palette & Character Pack Sync
const pack = JSON.parse(read('character/packs/noir/character.json'));
const sdkMod = await import(path.join(ROOT, 'dist/httyc.es.js'));
const { HTTYC_COAT_PALETTE, HTTYC_PROP_PALETTE, BEHAVIOR_WARDROBE } = sdkMod;
const ALL_IDS = BEHAVIOR_WARDROBE.flatMap((g) => g.items.map((it) => it.id));

check('Palette exported from SDK', Boolean(HTTYC_COAT_PALETTE?.calico && HTTYC_COAT_PALETTE?.obsidian && HTTYC_PROP_PALETTE?.foodBowl));
check(
  'character.json has calico/obsidian/light/dark coats',
  Boolean(pack.coats?.calico && pack.coats?.obsidian && pack.coats?.light && pack.coats?.dark)
);
check(
  'character.json calico matches HTTYC_COAT_PALETTE.calico',
  pack.coats.calico.primary === HTTYC_COAT_PALETTE.calico.primary &&
    pack.coats.calico.secondary === HTTYC_COAT_PALETTE.calico.secondary &&
    pack.coats.calico.accent === HTTYC_COAT_PALETTE.calico.accent &&
    pack.coats.calico.closedLid === HTTYC_COAT_PALETTE.calico.closedLid
);
check(
  'character.json obsidian matches HTTYC_COAT_PALETTE.obsidian',
  pack.coats.obsidian.primary === HTTYC_COAT_PALETTE.obsidian.primary &&
    pack.coats.obsidian.eyeColor === HTTYC_COAT_PALETTE.obsidian.eyeColor &&
    pack.coats.obsidian.closedLid === HTTYC_COAT_PALETTE.obsidian.closedLid &&
    pack.coats.obsidian.closedLid === '#f9cf4a',
  `closedLid=${pack.coats.obsidian.closedLid}`
);

// 2. 2.5D SVG Template Audit (spriteTemplate.ts)
const tpl = read('packages/renderer-2d/spriteTemplate.ts');
const iFront = tpl.indexOf('PERSPECTIVE 1:');
const iSide = tpl.indexOf('PERSPECTIVE 2:');
const i3q = tpl.indexOf('PERSPECTIVE 4:');
const iBack = tpl.indexOf('PERSPECTIVE 3:');
const viewsPresent = iFront > 0 && iSide > iFront && i3q > iSide && iBack > i3q;
check('2.5D SVG defines all 4 perspectives', viewsPresent);

if (viewsPresent) {
  const front = tpl.slice(iFront, iSide);
  const side = tpl.slice(iSide, i3q);
  const q3 = tpl.slice(i3q, iBack);
  const back = tpl.slice(iBack);

  check('2.5D Front has no side-view crown highlight leak', !front.includes('Crown Highlight (Side View)'));
  check('2.5D 3/4 has no side-view crown highlight leak', !q3.includes('Crown Highlight (Side View)'));
  check('2.5D Back has no side-view crown highlight leak', !back.includes('Crown Highlight (Side View)'));
  check('2.5D .cat-yarn-inline only in Side & 3/4 views',
    !front.includes('cat-yarn-inline') &&
    !back.includes('cat-yarn-inline') &&
    side.includes('cat-yarn-inline') &&
    q3.includes('cat-yarn-inline')
  );
  check(
    '2.5D volumetric fur gradients used in all 4 perspectives',
    front.includes('url(#httyc') &&
      side.includes('url(#httyc') &&
      q3.includes('url(#httyc') &&
      back.includes('url(#httyc')
  );
  check(
    '2.5D httycAmberEyeGrad used in Front, Side, and 3/4 eyes',
    front.includes('url(#httycAmberEyeGrad)') &&
      side.includes('url(#httycAmberEyeGrad)') &&
      q3.includes('url(#httycAmberEyeGrad)')
  );
  check(
    '2.5D inline care bowls match canonical prop palette',
    front.includes(HTTYC_PROP_PALETTE.foodBowl) &&
      front.includes(HTTYC_PROP_PALETTE.waterLiquid) &&
      front.includes(HTTYC_PROP_PALETTE.litterTray)
  );
}

// 3. 2.5D CSS Audit (packages/renderer-2d/httyc.css & dist/httyc.css)
const css = read('packages/renderer-2d/httyc.css');
const definedKf = new Set([...css.matchAll(/@keyframes\s+([a-zA-Z0-9_-]+)/g)].map((m) => m[1]));
const usedKf = new Set(
  [...css.matchAll(/animation(?:-name)?:\s*([a-zA-Z0-9_-]+)/g)].map((m) => m[1]).filter((k) => k !== 'none')
);
const missingKf = [...usedKf].filter((k) => !definedKf.has(k));
check('2.5D CSS has zero undefined @keyframes', missingKf.length === 0, missingKf.join(', '));
check('2.5D CSS includes prefers-reduced-motion guard', css.includes('prefers-reduced-motion: reduce'));
check('2.5D CSS decouples coat via [data-httyc-coat="obsidian"]', css.includes('[data-httyc-coat="obsidian"]'));
check('2.5D CSS paw print supports [data-httyc-theme="dark"]', css.includes('[data-httyc-theme="dark"] .fa-paw-print'));

// 4. Runtime Class Toggle Hygiene (apps/embed/runtime.ts)
const runtime = read('apps/embed/runtime.ts');
const applyBlock = runtime.slice(runtime.indexOf('function applyCatClasses('), runtime.indexOf('function renderCatPosition('));
const toggles = [...applyBlock.matchAll(/classList\.toggle\('([^']+)'/g)].map((m) => m[1]);
const dupToggles = [...new Set(toggles.filter((c, i) => toggles.indexOf(c) !== i))];
const missingCssClasses = [...new Set(toggles.filter((c) => !css.includes('.' + c)))];
check('runtime applyCatClasses has zero duplicate toggles', dupToggles.length === 0, dupToggles.join(', '));
check('runtime applyCatClasses has zero CSS-less classes', missingCssClasses.length === 0, missingCssClasses.join(', '));

const startBlock = runtime.slice(runtime.indexOf('function startBehavior('), runtime.indexOf('function chooseNextState('));
const missingInStart = ALL_IDS.filter((id) => !startBlock.includes(`'${id}'`));
check(`runtime startBehavior covers all ${ALL_IDS.length} behaviors`, missingInStart.length === 0, missingInStart.join(', '));

// 5. 3D Renderer Parity & Lifecycle Audit (packages/renderer-3d/Noir3DRenderer.ts)
const src3d = read('packages/renderer-3d/Noir3DRenderer.ts');
const missing3d = ALL_IDS.filter((id) => !src3d.includes(`'${id}'`));
check(`3D Noir3DRenderer covers all ${ALL_IDS.length} behaviors`, missing3d.length === 0, missing3d.join(', '));
check('3D Noir3DRenderer imports shared palette', src3d.includes('HTTYC_COAT_PALETTE') && src3d.includes('HTTYC_PROP_PALETTE'));
check('3D Noir3DRenderer updates closedLidMat on setCoat', src3d.includes('this.closedLidMat.color.set(pal.closedLid)'));
check('3D Noir3DRenderer resets headPivot.scale in stepPose', src3d.includes('this.headPivot.scale.set(1, 1, 1)'));
check('3D ekekek uses non-fanged chatterMouthMesh', /b === 'ekekek'[\s\S]{0,220}chatterMouthMesh/.test(src3d));
check('3D lucky includes Golden Koban coin', src3d.includes('kobanCoin'));
check('3D thinking includes thinkBubbleProp', src3d.includes('thinkBubbleProp'));
check('3D nap poses include zzzProp', src3d.includes('zzzProp'));
check('3D renderer pauses on document.hidden', src3d.includes('visibilitychange') && src3d.includes('document.hidden'));
check('3D renderer disposes GPU scene resources on destroy', src3d.includes('this.scene.traverse'));

const pgSrc = read('packages/ui/PlaygroundArena.ts');
check('PlaygroundArena observes 3D container resize', pgSrc.includes('ResizeObserver') && pgSrc.includes('renderer3d.resize'));

// 6. Dist Bundles, Stickers, Audio & README Links Sync
for (const rel of ['dist/httyc.es.js', 'dist/httyc-3d.es.js', 'dist/httyc.css', 'dist/index.d.ts', 'dist/sounds/meow.mp3']) {
  check(`Artifact exists: ${rel}`, exists(rel));
}
const doc25dGifs = fs.readdirSync(path.join(ROOT, 'docs/gifs')).filter((f) => f.endsWith('.gif') && !f.startsWith('3d_')).sort();
const distStickers = fs.readdirSync(path.join(ROOT, 'dist/stickers')).filter((f) => f.endsWith('.gif')).sort();
const doc3dGifs = fs.readdirSync(path.join(ROOT, 'docs/gifs')).filter((f) => f.startsWith('3d_') && f.endsWith('.gif')).sort();
check(
  `2.5D GIFs synced (${ALL_IDS.length} wardrobe / docs / dist)`,
  doc25dGifs.length === ALL_IDS.length &&
    distStickers.length === ALL_IDS.length &&
    ALL_IDS.every((id) => doc25dGifs.includes(`${id}.gif`) && distStickers.includes(`${id}.gif`)),
  `docs=${doc25dGifs.length}, dist=${distStickers.length}`
);
check('3D showcase GIFs present (6)', doc3dGifs.length >= 6, `found=${doc3dGifs.length}`);

// Check every relative markdown image & link in README.md resolves
const readme = read('README.md');
const relLinks = [
  ...[...readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]),
  ...[...readme.matchAll(/src="([^"]+)"/g)].map((m) => m[1]),
  ...[...readme.matchAll(/\]\((\.\/[^)#]+)(?:#[^)]*)?\)/g)].map((m) => m[1]),
].filter((u) => u.startsWith('./'));
const brokenLinks = [...new Set(relLinks)].filter((u) => !exists(u.slice(2)));
check('README relative links & images all resolve', brokenLinks.length === 0, brokenLinks.join(', '));

// Summary
const failed = results.filter((r) => !r.ok);
console.log(`\nMaterial Audit: ${results.length - failed.length}/${results.length} passed.`);
if (failed.length > 0) process.exit(1);
