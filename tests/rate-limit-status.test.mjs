import test from 'node:test';
import assert from 'node:assert/strict';
import { makeContext, installExtension, start, emit } from './helpers/footer-fixture.mjs';

const KEY = 'minfooter-rate-limit';
const NOW = 1791200000000;

async function setup(t) {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: NOW });
  const runtime = await installExtension();
  const { ctx, ui } = makeContext();
  t.after(() => emit(runtime, 'session_shutdown', ctx));
  await start(runtime, ctx);
  const respond = (status, headers = {}) => emit(runtime, 'after_provider_response', ctx, { status, headers });
  return { runtime, ctx, ui, respond, status: () => ui.statuses.get(KEY) };
}

test('429 with retry-after seconds counts down and clears at zero', async (t) => {
  const { respond, status } = await setup(t);
  await respond(429, { 'retry-after': '3' });
  assert.equal(status(), 'rate limited · retry in 3s');
  t.mock.timers.tick(1000);
  assert.equal(status(), 'rate limited · retry in 2s');
  t.mock.timers.tick(2000);
  assert.equal(status(), undefined);
});

for (const [label, startOffset, retryAfter, elapsed] of [
  ['seconds', 0, '3', 4000],
  ['HTTP date', 500, new Date(NOW + 3000).toUTCString(), 2700],
]) {
  test(`first countdown tick clears a Retry-After ${label} deadline missed during a stall`, async (t) => {
    const { respond, status } = await setup(t);
    let now = NOW + startOffset;
    t.mock.method(Date, 'now', () => now);
    await respond(429, { 'retry-after': retryAfter });
    assert.equal(status(), 'rate limited · retry in 3s');
    now += elapsed;
    t.mock.timers.tick(1000); // Run one callback, with wall time already past the deadline.
    assert.equal(status(), undefined);
  });
}

test('retry-after header name is matched in any letter case', async (t) => {
  const { respond, status } = await setup(t);
  await respond(429, { 'Retry-After': '7' });
  assert.equal(status(), 'rate limited · retry in 7s');
});

test('retry-after HTTP date gives seconds until that date', async (t) => {
  const { respond, status } = await setup(t);
  await respond(429, { 'retry-after': new Date(NOW + 30000).toUTCString() });
  assert.equal(status(), 'rate limited · retry in 30s');
});

for (const value of [undefined, 'abc', '0', new Date(NOW - 60000).toUTCString()]) {
  test(`retry-after ${JSON.stringify(value)} shows plain status without a timer`, async (t) => {
    const { respond, status } = await setup(t);
    await respond(429, value === undefined ? {} : { 'retry-after': value });
    assert.equal(status(), 'rate limited');
    t.mock.timers.tick(5000);
    assert.equal(status(), 'rate limited');
  });
}

test('very long retry-after is shown capped at one hour', async (t) => {
  const { respond, status } = await setup(t);
  await respond(429, { 'retry-after': '86400' });
  assert.equal(status(), 'rate limited · retry in 3600s');
});

test('a second 429 restarts the countdown', async (t) => {
  const { respond, status } = await setup(t);
  await respond(429, { 'retry-after': '5' });
  t.mock.timers.tick(2000);
  await respond(429, { 'retry-after': '9' });
  assert.equal(status(), 'rate limited · retry in 9s');
  t.mock.timers.tick(1000);
  assert.equal(status(), 'rate limited · retry in 8s');
});

test('a successful response clears the status', async (t) => {
  const { respond, status } = await setup(t);
  await respond(429, { 'retry-after': '20' });
  await respond(200);
  assert.equal(status(), undefined);
});

test('agent_settled clears the status', async (t) => {
  const { runtime, ctx, respond, status } = await setup(t);
  await respond(429, { 'retry-after': '20' });
  await emit(runtime, 'agent_settled', ctx);
  assert.equal(status(), undefined);
});

test('session shutdown clears the status and stops the timer', async (t) => {
  const { runtime, ctx, ui, respond, status } = await setup(t);
  await respond(429, { 'retry-after': '20' });
  await emit(runtime, 'session_shutdown', ctx);
  assert.equal(status(), undefined);
  t.mock.timers.tick(5000);
  assert.equal(ui.statuses.has(KEY), false);
});

test('any later non-429 response clears the status', async (t) => {
  const { respond, status } = await setup(t);
  await respond(429, { 'retry-after': '20' });
  await respond(500);
  assert.equal(status(), undefined);
});
