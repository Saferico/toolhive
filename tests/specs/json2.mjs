/* tests/specs/json2.mjs — JSON against the formats around it.
 * Structured output is parsed back and compared as data, so a formatting
 * change cannot hide a wrong value, and the YAML pair is checked by round
 * trip plus an exact expected document. */
import assert from 'node:assert/strict';

const json = async (t) => JSON.parse(await t.text());

export const specs = [
  { id: 'json-to-tsv', async run(t) {
    await t.setValue('[data-input]', '[{"a":1,"b":"x"},{"a":2,"b":"y"}]');
    await t.run();
    assert.equal(await t.text(), 'a\tb\n1\tx\n2\ty');
    assert.equal((await t.kv()).Rows, '2');
  } },
  { id: 'tsv-to-json', async run(t) {
    await t.setValue('[data-input]', 'a\tb\n1\tx\n2\ty');
    await t.run();
    assert.deepEqual(await json(t), [{ a: 1, b: 'x' }, { a: 2, b: 'y' }]);
    await t.setOpt('numbers', false);
    await t.run();
    assert.deepEqual(await json(t), [{ a: '1', b: 'x' }, { a: '2', b: 'y' }]);
  } },
  { id: 'json-to-ndjson', async run(t) {
    await t.setValue('[data-input]', '[{"a":1},{"a":2}]');
    await t.run();
    assert.equal(await t.text(), '{"a":1}\n{"a":2}');
  } },
  { id: 'ndjson-to-json', async run(t) {
    await t.setValue('[data-input]', '{"a":1}\n{"a":2}');
    await t.run();
    assert.deepEqual(await json(t), [{ a: 1 }, { a: 2 }]);
    await t.setValue('[data-input]', '{"a":1}\nnot json');
    await assert.rejects(() => t.run(), /tool error/);
  } },
  { id: 'json-keys', async run(t) {
    await t.setValue('[data-input]', '{"a":{"b":1},"c":[1,2]}');
    await t.run();
    assert.equal(await t.text(), 'a\na.b\nc\nc[0]\nc[1]');
  } },
  { id: 'json-values', async run(t) {
    await t.setValue('[data-input]', '{"a":1,"b":{"c":"x"}}');
    await t.run();
    assert.equal(await t.text(), 'a = 1\nb.c = "x"');
  } },
  { id: 'json-flatten', async run(t) {
    await t.setValue('[data-input]', '{"a":{"b":1},"c":[1,2]}');
    await t.run();
    assert.deepEqual(await json(t), { 'a.b': 1, 'c.0': 1, 'c.1': 2 });
  } },
  { id: 'json-unflatten', async run(t) {
    await t.setValue('[data-input]', '{"a.b":1,"c.0":"x","c.1":"y"}');
    await t.run();
    assert.deepEqual(await json(t), { a: { b: 1 }, c: ['x', 'y'] });
  } },
  { id: 'json-to-yaml', async run(t) {
    await t.setValue('[data-input]', '{"name":"x","list":[1,2],"nested":{"a":true}}');
    await t.run();
    assert.equal(await t.text(), 'name: x\nlist:\n  - 1\n  - 2\nnested:\n  a: true');
  } },
  { id: 'yaml-to-json', async run(t) {
    await t.setValue('[data-input]', 'name: x\nlist:\n  - 1\n  - 2\nnested:\n  a: true');
    await t.run();
    assert.deepEqual(await json(t), { name: 'x', list: [1, 2], nested: { a: true } });
    await t.setValue('[data-input]', '# a comment\nitems:\n  - name: one\n    port: 80\n  - name: two\n    port: 443');
    await t.run();
    assert.deepEqual(await json(t), { items: [{ name: 'one', port: 80 }, { name: 'two', port: 443 }] });
  } },
  { id: 'json-remove-nulls', async run(t) {
    await t.setValue('[data-input]', '{"a":null,"b":1,"c":"","d":{},"e":[],"f":{"g":null,"h":2}}');
    await t.run();
    assert.deepEqual(await json(t), { b: 1, f: { h: 2 } });
    await t.setOpt('keepEmpty', true);
    await t.run();
    assert.deepEqual(await json(t), { b: 1, c: '', d: {}, e: [], f: { h: 2 } });
  } },
  { id: 'json-to-lines', async run(t) {
    await t.setValue('[data-input]', '["a","b",3]');
    await t.run();
    assert.equal(await t.text(), 'a\nb\n3');
  } },
  { id: 'json-to-query-string', async run(t) {
    await t.setValue('[data-input]', '{"a":"x y","b":"1","c":["p","q"]}');
    await t.run();
    assert.equal(await t.text(), 'a=x%20y&b=1&c=p&c=q');
  } },
  { id: 'query-string-to-json', async run(t) {
    await t.setValue('[data-input]', 'a=1&b=2&b=3&c=x%20y');
    await t.run();
    assert.deepEqual(await json(t), { a: '1', b: ['2', '3'], c: 'x y' });
  } },
];
