/* tests/specs/part25.mjs — CSV and JSON work, TOML, XML, and text cleanup. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'xml-format', async run(t) {
    await t.open('xml-format');
    await t.setValue('[data-input]', '<a><b>1</b><c x="1"/></a>');
    await t.run();
    assert.equal(await t.text(), '<a>\n  <b>1</b>\n  <c x="1"/>\n</a>');
    const kv = await t.kv();
    assert.equal(kv.Lines, '4');
    assert.equal(kv['Deepest level'], '1');
    await t.shot('xml-format');
  } },

  { id: 'jsonpath-query', async run(t) {
    await t.open('jsonpath-query');
    await t.setValue('[data-input]', '{"items":[{"name":"a","id":1},{"name":"b","id":2}]}');
    await t.setOpt('path', '$.items[*].name');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), ['a', 'b']);
    assert.equal((await t.kv()).Matches, '2');
    await t.setOpt('path', '$..id');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [1, 2]);
    await t.setOpt('path', '$.items[1].name');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), ['b']);
    await t.setOpt('path', 'items');
    await mustFail(t, /path starting with/);
    await t.setOpt('path', '$.items[*].name');
    await t.run();
    await t.shot('jsonpath-query');
  } },

  { id: 'json-to-typescript', async run(t) {
    await t.open('json-to-typescript');
    await t.setValue('[data-input]', '{"id": 1, "name": "Ada", "meta": {"ok": true}}');
    await t.run();
    assert.equal(await t.text(), 'export interface Meta {\n  ok: boolean;\n}\n\nexport interface Root {\n  id: number;\n  name: string;\n  meta: Meta;\n}');
    assert.equal((await t.kv()).Interfaces, '2');
    await t.shot('json-to-typescript');
  } },

  { id: 'csv-sort', async run(t) {
    await t.open('csv-sort');
    await t.setValue('[data-input]', 'name,age\nAda,36\nLinus,56\nGrace,85');
    await t.setOpt('column', 'age');
    await t.setOpt('order', 'desc');
    await t.run();
    assert.equal(await t.text(), 'name,age\nGrace,85\nLinus,56\nAda,36');
    let kv = await t.kv();
    assert.equal(kv.Rows, '3');
    assert.equal(kv.Columns, '2');
    await t.setOpt('order', 'asc');
    await t.run();
    assert.equal(await t.text(), 'name,age\nAda,36\nLinus,56\nGrace,85');
    await t.shot('csv-sort');
  } },

  { id: 'csv-filter', async run(t) {
    await t.open('csv-filter');
    await t.setValue('[data-input]', 'name,age\nAda,36\nLinus,56\nGrace,85');
    await t.setOpt('column', 'age');
    await t.setOpt('operator', 'gt');
    await t.setOpt('value', '40');
    await t.run();
    assert.equal(await t.text(), 'name,age\nLinus,56\nGrace,85');
    let kv = await t.kv();
    assert.equal(kv['Rows kept'], '2');
    assert.equal(kv['Rows in'], '3');
    await t.setOpt('operator', 'contains');
    await t.setOpt('column', 'name');
    await t.setOpt('value', 'a');
    await t.run();
    assert.equal(await t.text(), 'name,age\nAda,36\nGrace,85');
    await t.shot('csv-filter');
  } },

  { id: 'csv-to-markdown', async run(t) {
    await t.open('csv-to-markdown');
    await t.setValue('[data-input]', 'name,age\nAda,36\nGrace,85');
    await t.run();
    assert.equal(await t.text(), '| name | age |\n| --- | --- |\n| Ada | 36 |\n| Grace | 85 |');
    assert.equal((await t.kv()).Rows, '2');
    await t.shot('csv-to-markdown');
  } },

  { id: 'markdown-table-to-csv', async run(t) {
    await t.open('markdown-table-to-csv');
    await t.setValue('[data-input]', '| name | age |\n| --- | --- |\n| Ada | 36 |');
    await t.run();
    assert.equal(await t.text(), 'name,age\nAda,36');
    assert.equal((await t.kv()).Columns, '2');
    await t.shot('markdown-table-to-csv');
  } },

  { id: 'csv-delimiter-sniff', async run(t) {
    await t.open('csv-delimiter-sniff');
    await t.setValue('[data-input]', 'name;age\nAda;36\nLinus;56');
    await t.run();
    assert.equal(await t.text(), 'name,age\nAda,36\nLinus,56');
    const kv = await t.kv();
    assert.equal(kv.Delimiter, 'semicolon (;)');
    assert.equal(kv.Columns, '2');
    assert.equal(kv.Rows, '2');
    await t.shot('csv-delimiter-sniff');
  } },

  { id: 'csv-to-html-table', async run(t) {
    await t.open('csv-to-html-table');
    await t.setValue('[data-input]', 'name,age\nAda,36');
    await t.run();
    assert.equal(await t.text(), '<table>\n  <thead>\n    <tr><th>name</th><th>age</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Ada</td><td>36</td></tr>\n  </tbody>\n</table>');
    assert.equal((await t.kv()).Rows, '1');
    await t.shot('csv-to-html-table');
  } },

  { id: 'toml-to-json', async run(t) {
    await t.open('toml-to-json');
    await t.setValue('[data-input]', 'title = "Hi"\ncount = 3\n\n[owner]\nname = "Ada"\nactive = true');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { title: 'Hi', count: 3, owner: { name: 'Ada', active: true } });
    assert.equal((await t.kv()).Keys, '3');
    await t.shot('toml-to-json');
  } },

  { id: 'json-to-toml', async run(t) {
    await t.open('json-to-toml');
    await t.setValue('[data-input]', '{"title": "Hi", "count": 3, "owner": {"name": "Ada"}}');
    await t.run();
    assert.equal(await t.text(), 'title = "Hi"\ncount = 3\n\n[owner]\nname = "Ada"');
    await t.shot('json-to-toml');
  } },

  { id: 'json-merge', async run(t) {
    await t.open('json-merge');
    await t.setValue('[data-input]', '{"a": 1, "b": {"c": 2}}\n---\n{"b": {"d": 3}}');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { a: 1, b: { c: 2, d: 3 } });
    assert.equal((await t.kv())['Top-level keys'], '2');
    await t.shot('json-merge');
  } },

  { id: 'json-diff', async run(t) {
    await t.open('json-diff');
    await t.setValue('[data-input]', '{"a": 1, "b": 2}\n---\n{"a": 1, "b": 3, "c": 4}');
    await t.run();
    assert.equal(await t.text(), '~ b: 2 -> 3\n+ c: 4');
    const kv = await t.kv();
    assert.equal(kv.Added, '1');
    assert.equal(kv.Removed, '0');
    assert.equal(kv.Changed, '1');
    await t.shot('json-diff');
  } },

  { id: 'json-sort-array', async run(t) {
    await t.open('json-sort-array');
    await t.setValue('[data-input]', '[{"n": "b", "i": 2}, {"n": "a", "i": 1}]');
    await t.setOpt('key', 'n');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [{ n: 'a', i: 1 }, { n: 'b', i: 2 }]);
    await t.setOpt('key', 'i');
    await t.setOpt('numeric', true);
    await t.setOpt('order', 'desc');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [{ n: 'b', i: 2 }, { n: 'a', i: 1 }]);
    await t.shot('json-sort-array');
  } },

  { id: 'text-diff', async run(t) {
    await t.open('text-diff');
    await t.setValue('[data-input]', 'a\nb\nc\n---\na\nB\nc');
    await t.run();
    assert.equal(await t.text(), '  a\n- b\n+ B\n  c');
    const kv = await t.kv();
    assert.equal(kv['Lines added'], '1');
    assert.equal(kv['Lines removed'], '1');
    assert.equal(kv['Lines in common'], '2');
    await t.shot('text-diff');
  } },

  { id: 'unicode-normalize', async run(t) {
    await t.open('unicode-normalize');
    await t.setValue('[data-input]', 'e\u0301');
    await t.run();
    assert.equal(await t.text(), '\u00e9');
    let kv = await t.kv();
    assert.equal(kv['Code points before'], '2');
    assert.equal(kv['Code points after'], '1');
    assert.equal(kv.Changed, 'yes');
    await t.setOpt('form', 'NFD');
    await t.run();
    assert.equal([...(await t.text())].length, 2);
    await t.shot('unicode-normalize');
  } },

  { id: 'bidi-inspect', async run(t) {
    await t.open('bidi-inspect');
    await t.setValue('[data-input]', 'hello مرحبا 123');
    await t.run();
    assert.equal(await t.text(), 'mixed');
    const kv = await t.kv();
    assert.equal(kv['Right-to-left characters'], '5');
    assert.equal(kv['Latin characters'], '5');
    assert.equal(kv.Digits, '3');
    await t.setValue('[data-input]', 'مرحبا');
    await t.run();
    assert.equal(await t.text(), 'right to left');
    await t.shot('bidi-inspect');
  } },

  { id: 'transliterate-arabic', async run(t) {
    await t.open('transliterate-arabic');
    await t.setValue('[data-input]', 'سلام');
    await t.run();
    assert.equal(await t.text(), 'slam');
    assert.equal((await t.kv())['Arabic letters'], '4');
    await t.setValue('[data-input]', 'hello');
    await mustFail(t, /no Arabic letters/);
    await t.setValue('[data-input]', 'سلام');
    await t.run();
    await t.shot('transliterate-arabic');
  } },

  { id: 'smart-quotes', async run(t) {
    await t.open('smart-quotes');
    await t.setValue('[data-input]', '"Hello," she said. It\'s fine.');
    await t.run();
    assert.equal(await t.text(), '\u201CHello,\u201D she said. It\u2019s fine.');
    assert.equal((await t.kv())['Quotes changed'], '3');
    await t.shot('smart-quotes');
  } },

  { id: 'strip-accents', async run(t) {
    await t.open('strip-accents');
    await t.setValue('[data-input]', 'café naïve');
    await t.run();
    assert.equal(await t.text(), 'cafe naive');
    assert.equal((await t.kv())['Length after'], '10');
    await t.shot('strip-accents');
  } },

  { id: 'invisible-chars', async run(t) {
    await t.open('invisible-chars');
    await t.setValue('[data-input]', 'a\u200Bb\u00A0c');
    await t.run();
    assert.equal(await t.text(), 'abc');
    const kv = await t.kv();
    assert.equal(kv.Found, '2');
    assert.equal(kv.Kinds, 'ZWSP, NBSP');
    await t.setOpt('remove', false);
    await t.run();
    assert.equal([...(await t.text())].length, 5);
    await t.setOpt('remove', true);
    await t.run();
    await t.shot('invisible-chars');
  } },

  { id: 'text-sort-natural', async run(t) {
    await t.open('text-sort-natural');
    await t.setValue('[data-input]', 'item10\nitem2\nitem1');
    await t.run();
    assert.equal(await t.text(), 'item1\nitem2\nitem10');
    await t.setOpt('order', 'desc');
    await t.run();
    assert.equal(await t.text(), 'item10\nitem2\nitem1');
    await t.shot('text-sort-natural');
  } },

  { id: 'duplicate-lines', async run(t) {
    await t.open('duplicate-lines');
    await t.setValue('[data-input]', 'a\nb\na\nc\na');
    await t.run();
    assert.equal(await t.text(), '3 \u00D7 a');
    const kv = await t.kv();
    assert.equal(kv['Lines that repeat'], '1');
    assert.equal(kv['Extra copies'], '2');
    assert.equal(kv['Lines in all'], '5');
    await t.shot('duplicate-lines');
  } },

  { id: 'text-keywords', async run(t) {
    await t.open('text-keywords');
    await t.setValue('[data-input]', 'The cat sat. The cat and the dog.');
    await t.run();
    assert.equal(await t.text(), 'cat 2\ndog 1\nsat 1');
    assert.equal((await t.kv())['Top word'], 'cat');
    await t.shot('text-keywords');
  } },

  { id: 'text-toc', async run(t) {
    await t.open('text-toc');
    await t.setValue('[data-input]', '# Title\n\n## Part one\n\n### Deep\n\n## Part two');
    await t.run();
    assert.equal(await t.text(), '- [Title](#title)\n  - [Part one](#part-one)\n    - [Deep](#deep)\n  - [Part two](#part-two)');
    const kv = await t.kv();
    assert.equal(kv.Headings, '4');
    assert.equal(kv['Deepest level'], '3');
    await t.shot('text-toc');
  } },

  { id: 'markdown-list', async run(t) {
    await t.open('markdown-list');
    await t.setValue('[data-input]', 'one\ntwo');
    await t.run();
    assert.equal(await t.text(), '- one\n- two');
    await t.setOpt('style', 'numbers');
    await t.run();
    assert.equal(await t.text(), '1. one\n2. two');
    await t.setOpt('style', 'tasks');
    await t.run();
    assert.equal(await t.text(), '- [ ] one\n- [ ] two');
    assert.equal((await t.kv()).Items, '2');
    await t.shot('markdown-list');
  } },
];
