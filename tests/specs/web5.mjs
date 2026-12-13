/* tests/specs/web5.mjs — cookie headers, sitemaps, month arithmetic, data URIs. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'cookie-parse', async run(t) {
    await t.open('cookie-parse');
    await t.setValue('[data-input]', 'Cookie: session=abc123; theme=dark; t=a=b');
    await t.run();
    assert.equal(await t.text(), 'session = abc123\ntheme = dark\nt = a=b');
    let kv = await t.kv();
    assert.equal(kv['Cookies'], '3');
    assert.equal(kv['Different names'], '3');

    await t.setValue('[data-input]', 'a=1;flag;b=2');
    await t.run();
    assert.equal(await t.text(), 'a = 1\nflag: no value\nb = 2');
    kv = await t.kv();
    assert.equal(kv['Cookies'], '3');
    assert.equal(kv['Different names'], '3');

    await t.setValue('[data-input]', '   ');
    await mustFail(t, /cookie header/);
    await t.setValue('[data-input]', 'session=abc123; theme=dark');
    await t.run();
    await t.shot('cookie-parse');
  } },

  { id: 'sitemap-generate', async run(t) {
    await t.open('sitemap-generate');
    await t.setValue('[data-input]', 'https://example.com/\nhttps://example.com/about?x=1&y=2');
    await t.run();
    assert.equal(await t.text(), [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      '  <url><loc>https://example.com/</loc></url>',
      '  <url><loc>https://example.com/about?x=1&amp;y=2</loc></url>',
      '</urlset>',
      '',
    ].join('\n'));
    assert.equal((await t.kv())['URLs'], '2');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'sitemap.xml');
    assert.ok(dl[0].bytes.toString('utf8').includes('<loc>https://example.com/</loc>'));

    await t.setValue('[data-input]', 'https://example.com/\nexample.com/about');
    await mustFail(t, /not a full URL/);
    await t.setValue('[data-input]', '');
    await mustFail(t, /at least one URL/);
    await t.setValue('[data-input]', 'https://example.com/');
    await t.run();
    await t.shot('sitemap-generate');
  } },

  { id: 'add-months', async run(t) {
    await t.open('add-months');
    await t.setValue('[data-input]', '2026-01-31');
    await t.setOpt('months', 1);
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Result'], '2026-02-28');
    assert.equal(kv['Weekday'], 'Saturday');
    assert.equal(kv['Day adjusted'], 'Yes, that month is shorter');

    await t.setValue('[data-input]', '2024-01-31');
    await t.run();
    assert.equal((await t.kv())['Result'], '2024-02-29', 'leap year keeps the 29th');

    await t.setValue('[data-input]', '2026-03-31');
    await t.setOpt('months', -1);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Result'], '2026-02-28');
    assert.equal(kv['Day adjusted'], 'Yes, that month is shorter');

    await t.setValue('[data-input]', '2026-12-15');
    await t.setOpt('months', 3);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Result'], '2027-03-15');
    assert.equal(kv['Day adjusted'], 'No');
    assert.equal(kv['Weekday'], 'Monday');

    await t.setValue('[data-input]', '2026-08-31');
    await t.setOpt('months', 6);
    await t.run();
    assert.equal((await t.kv())['Result'], '2027-02-28');

    await t.setValue('[data-input]', '31/01/2026');
    await mustFail(t, /YYYY-MM-DD/);
    await t.setValue('[data-input]', '2026-01-31');
    await t.setOpt('months', 1);
    await t.run();
    await t.shot('add-months');
  } },

  { id: 'data-uri', async run(t) {
    await t.open('data-uri');
    await t.setOpt('mime', 'text/plain');
    await t.setValue('[data-input]', 'hello');
    await t.run();
    assert.equal(await t.text(), 'data:text/plain;base64,aGVsbG8=');
    assert.equal((await t.kv())['Base64 length'], '8');

    await t.setOpt('mime', 'image/svg+xml');
    await t.setValue('[data-input]', '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    await t.run();
    const text = await t.text();
    assert.ok(text.startsWith('data:image/svg+xml;base64,'), text.slice(0, 40));
    assert.equal(Buffer.from(text.split(',')[1], 'base64').toString('utf8'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    assert.equal(Number((await t.kv())['Data URI length']), text.length);

    await t.setValue('[data-input]', '   ');
    await mustFail(t, /wrap first/);
    await t.setValue('[data-input]', '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    await t.run();
    await t.shot('data-uri');
  } },
];

export default specs;
