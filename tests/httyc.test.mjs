import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { apiVersion, PhysicsEngine, PHYSICS, NavigationSystem, HttycLlmClient, parseOpenAiSseLine } = await import(
  path.join(ROOT, 'dist/httyc.es.js')
);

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
