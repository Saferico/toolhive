import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAV_KEY, RECENT_KEY, clean, combined, load, pushRecent, save, toggle } from '../../assets/js/mytools.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('recent tools move to the front and are capped', () => {
  let list = [];
  for (const id of ['a', 'b', 'c', 'a']) list = pushRecent(list, id, 3);
  assert.deepEqual(list, ['a', 'c', 'b']);
  assert.deepEqual(pushRecent(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
});

test('favourites toggle on and off', () => {
  const on = toggle([], 'json-format');
  assert.deepEqual(on, { list: ['json-format'], on: true });
  assert.deepEqual(toggle(on.list, 'json-format'), { list: [], on: false });
});

test('bad stored data is ignored, not thrown', () => {
  assert.deepEqual(clean(['ok-id', 42, '<script>', 'ok-id', null], 10), ['ok-id']);
  const store = memory();
  store.setItem(RECENT_KEY, '{not json');
  assert.deepEqual(load(RECENT_KEY, store), []);
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); } };
  assert.deepEqual(load(FAV_KEY, broken), []);
  assert.equal(save(FAV_KEY, ['a'], broken), false);
});

test('favourites come first, without duplicates', () => {
  assert.deepEqual(combined(['b', 'a'], ['a', 'c']), ['b', 'a', 'c']);
});

test('lists survive a save and load', () => {
  const store = memory();
  save(FAV_KEY, ['pdf-merge'], store);
  assert.deepEqual(load(FAV_KEY, store), ['pdf-merge']);
});
