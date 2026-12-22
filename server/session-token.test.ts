import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, readSessionToken } from './session-token';

const secret = 'a'.repeat(40);
const now = 1_000_000;

test('un token vigente se lee de vuelta', () => {
  const token = createSessionToken('p1', { secret, ttlMs: 1000, now });
  assert.deepEqual(readSessionToken(token, { secret, now: now + 500 }), { professionalId: 'p1' });
});

test('un token vencido no sirve', () => {
  const token = createSessionToken('p1', { secret, ttlMs: 1000, now });
  assert.equal(readSessionToken(token, { secret, now: now + 1000 }), null);
});

test('un token con otro secreto o alterado no sirve', () => {
  const token = createSessionToken('p1', { secret, ttlMs: 1000, now });
  assert.equal(readSessionToken(token, { secret: 'b'.repeat(40), now }), null);

  const [v, , sig] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ sid: 'admin', exp: now + 99999 })).toString('base64url');
  assert.equal(readSessionToken(`${v}.${forged}.${sig}`, { secret, now }), null);
});

test('basura y formatos raros no rompen', () => {
  for (const junk of ['', 'abc', 'v1..', 'v2.a.b', 'v1.a.b.c']) {
    assert.equal(readSessionToken(junk, { secret, now }), null, junk);
  }
});
