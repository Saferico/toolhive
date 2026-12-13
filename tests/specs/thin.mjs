/* tests/specs/thin.mjs — the second block: zip, hash, url, bases, weeks, colour, markup. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const FIX = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'zip-create', async run(t) {
    await t.open('zip-create');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.page.evaluate(() => {});
    // a second file, so the archive really holds more than one entry
    const input = await t.page.$('[data-input="file"]');
    await input.uploadFile(join(FIX, 'notes.txt'), join(FIX, 'data.csv'));
    await t.setOpt('name', 'bundle');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Files, '2');
    const dl = await t.downloads();
    assert.equal(dl.length, 1);
    assert.equal(dl[0].filename, 'bundle.zip');
    const entries = unzipSync(new Uint8Array(dl[0].bytes));
    assert.deepEqual(Object.keys(entries).sort(), ['data.csv', 'notes.txt']);
    const notes = await readFile(join(FIX, 'notes.txt'));
    assert.equal(Buffer.from(entries['notes.txt']).toString(), notes.toString());
    await t.shot('zip-create');
  } },

  { id: 'zip-list', async run(t) {
    await t.open('zip-list');
    await t.upload('[data-input="file"]', 'bundle.zip');
    await t.run();
    const out = await t.text();
    assert.match(out, /^inner\/data\.csv\t/m);
    assert.match(out, /^readme\.txt\t/m);
    const kv = await t.kv();
    assert.equal(kv.Entries, '2');
    assert.equal(kv['Biggest entry'].split(' (')[0], 'readme.txt');
    await t.shot('zip-list');
  } },

  { id: 'file-hash', async run(t) {
    await t.open('file-hash');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const out = (await t.text()).trim();
    const [hash, name] = out.split(/\s+/);
    assert.equal(name, 'notes.txt');
    assert.equal(hash, '410664f86ee6c283f72463569cf79b72c5811bd1d2834415935c35c27e582350');
    await t.setOpt('algo', 'SHA-1');
    await t.run();
    const sha1 = (await t.text()).trim().split(/\s+/)[0];
    assert.equal(sha1, 'a038b7160ce176d99e492ff31bca63c011c5bea0');
    await t.setOpt('algo', 'SHA-256');
    await t.run();
    await t.shot('file-hash');
  } },

  { id: 'url-parser', async run(t) {
    await t.open('url-parser');
    await t.setValue('[data-input]', 'https://example.com:8443/a/b?x=1&y=two#top');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Origin, 'https://example.com:8443');
    assert.equal(kv.Path, '/a/b');
    assert.equal(kv['Query parameters'], '2');
    assert.equal(kv.Fragment, 'top');
    const out = await t.text();
    assert.match(out, /Scheme: https/);
    assert.match(out, /x = 1/);
    await t.setValue('[data-input]', 'example.com/no-scheme');
    await mustFail(t, /valid URL/);
    await t.setValue('[data-input]', 'https://example.com/a?x=1');
    await t.run();
    await t.shot('url-parser');
  } },

  { id: 'base-convert', async run(t) {
    await t.open('base-convert');
    await t.setValue('[data-input]', '255');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv.Decimal, '255');
    assert.equal(kv.Hexadecimal, 'ff');
    assert.equal(kv.Binary, '11111111');
    await t.setOpt('from', '16');
    await t.setValue('[data-input]', 'ff');
    await t.run();
    kv = await t.kv();
    assert.equal(kv.Decimal, '255');
    await t.setOpt('from', '2');
    await t.setValue('[data-input]', '1010');
    await t.run();
    assert.equal((await t.kv()).Decimal, '10');
    await t.setValue('[data-input]', '102');
    await mustFail(t, /not a valid number/);
    await t.setOpt('from', '10');
    await t.setValue('[data-input]', '4095');
    await t.run();
    await t.shot('base-convert');
  } },

  { id: 'gcd-lcm', async run(t) {
    await t.open('gcd-lcm');
    await t.setValue('[data-input]', '12, 18');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Greatest common divisor'], '6');
    assert.equal(kv['Least common multiple'], '36');
    await t.setValue('[data-input]', '7 13');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Greatest common divisor'], '1');
    assert.equal(kv['Least common multiple'], '91');
    await t.setValue('[data-input]', '12');
    await mustFail(t, /two whole numbers/);
    await t.setValue('[data-input]', '84, 126');
    await t.run();
    await t.shot('gcd-lcm');
  } },

  { id: 'week-number', async run(t) {
    await t.open('week-number');
    await t.setValue('[data-input]', '2026-12-11');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['ISO week'], 'W50');
    assert.equal(kv['ISO week-year'], '2026');
    assert.equal(kv['Monday of that week'], '2026-12-07');
    assert.equal(kv['Sunday of that week'], '2026-12-13');
    await t.setValue('[data-input]', '2027-01-01');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['ISO week'], 'W53');
    assert.equal(kv['ISO week-year'], '2026');
    assert.equal(kv['Monday of that week'], '2026-12-28');
    await t.setValue('[data-input]', '2026-01-01');
    await t.run();
    assert.equal((await t.kv())['ISO week'], 'W01');
    await t.setValue('[data-input]', '11/12/2026');
    await mustFail(t, /YYYY-MM-DD/);
    await t.setValue('[data-input]', '2026-12-11');
    await t.run();
    await t.shot('week-number');
  } },

  { id: 'colour-shades', async run(t) {
    await t.open('colour-shades');
    await t.setValue('[data-input]', '#3366cc');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Base, '#3366cc');
    const rows = (await t.text()).split('\n').filter(Boolean);
    assert.equal(rows.length, 11);
    const hexes = rows.map((r) => r.split('\t')[0]);
    const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).reduce((a, b) => a + b, 0);
    for (let i = 1; i < 6; i++) assert.ok(lum(hexes[i]) < lum(hexes[i - 1]), `tint ${i} should be lighter`);
    assert.equal(hexes[5], '#3366cc');
    for (let i = 6; i < 11; i++) assert.ok(lum(hexes[i]) < lum(hexes[i - 1]), `shade ${i} should be darker`);
    assert.equal(kv['Lightest tint'], hexes[0]);
    assert.equal(kv['Darkest shade'], hexes[10]);
    await t.shot('colour-shades');
  } },

  { id: 'markdown-to-html', async run(t) {
    await t.open('markdown-to-html');
    await t.setValue('[data-input]', '# Title\n\nSome **bold** text and a [link](https://example.com).');
    await t.run();
    const out = await t.text();
    assert.match(out, /<h1[^>]*>Title<\/h1>/);
    assert.match(out, /<strong>bold<\/strong>/);
    assert.match(out, /href="https:\/\/example.com"/);
    const kv = await t.kv();
    assert.equal(kv.Headings, '1');
    assert.equal(kv.Links, '1');
    await t.shot('markdown-to-html');
  } },

  { id: 'html-to-text', async run(t) {
    await t.open('html-to-text');
    await t.setValue('[data-input]', '<h1>Title</h1><p>Some <b>bold</b> text.</p><script>alert(1)</script>');
    await t.run();
    const out = await t.text();
    assert.equal(out, 'Title\nSome bold text.');
    const kv = await t.kv();
    assert.equal(kv.Words, '4');
    assert.equal(kv['Links found'], '0');
    await t.shot('html-to-text');
  } },
];
