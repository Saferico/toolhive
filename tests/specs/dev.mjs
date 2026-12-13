/* tests/specs/dev.mjs — developer family: exact strings, known-good hashes. */
import assert from 'node:assert/strict';

const JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSIsImlhdCI6MTUxNjIzOTAyMn0.sig';

export const specs = [
  { id: 'base64-encode', async run(t) {
    await t.setValue('[data-input]', 'Hello, world!');
    await t.run();
    assert.equal(await t.text(), 'SGVsbG8sIHdvcmxkIQ==');
    const [dl] = await t.downloads();
    assert.equal(dl.bytes.toString(), 'SGVsbG8sIHdvcmxkIQ==');
  } },
  { id: 'base64-decode', async run(t) {
    await t.setValue('[data-input]', 'SGVsbG8sIHdvcmxkIQ==');
    await t.run();
    assert.equal(await t.text(), 'Hello, world!');
  } },
  { id: 'url-encode', async run(t) {
    await t.setValue('[data-input]', 'a b&c=d');
    await t.run();
    assert.equal(await t.text(), 'a%20b%26c%3Dd');
  } },
  { id: 'url-decode', async run(t) {
    await t.setValue('[data-input]', 'a%20b%26c%3Dd');
    await t.run();
    assert.equal(await t.text(), 'a b&c=d');
  } },
  { id: 'html-encode', async run(t) {
    await t.setValue('[data-input]', '<a href="x">&</a>');
    await t.run();
    assert.equal(await t.text(), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  } },
  { id: 'html-decode', async run(t) {
    await t.setValue('[data-input]', '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt; &#39;ok&#39;');
    await t.run();
    assert.equal(await t.text(), '<a href="x">&</a> \'ok\'');
  } },
  { id: 'uuid-generate', async run(t) {
    await t.setValue('[data-input]', '5');
    await t.run();
    const lines = (await t.text()).trim().split('\n');
    assert.equal(lines.length, 5);
    const re = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    for (const l of lines) assert.match(l, re);
    assert.equal(new Set(lines).size, 5);
  } },
  { id: 'hash-text', async run(t) {
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    await t.setOpt('algo', 'SHA-1');
    await t.run();
    assert.equal(await t.text(), 'a9993e364706816aba3e25717850c26c9cd0d89d');
  } },
  { id: 'jwt-decode', async run(t) {
    await t.setValue('[data-input]', JWT);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.alg, 'HS256');
    assert.equal(kv.typ, 'JWT');
    assert.equal(kv.exp, '—');
    assert.equal(JSON.parse(await t.text()).payload.iat, 1516239022);
    const body = JSON.parse(await t.text());
    assert.equal(body.payload.name, 'Ada');
  } },
  { id: 'timestamp-convert', async run(t) {
    await t.setValue('[data-input]', '1700000000');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Unix (s)'], '1700000000');
    assert.equal(kv['ISO 8601 (UTC)'], '2023-11-14T22:13:20.000Z');
    await t.setValue('[data-input]', '2023-11-14T22:13:20Z');
    await t.run();
    assert.equal((await t.kv())['Unix (s)'], '1700000000');
  } },
];

export default specs;
