/* tests/specs/part29.mjs — statistics, JSON records, text clean-up, signatures. */
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const specs = [
  { id: 'z-score', async run(t) {
    await t.open('z-score');
    await t.type('[data-input]', '75');
    await t.setOpt('mean', 70);
    await t.setOpt('sd', 10);
    await t.run();
    assert.equal((await t.text()).trim(), '0.5');
    assert.equal((await t.kv())['Z-score'], '0.5');
  } },

  { id: 'weighted-average', async run(t) {
    await t.open('weighted-average');
    await t.setValue('[data-input]', '80 2\n90 1\n70 3');
    await t.run();
    assert.equal((await t.kv())['Weighted average'], '76.666667');
    assert.equal((await t.kv())['Total weight'], '6');
  } },

  { id: 'correlation', async run(t) {
    await t.open('correlation');
    await t.setValue('[data-input]', '1 2\n2 4\n3 5\n4 8');
    await t.run();
    assert.match((await t.kv())['Correlation r'], /^0\.98/);
    assert.equal((await t.kv())['Points'], '4');
  } },

  { id: 'linear-regression', async run(t) {
    await t.open('linear-regression');
    await t.setValue('[data-input]', '1 2\n2 4\n3 5\n4 8');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Slope'], '1.9');
    assert.match(kv['R squared'], /^0\.96/);
  } },

  { id: 'moving-average', async run(t) {
    await t.open('moving-average');
    await t.type('[data-input]', '10, 12, 14, 13, 15');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['12', '13', '14']);
    assert.equal((await t.kv())['Values'], '3');
  } },

  { id: 'matrix-determinant', async run(t) {
    await t.open('matrix-determinant');
    await t.setValue('[data-input]', '1 2\n3 4');
    await t.run();
    assert.equal((await t.text()).trim(), '-2');
    await t.setValue('[data-input]', '1 2 3\n4 5 6\n7 8 10');
    await t.run();
    assert.equal((await t.text()).trim(), '-3');
  } },

  { id: 'matrix-multiply', async run(t) {
    await t.open('matrix-multiply');
    await t.setValue('[data-input]', '1 2\n3 4\n---\n5 6\n7 8');
    await t.run();
    assert.equal(await t.text(), '19  22\n43  50');
    assert.equal((await t.kv())['Shape'], '2x2');
  } },

  { id: 'odds-convert', async run(t) {
    await t.open('odds-convert');
    await t.type('[data-input]', '3 1');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Percent'], '75%');
    assert.equal(kv['Odds against'], '1:3');
  } },

  { id: 'fuel-cost', async run(t) {
    await t.open('fuel-cost');
    await t.type('[data-input]', '420');
    await t.setOpt('consumption', 7.5);
    await t.setOpt('price', 15);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Litres needed'], '31.5');
    assert.equal(kv['Fuel cost'], '472.5');
  } },

  { id: 'unit-price', async run(t) {
    await t.open('unit-price');
    await t.setValue('[data-input]', '500 12\n1000 20');
    await t.run();
    assert.match(await t.text(), /Best value: #2/);
    assert.equal((await t.kv())['Packs'], '2');
  } },

  { id: 'scale-convert', async run(t) {
    await t.open('scale-convert');
    await t.type('[data-input]', '5');
    await t.setOpt('scale', 50000);
    await t.run();
    assert.equal((await t.kv())['Kilometres'], '2.5');
    assert.equal((await t.kv())['Metres'], '2500');
  } },

  { id: 'prime-factorise', async run(t) {
    await t.open('prime-factorise');
    await t.type('[data-input]', '360');
    await t.run();
    assert.equal((await t.text()).trim(), '2^3 x 3^2 x 5');
    assert.equal((await t.kv())['Factors'], '6');
  } },

  { id: 'divisors-list', async run(t) {
    await t.open('divisors-list');
    await t.type('[data-input]', '36');
    await t.run();
    assert.equal((await t.text()).trim(), '1, 2, 3, 4, 6, 9, 12, 18, 36');
    const kv = await t.kv();
    assert.equal(kv['Count'], '9');
    assert.equal(kv['Sum'], '91');
    assert.equal(kv['Perfect number'], 'No');
  } },

  { id: 'modulo', async run(t) {
    await t.open('modulo');
    await t.type('[data-input]', '17 5');
    await t.run();
    assert.equal((await t.kv())['Remainder'], '2');
    await t.type('[data-input]', '-17 5');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Remainder'], '-2');
    assert.equal(kv['Positive remainder'], '3');
  } },

  { id: 'json-schema-generate', async run(t) {
    await t.open('json-schema-generate');
    await t.type('[data-input]', '{"id":1,"name":"ali","tags":["a"]}');
    await t.run();
    const schema = JSON.parse(await t.text());
    assert.equal(schema.type, 'object');
    assert.deepEqual(schema.required, ['id', 'name', 'tags']);
    assert.equal(schema.properties.tags.type, 'array');
    assert.equal((await t.kv())['Properties'], '3');
  } },

  { id: 'json-to-flat-csv', async run(t) {
    await t.open('json-to-flat-csv');
    await t.type('[data-input]', '[{"name":"ali","address":{"city":"cairo"}}]');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /address\.city/);
    assert.match(txt, /cairo/);
  } },

  { id: 'json-dedupe-array', async run(t) {
    await t.open('json-dedupe-array');
    await t.type('[data-input]', '[{"id":1},{"id":1},{"id":2}]');
    await t.setOpt('key', 'id');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [{ id: 1 }, { id: 2 }]);
    assert.equal((await t.kv())['Duplicates dropped'], '1');
  } },

  { id: 'json-group-by', async run(t) {
    await t.open('json-group-by');
    await t.type('[data-input]', '[{"team":"a","name":"ali"},{"team":"b","name":"sara"},{"team":"a","name":"omar"}]');
    await t.run();
    const groups = JSON.parse(await t.text());
    assert.equal(Object.keys(groups).length, 2);
    assert.equal(groups.a.length, 2);
  } },

  { id: 'json-count-by', async run(t) {
    await t.open('json-count-by');
    await t.type('[data-input]', '[{"city":"cairo"},{"city":"giza"},{"city":"cairo"}]');
    await t.run();
    const counts = JSON.parse(await t.text());
    assert.equal(counts.cairo, 2);
    assert.equal(counts.giza, 1);
  } },

  { id: 'json-sort-by-key', async run(t) {
    await t.open('json-sort-by-key');
    await t.type('[data-input]', '[{"name":"ali","age":30},{"name":"sara","age":28}]');
    await t.setOpt('key', 'age');
    await t.run();
    const rows = JSON.parse(await t.text());
    assert.equal(rows[0].name, 'sara');
  } },

  { id: 'json-key-case', async run(t) {
    await t.open('json-key-case');
    await t.type('[data-input]', '{"first_name":"ali","Address":{"post_code":"12345"}}');
    await t.setOpt('style', 'camel');
    await t.run();
    const obj = JSON.parse(await t.text());
    assert.equal(obj.firstName, 'ali');
    assert.equal(obj.address.postCode, '12345');
  } },

  { id: 'json-remove-empty', async run(t) {
    await t.open('json-remove-empty');
    await t.type('[data-input]', '{"a":1,"b":"","c":null,"d":[],"e":{}}');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { a: 1 });
  } },

  { id: 'json-array-chunk', async run(t) {
    await t.open('json-array-chunk');
    await t.type('[data-input]', '[1,2,3,4,5]');
    await t.setOpt('size', 2);
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [[1, 2], [3, 4], [5]]);
  } },

  { id: 'json-to-markdown-table', async run(t) {
    await t.open('json-to-markdown-table');
    await t.type('[data-input]', '[{"name":"ali","age":30}]');
    await t.run();
    assert.match(await t.text(), /\| name \| age \|/);
  } },

  { id: 'markdown-table-to-json', async run(t) {
    await t.open('markdown-table-to-json');
    await t.setValue('[data-input]', '| name | age |\n| --- | --- |\n| ali | 30 |');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [{ name: 'ali', age: 30 }]);
  } },

  { id: 'json-to-properties', async run(t) {
    await t.open('json-to-properties');
    await t.type('[data-input]', '{"app.name":"Toolhive","app.port":8080}');
    await t.run();
    assert.equal(await t.text(), 'app.name=Toolhive\napp.port=8080');
  } },

  { id: 'properties-to-json', async run(t) {
    await t.open('properties-to-json');
    await t.setValue('[data-input]', '# app\napp.name=Toolhive\napp.port=8080');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { 'app.name': 'Toolhive', 'app.port': 8080 });
  } },

  { id: 'json-ascii-escape', async run(t) {
    await t.open('json-ascii-escape');
    await t.type('[data-input]', '{"greeting":"مرحبا"}');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /\\u/);
    assert.equal(JSON.parse(txt).greeting, 'مرحبا');
  } },

  { id: 'remove-html-comments', async run(t) {
    await t.open('remove-html-comments');
    await t.type('[data-input]', '<p>hi</p><!-- old note --><p>bye</p>');
    await t.run();
    assert.equal((await t.text()).trim(), '<p>hi</p><p>bye</p>');
    assert.equal((await t.kv())['Comments removed'], '1');
  } },

  { id: 'extract-quoted', async run(t) {
    await t.open('extract-quoted');
    await t.type('[data-input]', 'He said "hello" and she said \'bye\'.');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['hello', 'bye']);
  } },

  { id: 'filter-lines', async run(t) {
    await t.open('filter-lines');
    await t.setValue('[data-input]', 'error: disk full\ninfo: started\nerror: retry');
    await t.setOpt('needle', 'error');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['error: disk full', 'error: retry']);
    await t.setOpt('mode', 'drop');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['info: started']);
  } },

  { id: 'text-to-html-paragraphs', async run(t) {
    await t.open('text-to-html-paragraphs');
    await t.setValue('[data-input]', 'first <b>\n\nsecond');
    await t.run();
    assert.equal(await t.text(), '<p>first &lt;b&gt;</p>\n<p>second</p>');
    assert.equal((await t.kv())['Paragraphs'], '2');
  } },

  { id: 'text-to-markdown-table', async run(t) {
    await t.open('text-to-markdown-table');
    await t.setValue('[data-input]', 'name,age\nali,30');
    await t.run();
    assert.equal(await t.text(), '| name | age |\n| --- | --- |\n| ali | 30 |');
  } },

  { id: 'arabic-normalize', async run(t) {
    await t.open('arabic-normalize');
    await t.type('[data-input]', 'اَلْعَرَبِيَّةُ ٣٠');
    await t.run();
    const txt = await t.text();
    assert.doesNotMatch(txt, /[\u064B-\u0652]/);
    assert.match(txt, /30/);
    assert.match(txt, /العربية/);
  } },

  { id: 'arabic-digits', async run(t) {
    await t.open('arabic-digits');
    await t.type('[data-input]', 'السعر ١٢٣٤ جنيه');
    await t.run();
    assert.equal((await t.text()).trim(), 'السعر 1234 جنيه');
    await t.setOpt('direction', 'toArabic');
    await t.type('[data-input]', '1234');
    await t.run();
    assert.equal((await t.text()).trim(), '١٢٣٤');
  } },

  { id: 'emoji-remove', async run(t) {
    await t.open('emoji-remove');
    await t.type('[data-input]', 'Great work 🎉👏 see you tomorrow 🙂');
    await t.run();
    assert.equal((await t.text()).trim(), 'Great work see you tomorrow');
    assert.equal((await t.kv())['Emoji removed'], '3');
  } },

  { id: 'markdown-links', async run(t) {
    await t.open('markdown-links');
    await t.type('[data-input]', 'See [the docs](https://example.com/docs) and [FAQ](https://example.com/faq).');
    await t.run();
    assert.equal(await t.text(), 'the docs -> https://example.com/docs\nFAQ -> https://example.com/faq');
    await t.setOpt('format', 'urls');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/docs\nhttps://example.com/faq');
  } },

  { id: 'text-box', async run(t) {
    await t.open('text-box');
    await t.type('[data-input]', 'hi');
    await t.run();
    assert.equal(await t.text(), '+----+\n| hi |\n+----+');
    await t.setOpt('style', 'hash');
    await t.run();
    assert.equal(await t.text(), '######\n# hi #\n######');
  } },

  { id: 'wrap-in-tag', async run(t) {
    await t.open('wrap-in-tag');
    await t.setValue('[data-input]', 'a\nb');
    await t.setOpt('cls', 'item');
    await t.run();
    assert.equal(await t.text(), '<li class="item">a</li>\n<li class="item">b</li>');
  } },

  { id: 'newlines-to-separator', async run(t) {
    await t.open('newlines-to-separator');
    await t.setValue('[data-input]', 'ali\nsara\nomar');
    await t.run();
    assert.equal(await t.text(), 'ali, sara, omar');
    await t.setOpt('separator', 'pipe');
    await t.run();
    assert.equal(await t.text(), 'ali | sara | omar');
  } },

  { id: 'jwt-verify', async run(t) {
    await t.open('jwt-verify');
    const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = b64url(JSON.stringify({ sub: '1', name: 'ali' }));
    const sig = b64url(createHmac('sha256', 'secret').update(`${header}.${payload}`).digest());
    const token = `${header}.${payload}.${sig}`;
    await t.type('[data-input]', token);
    await t.setOpt('secret', 'secret');
    const status = await t.run();
    assert.match(status.text, /Signature is valid/);
    assert.equal(JSON.parse(await t.text()).sub, '1');
    await t.setOpt('secret', 'wrong');
    const bad = await t.run();
    assert.match(bad.text, /does not match/);
  } },

  { id: 'hmac-sha1', async run(t) {
    await t.open('hmac-sha1');
    await t.type('[data-input]', 'The quick brown fox jumps over the lazy dog');
    await t.setOpt('key', 'key');
    await t.run();
    assert.equal((await t.kv())['Hex'], 'de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9');
  } },

  { id: 'hmac-sha512', async run(t) {
    await t.open('hmac-sha512');
    await t.type('[data-input]', 'The quick brown fox jumps over the lazy dog');
    await t.setOpt('key', 'key');
    await t.run();
    const want = createHmac('sha512', 'key').update('The quick brown fox jumps over the lazy dog').digest('hex');
    assert.equal((await t.kv())['Hex'], want);
  } },

  { id: 'git-hash-object', async run(t) {
    await t.open('git-hash-object');
    await t.setValue('[data-input]', 'hello\n');
    await t.run();
    const want = createHash('sha1').update('blob 6\u0000hello\n').digest('hex');
    assert.equal((await t.text()).trim(), want);
  } },

  { id: 'json-schema-validate', async run(t) {
    await t.open('json-schema-validate');
    await t.type('[data-input]', '{"id":"x"}');
    await t.setOpt('schema', '{"type":"object","required":["id"],"properties":{"id":{"type":"integer"}}}');
    const status = await t.run();
    assert.match(status.text, /Errors/);
    assert.match(await t.text(), /expected integer/);
    await t.type('[data-input]', '{"id":5}');
    const ok = await t.run();
    assert.match(ok.text, /Valid against the schema/);
  } },

  { id: 'uuid-v5', async run(t) {
    await t.open('uuid-v5');
    await t.type('[data-input]', 'example.com');
    await t.run();
    const ns = Buffer.from('6ba7b8109dad11d180b400c04fd430c8', 'hex');
    const hash = createHash('sha1').update(Buffer.concat([ns, Buffer.from('example.com')])).digest().subarray(0, 16);
    hash[6] = (hash[6] & 0x0f) | 0x50;
    hash[8] = (hash[8] & 0x3f) | 0x80;
    const hex = hash.toString('hex');
    const want = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    assert.equal((await t.text()).trim(), want);
    assert.match(want, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  } },

  { id: 'base64-inspect', async run(t) {
    await t.open('base64-inspect');
    await t.type('[data-input]', 'iVBORw0KGgoAAAANSUhEUg==');
    await t.run();
    assert.equal((await t.kv())['Looks like'], 'PNG image');
    await t.type('[data-input]', 'aGVsbG8gd29ybGQ=');
    await t.run();
    assert.equal((await t.kv())['Looks like'], 'text');
  } },

  { id: 'url-query-merge', async run(t) {
    await t.open('url-query-merge');
    await t.type('[data-input]', 'https://example.com/page?a=1');
    await t.setOpt('add', 'b=2');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/page?a=1&b=2');
    assert.equal((await t.kv())['Parameters'], '2');
  } },

  { id: 'code-stats', async run(t) {
    await t.open('code-stats');
    await t.setValue('[data-input]', '// note\nconst a = 1;\n\n/* block\nstill */\nconst b = 2;');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Lines'], '6');
    assert.equal(kv['Code lines'], '2');
    assert.equal(kv['Blank lines'], '1');
    assert.equal(kv['Comment lines'], '3');
  } },

  { id: 'indent-convert', async run(t) {
    await t.open('indent-convert');
    await t.setValue('[data-input]', '    indented\nplain');
    await t.run();
    assert.equal(await t.text(), '  indented\nplain');
    assert.equal((await t.kv())['Lines changed'], '1');
  } },

  { id: 'secret-scan', async run(t) {
    await t.open('secret-scan');
    await t.type('[data-input]', 'key = AKIAIOSFODNN7EXAMPLE and nothing else');
    await t.run();
    assert.match(await t.text(), /AWS access key/);
    assert.equal((await t.kv())['Possible secrets'], '1');
    await t.type('[data-input]', 'nothing to see here');
    await t.run();
    assert.match(await t.text(), /Nothing that looks like a secret/);
  } },

  { id: 'http-request-build', async run(t) {
    await t.open('http-request-build');
    await t.type('[data-input]', '{"a":1}');
    await t.setOpt('method', 'POST');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /^POST \/v1\/items HTTP\/1\.1/);
    assert.match(txt, /Host: api\.example\.com/);
    assert.match(txt, /Content-Length: 7/);
  } },
];
