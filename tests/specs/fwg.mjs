/* tests/specs/fwg.mjs — files, web and generators: exact values where the output is deterministic. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'file-size-convert', async run(t) {
    await t.setValue('[data-input]', '1536');
    await t.run();
    assert.equal(await t.text(), '1.5 KB');
    const kv = await t.kv();
    assert.equal(kv.B, '1536');
    assert.equal(kv.KB, '1.5');
    assert.equal(kv.MB, '0.001465');
  } },
  { id: 'filename-sanitize', async run(t) {
    await t.setValue('[data-input]', 'Report: Q3/2024 (final).pdf');
    await t.run();
    assert.equal(await t.text(), 'Report-Q3-2024-final.pdf');
  } },
  { id: 'mime-lookup', async run(t) {
    await t.setValue('[data-input]', 'report.docx');
    await t.run();
    assert.equal(await t.text(), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    await t.setValue('[data-input]', '.pdf');
    await t.run();
    assert.equal(await t.text(), 'application/pdf');
  } },
  { id: 'line-endings', async run(t) {
    await t.setValue('[data-input]', 'a\r\nb\nc');
    await t.run();
    assert.equal(await t.text(), 'a\nb\nc');
    const kv = await t.kv();
    // A textarea normalises CRLF to LF on the way in, so pasted text always arrives as LF.
    assert.equal(kv.CRLF, '0');
    assert.equal(kv.LF, '2');
    assert.equal(kv.Lines, '3');
    await t.setOpt('target', 'crlf');
    await t.run();
    assert.equal(await t.text(), 'a\r\nb\r\nc');
  } },
  { id: 'slugify', async run(t) {
    await t.setValue('[data-input]', 'Über Café — 2024 edition');
    await t.run();
    assert.equal(await t.text(), 'uber-cafe-2024-edition');
    assert.equal((await t.kv()).Words, '4');
  } },
  { id: 'meta-tags', async run(t) {
    await t.setValue('[data-input]', 'Tom & Jerry\nA "cartoon" page.\nhttps://example.com/page');
    await t.run();
    assert.equal(await t.text(), [
      '<title>Tom &amp; Jerry</title>',
      '<meta name="description" content="A &quot;cartoon&quot; page.">',
      '<link rel="canonical" href="https://example.com/page">',
      '<meta property="og:type" content="website">',
      '<meta property="og:title" content="Tom &amp; Jerry">',
      '<meta property="og:description" content="A &quot;cartoon&quot; page.">',
      '<meta property="og:url" content="https://example.com/page">',
      '<meta name="twitter:card" content="summary_large_image">',
    ].join('\n'));
  } },
  { id: 'robots-txt', async run(t) {
    await t.setValue('[data-input]', 'https://example.com/');
    await t.run();
    assert.equal(await t.text(), 'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /private/\n\nSitemap: https://example.com/sitemap.xml');
    await t.setOpt('blockAdmin', false);
    await t.run();
    assert.equal(await t.text(), 'User-agent: *\nAllow: /\n\nSitemap: https://example.com/sitemap.xml');
  } },
  { id: 'utm-builder', async run(t) {
    await t.setValue('[data-input]', 'https://example.com/page\nnewsletter\nemail\nspring sale');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/page?utm_source=newsletter&utm_medium=email&utm_campaign=spring+sale');
  } },
  { id: 'password-generate', async run(t) {
    await t.setValue('[data-input]', '2');
    await t.setOpt('symbols', false);
    await t.setOpt('length', 16);
    await t.run();
    const lines = (await t.text()).trim().split('\n');
    assert.equal(lines.length, 2);
    for (const l of lines) assert.match(l, /^[A-Za-z0-9]{16}$/);
    assert.notEqual(lines[0], lines[1]);
    await t.setOpt('symbols', true);
    await t.setOpt('length', 24);
    await t.run();
    const withSym = (await t.text()).trim().split('\n');
    for (const l of withSym) {
      assert.equal(l.length, 24);
      assert.match(l, /[!@#$%^&*\-_=+?]/);
      assert.match(l, /[0-9]/);
    }
  } },
  { id: 'lorem-ipsum', async run(t) {
    await t.setValue('[data-input]', '10');
    await t.run();
    const text = await t.text();
    assert.equal(text.trim().split(/\s+/).length, 10);
    assert.match(text, /^Lorem ipsum dolor sit amet/);
    assert.ok(text.endsWith('.'));
  } },
  { id: 'random-number', async run(t) {
    await t.setValue('[data-input]', '1\n6');
    await t.setOpt('count', 5);
    await t.run();
    const vals = (await t.text()).trim().split('\n').map(Number);
    assert.equal(vals.length, 5);
    for (const v of vals) assert.ok(v >= 1 && v <= 6, `out of range: ${v}`);
    assert.ok(vals.every((v) => Number.isInteger(v)));
  } },
];

export default specs;
