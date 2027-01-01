#!/usr/bin/env node
/**
 * HTTYC Standard Test-Update Pipeline
 * Stages:
 *   1. (Optional) Re-render 2.5D / 3D GIFs (--with-gifs | --gifs=id1,id2 | --gifs-3d)
 *   2. Build SDK bundles, CSS, types, sounds & sticker assets (scripts/build.mjs)
 *   3. 2.5D & 3D Material Consistency Audit (scripts/audit-materials.mjs)
 *   4. Automated Unit & Parity Test Suite (node --test tests/httyc.test.mjs)
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const withAllGifs = args.includes('--with-gifs');
const with3dGifs = withAllGifs || args.includes('--gifs-3d');
const gifsArg = args.find((a) => a.startsWith('--gifs='));
const targetGifIds = gifsArg ? gifsArg.slice('--gifs='.length).split(',').map((s) => s.trim()).filter(Boolean) : [];

const stages = [];
if (withAllGifs || targetGifIds.length > 0) {
  stages.push({
    name: targetGifIds.length ? `Render 2.5D GIFs (${targetGifIds.join(', ')})` : 'Render 2.5D GIFs (58)',
    cmd: process.execPath,
    cmdArgs: [path.join(ROOT, 'scripts/render-behavior-gifs.mjs'), ...targetGifIds],
  });
}
if (with3dGifs) {
  stages.push({
    name: 'Render 3D Showcase GIFs (6)',
    cmd: process.execPath,
    cmdArgs: [path.join(ROOT, 'scripts/render-3d-showcase.mjs')],
  });
}
stages.push(
  {
    name: 'Build (dist/ + sounds + stickers)',
    cmd: process.execPath,
    cmdArgs: [path.join(ROOT, 'scripts/build.mjs')],
  },
  {
    name: '2.5D/3D Material Audit',
    cmd: process.execPath,
    cmdArgs: [path.join(ROOT, 'scripts/audit-materials.mjs')],
  },
  {
    name: 'Unit & Parity Tests',
    cmd: process.execPath,
    cmdArgs: ['--test', path.join(ROOT, 'tests/httyc.test.mjs')],
  }
);

const summary = [];
console.log('=== HTTYC Standard Test-Update Pipeline ===\n');

for (const st of stages) {
  const t0 = Date.now();
  console.log(`\n--- Stage: ${st.name} ---`);
  const res = spawnSync(st.cmd, st.cmdArgs, { cwd: ROOT, stdio: 'inherit' });
  const ms = Date.now() - t0;
  const ok = res.status === 0;
  summary.push({ name: st.name, ok, ms });
  if (!ok) {
    console.log('\n=== Pipeline Summary (STOPPED ON FAILURE) ===');
    for (const s of summary) {
      console.log(`  ${s.ok ? 'PASS' : 'FAIL'}  ${s.name} (${(s.ms / 1000).toFixed(2)}s)`);
    }
    process.exit(res.status || 1);
  }
}

console.log('\n=== Pipeline Summary ===');
for (const s of summary) {
  console.log(`  PASS  ${s.name} (${(s.ms / 1000).toFixed(2)}s)`);
}
console.log('\nAll pipeline stages passed.');
