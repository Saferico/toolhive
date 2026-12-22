// node --test tests/unit/  — the search ranking, without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { editDistance, norm, rank, score } from '../../assets/js/search-core.js';

const index = JSON.parse(await readFile(new URL('../../data/search-index.json', import.meta.url), 'utf8'));
const top = (q, lang = 'en', n = 3) => rank(index.tools, q, lang).slice(0, n).map((t) => t.id);

test('Arabic letter forms and diacritics fold together', () => {
  assert.equal(norm('إحصائيّات'), norm('احصائيات'));
  assert.equal(norm('مدرسة'), norm('مدرسه'));
  assert.equal(norm('  JSON   Format '), 'json format');
});

test('edit distance counts a swapped pair as one typo and stops early', () => {
  assert.equal(editDistance('jsno', 'json'), 1);
  assert.equal(editDistance('formater', 'formatter'), 1);
  assert.equal(editDistance('abc', 'xyz', 1), 2);
});

test('exact matches still rank first', () => {
  assert.equal(top('json formatter')[0], 'json-format');
  assert.equal(top('merge pdf')[0], 'pdf-merge');
});

test('typos still find the tool', () => {
  assert.ok(top('jsno formatter', 'en', 5).includes('json-format'), top('jsno formatter', 'en', 5).join());
  assert.ok(top('pdf mrege', 'en', 5).includes('pdf-merge'), top('pdf mrege', 'en', 5).join());
});

test('a typo match never outranks a real one', () => {
  const tool = index.tools.find((t) => t.id === 'json-format');
  assert.ok(score(tool, 'json') > score(tool, 'jsno'));
  assert.equal(score(tool, 'zzzz qqqq'), 0);
});

test('short words get no typo allowance', () => {
  assert.equal(rank(index.tools, 'pdx').length, 0);
});

test('Arabic queries find tools in both scripts', () => {
  assert.ok(top('دمج pdf', 'ar', 5).includes('pdf-merge'), top('دمج pdf', 'ar', 5).join());
});
