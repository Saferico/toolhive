import { test } from 'node:test';
import assert from 'node:assert/strict';
import { looksLikeText, outputExtension, outputFileName } from '../../assets/js/textio.js';
import { matchesAll } from '../../assets/js/search-core.js';

test('converters save in the format they convert to', () => {
  assert.equal(outputExtension('json-to-csv', 'a,b\n1,2'), 'csv');
  assert.equal(outputExtension('csv-to-json', '[{"a":1}]'), 'json');
  assert.equal(outputExtension('json-to-yaml', 'a: 1'), 'yaml');
  assert.equal(outputExtension('markdown-to-html', '<p>x</p>'), 'html');
  assert.equal(outputExtension('json-to-typescript', 'interface A {}'), 'ts');
});

test('other tools are named by what the text is, then by the tool', () => {
  assert.equal(outputExtension('json-format', '{\n  "a": 1\n}'), 'json');
  assert.equal(outputExtension('xml-format', '<?xml version="1.0"?><a/>'), 'xml');
  assert.equal(outputExtension('svg-optimize', '<svg viewBox="0 0 1 1"/>'), 'svg');
  assert.equal(outputExtension('css-minify', 'a{b:c}'), 'css');
  assert.equal(outputExtension('word-count', 'Words: 3'), 'txt');
  assert.equal(outputExtension('json-format', '{broken'), 'json');
});

test('file names are safe', () => {
  assert.equal(outputFileName('json-to-csv', 'a'), 'json-to-csv.csv');
  assert.equal(outputFileName('', 'hello'), 'result.txt');
  assert.equal(outputFileName('../../x', 'hello'), 'x.txt');
});

test('only text files are opened', () => {
  assert.ok(looksLikeText({ name: 'a.csv', type: 'text/csv' }));
  assert.ok(looksLikeText({ name: 'data.json', type: 'application/json' }));
  assert.ok(looksLikeText({ name: 'notes.md', type: '' }));
  assert.ok(!looksLikeText({ name: 'photo.png', type: 'image/png' }));
  assert.ok(!looksLikeText({ name: 'doc.pdf', type: 'application/pdf' }));
  assert.ok(!looksLikeText({ name: 'blob', type: 'application/octet-stream' }));
});

test('the category filter forgives typos too', () => {
  assert.ok(matchesAll('JSON formatter json,format,pretty', ['formater']));
  assert.ok(matchesAll('دمج ملفات PDF', ['pdf', 'دمج']));
  assert.ok(!matchesAll('JSON formatter', ['xml']));
});
