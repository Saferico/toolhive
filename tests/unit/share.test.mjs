import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_LINK, decodeState, encodeState } from '../../assets/js/share.js';

test('input and options survive the round trip, Arabic and emoji included', () => {
  const frag = encodeState('مرحبا {"a": 1} 🚀\nline 2', { indent: 2, sort: true, mode: 'tabs', skip: null });
  assert.match(frag, /^s=[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeState(`#${frag}`), { input: 'مرحبا {"a": 1} 🚀\nline 2', options: { indent: 2, sort: true, mode: 'tabs' } });
});

test('a link too long for chat apps is refused', () => {
  assert.equal(encodeState('x'.repeat(MAX_LINK)), null);
});

test('broken or foreign fragments open the empty tool', () => {
  for (const h of ['', '#top', '#s=', '#s=@@@', '#s=bm90IGpzb24', `#s=${Buffer.from('{"v":2,"i":"x"}').toString('base64url')}`]) {
    assert.equal(decodeState(h), null, h);
  }
});

test('option names and values are limited to plain fields', () => {
  const frag = `s=${Buffer.from(JSON.stringify({ v: 1, i: 'x', o: { ok: 1, 'bad key!': 2, obj: { a: 1 }, arr: [1] } })).toString('base64url')}`;
  assert.deepEqual(decodeState(frag), { input: 'x', options: { ok: 1 } });
});
