/* tests/specs/data.mjs — JSON/CSV in, expected output out. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'json-format', async run(t) {
    await t.setValue('[data-input]', '{"b":2,"a":[1,2,{"c":null}]}');
    await t.setOpt('sort', true);
    await t.run();
    const out = await t.text();
    assert.equal(out, JSON.stringify({ a: [1, 2, { c: null }], b: 2 }, null, 2));
    const [dl] = await t.downloads();
    assert.match(dl.filename, /\.json$/);
    assert.equal(JSON.parse(dl.bytes.toString()).b, 2);
  } },
  { id: 'json-minify', async run(t) {
    const src = '{\n  "a": 1,\n  "b": [1, 2]\n}';
    await t.setValue('[data-input]', src);
    await t.run();
    const out = await t.text();
    assert.equal(out, '{"a":1,"b":[1,2]}');
    assert.ok(out.length < src.length);
  } },
  { id: 'json-validate', async run(t) {
    await t.setValue('[data-input]', '{"a": 1,}');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Valid, 'no');
    assert.match(kv.Error, /line|column|position|JSON/);
    await t.setValue('[data-input]', '{"a": 1}');
    await t.run();
    const kv2 = await t.kv();
    assert.equal(kv2.Valid, 'yes');
    assert.equal(kv2['Top-level keys'], '1');
  } },
  { id: 'json-to-csv', async run(t) {
    await t.setValue('[data-input]', '[{"name":"Ada","city":"London"},{"name":"Grace","city":"New York"}]');
    await t.run();
    assert.equal((await t.text()).trim(), 'name,city\nAda,London\nGrace,New York');
  } },
  { id: 'csv-to-json', async run(t) {
    await t.setValue('[data-input]', 'name,age\nAda,36\nGrace,85');
    await t.run();
    const parsed = JSON.parse(await t.text());
    assert.deepEqual(parsed, [{ name: 'Ada', age: 36 }, { name: 'Grace', age: 85 }]);
  } },
  { id: 'json-sort-keys', async run(t) {
    await t.setValue('[data-input]', '{"z":1,"a":{"y":2,"b":3}}');
    await t.run();
    const parsed = JSON.parse(await t.text());
    assert.deepEqual(Object.keys(parsed), ['a', 'z']);
    assert.deepEqual(Object.keys(parsed.a), ['b', 'y']);
  } },
];

export default specs;
