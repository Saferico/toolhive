/* tests/specs/part33.mjs — image effects, PDF pages, text filters, data rows, code helpers, money, dates, units, links, file lines, generators. */
import assert from 'node:assert/strict';

const lines = async (t) => (await t.text()).split('\n');

const imageSpec = (id) => ({
  id,
  async run(t) {
    await t.open(id);
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const [c] = await t.canvases();
    assert.ok(c && c.w > 0 && c.h > 0, 'expected a canvas with size');
    assert.equal((await t.downloads()).length, 1);
  },
});

export const specs = [
  imageSpec('image-tilt'),
  imageSpec('image-scanlines'),
  imageSpec('image-halftone'),
  imageSpec('image-bloom'),
  imageSpec('image-levels'),
  imageSpec('image-equalize'),
  imageSpec('image-rgb-split'),
  imageSpec('image-mirror'),
  imageSpec('image-kaleidoscope'),
  imageSpec('image-film-grain'),
  imageSpec('image-chroma-key'),
  imageSpec('image-stripes'),

  { id: 'pdf-reverse-pages', async run(t) {
    await t.open('pdf-reverse-pages');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Pages']) > 0);
    const [dl] = await t.downloads();
    assert.match(dl.filename, /-reversed\.pdf$/);
    assert.ok(dl.bytes.length > 100);
  } },
  { id: 'pdf-swap-pages', async run(t) {
    await t.open('pdf-swap-pages');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.setOpt('first', 1);
    await t.setOpt('second', 2);
    await t.run();
    const [dl] = await t.downloads();
    assert.match(dl.filename, /-swapped\.pdf$/);
    assert.ok(dl.bytes.length > 100);
  } },
  { id: 'pdf-page-border', async run(t) {
    await t.open('pdf-page-border');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.ok(Number((await t.kv())['Pages']) > 0);
    assert.equal((await t.downloads()).length, 1);
  } },
  { id: 'pdf-split-odd-even', async run(t) {
    await t.open('pdf-split-odd-even');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    const dls = await t.downloads();
    assert.ok(dls.length >= 1 && dls.length <= 2);
    dls.forEach((d) => assert.match(d.filename, /\.pdf$/));
  } },
  { id: 'pdf-page-margins', async run(t) {
    await t.open('pdf-page-margins');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.match((await t.downloads())[0].filename, /-margins\.pdf$/);
  } },
  { id: 'pdf-set-metadata', async run(t) {
    await t.open('pdf-set-metadata');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.setOpt('title', 'Quarterly report');
    await t.setOpt('author', 'Haithem');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Title'], 'Quarterly report');
    assert.equal(kv['Author'], 'Haithem');
  } },
  { id: 'pdf-word-count', async run(t) {
    await t.open('pdf-word-count');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.ok(Number((await t.kv())['Words']) > 0);
  } },
  { id: 'pdf-to-markdown', async run(t) {
    await t.open('pdf-to-markdown');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.match(await t.text(), /<!-- page 1 -->/);
    assert.match((await t.downloads())[0].filename, /\.md$/);
  } },
  { id: 'pdf-page-stats', async run(t) {
    await t.open('pdf-page-stats');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Pages']) > 0);
    assert.ok(Number(kv['Words']) > 0);
  } },
  { id: 'pdf-remove-blank-pages', async run(t) {
    await t.open('pdf-remove-blank-pages');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Pages kept']) > 0);
    assert.match((await t.downloads())[0].filename, /-no-blanks\.pdf$/);
  } },

  { id: 'text-truncate-middle', async run(t) {
    await t.open('text-truncate-middle');
    await t.type('[data-input]', 'aaaaaaaaaaaaaaaaaaaaaaaaa');
    await t.setOpt('max', 10);
    await t.run();
    const out = (await t.text()).trim();
    assert.equal(out.length, 10);
    assert.match(out, /^aaaaa…aaaa$/);
    assert.equal((await t.kv())['Lines shortened'], '1');
  } },
  { id: 'remove-non-ascii', async run(t) {
    await t.open('remove-non-ascii');
    await t.type('[data-input]', 'café');
    await t.run();
    assert.equal((await t.text()).trim(), 'caf');
    assert.equal((await t.kv())['Characters removed'], '1');
  } },
  { id: 'extract-numbers-only', async run(t) {
    await t.open('extract-numbers-only');
    await t.type('[data-input]', 'Order 3 costs 12.50');
    await t.run();
    assert.deepEqual(await lines(t), ['3', '12.50']);
  } },
  { id: 'strip-numbers', async run(t) {
    await t.open('strip-numbers');
    await t.type('[data-input]', 'a1 b2');
    await t.run();
    assert.equal((await t.text()).trim(), 'a b');
  } },
  { id: 'lines-with-word', async run(t) {
    await t.open('lines-with-word');
    await t.setValue('[data-input]', 'keep this\ndrop that');
    await t.setOpt('word', 'keep');
    await t.run();
    assert.equal((await t.text()).trim(), 'keep this');
  } },
  { id: 'lines-without-word', async run(t) {
    await t.open('lines-without-word');
    await t.setValue('[data-input]', 'keep this\ndrop that');
    await t.setOpt('word', 'drop');
    await t.run();
    assert.equal((await t.text()).trim(), 'keep this');
  } },
  { id: 'text-mirror', async run(t) {
    await t.open('text-mirror');
    await t.type('[data-input]', 'abc');
    await t.run();
    assert.equal((await t.text()).trim(), 'cba');
  } },
  { id: 'text-join-with', async run(t) {
    await t.open('text-join-with');
    await t.setValue('[data-input]', 'Ali\nSara');
    await t.setOpt('sep', ' | ');
    await t.run();
    assert.equal((await t.text()).trim(), 'Ali | Sara');
  } },
  { id: 'text-first-words', async run(t) {
    await t.open('text-first-words');
    await t.type('[data-input]', 'one two three');
    await t.setOpt('n', 2);
    await t.run();
    assert.equal((await t.text()).trim(), 'one two');
  } },
  { id: 'text-last-words', async run(t) {
    await t.open('text-last-words');
    await t.type('[data-input]', 'one two three');
    await t.setOpt('n', 2);
    await t.run();
    assert.equal((await t.text()).trim(), 'two three');
  } },
  { id: 'text-bullet-list', async run(t) {
    await t.open('text-bullet-list');
    await t.type('[data-input]', 'milk');
    await t.run();
    assert.equal((await t.text()).trim(), '- milk');
  } },
  { id: 'text-numbered-list', async run(t) {
    await t.open('text-numbered-list');
    await t.setValue('[data-input]', 'first\nsecond');
    await t.run();
    assert.deepEqual(await lines(t), ['1. first', '2. second']);
  } },
  { id: 'text-blockquote', async run(t) {
    await t.open('text-blockquote');
    await t.type('[data-input]', 'quoted');
    await t.run();
    assert.equal((await t.text()).trim(), '> quoted');
  } },

  { id: 'json-array-sum', async run(t) {
    await t.open('json-array-sum');
    await t.type('[data-input]', '[1, 2, 3.5]');
    await t.run();
    assert.equal((await t.text()).trim(), '6.5');
    assert.equal((await t.kv())['Numbers'], '3');
  } },
  { id: 'json-type-count', async run(t) {
    await t.open('json-type-count');
    await t.type('[data-input]', '{"a": 1, "b": "x"}');
    await t.run();
    const out = await t.text();
    assert.match(out, /number\s+1/);
    assert.match(out, /string\s+1/);
  } },
  { id: 'json-to-html-list', async run(t) {
    await t.open('json-to-html-list');
    await t.type('[data-input]', '{"a": 1}');
    await t.run();
    const out = await t.text();
    assert.ok(out.startsWith('<ul>'));
    assert.match(out, /<li><b>a<\/b>: 1<\/li>/);
  } },
  { id: 'csv-head-rows', async run(t) {
    await t.open('csv-head-rows');
    await t.setValue('[data-input]', 'a,b\n1,2\n3,4\n5,6');
    await t.setOpt('rows', 2);
    await t.run();
    assert.equal((await t.text()).trim(), 'a,b\n1,2\n3,4');
  } },
  { id: 'csv-fill-empty', async run(t) {
    await t.open('csv-fill-empty');
    await t.setValue('[data-input]', 'a,b\n1,\n2,3');
    await t.setOpt('value', 'x');
    await t.run();
    assert.equal((await t.text()).trim(), 'a,b\n1,x\n2,3');
    assert.equal((await t.kv())['Cells filled'], '1');
  } },
  { id: 'csv-strip-spaces', async run(t) {
    await t.open('csv-strip-spaces');
    await t.setValue('[data-input]', 'name , city\n Ali , Cairo ');
    await t.run();
    assert.equal((await t.text()).trim(), 'name,city\nAli,Cairo');
  } },
  { id: 'csv-normalize-headers', async run(t) {
    await t.open('csv-normalize-headers');
    await t.setValue('[data-input]', 'Full Name,E-mail\nAli,a@b.c');
    await t.run();
    assert.equal((await lines(t))[0], 'full_name,e_mail');
    assert.equal((await t.kv())['Headers renamed'], '2');
  } },
  { id: 'jsonl-dedupe', async run(t) {
    await t.open('jsonl-dedupe');
    await t.setValue('[data-input]', '{"id":1}\n{"id":1}\n{"id":2}');
    await t.run();
    assert.equal((await lines(t)).length, 2);
    assert.equal((await t.kv())['Lines after'], '2');
  } },
  { id: 'json-to-js-object', async run(t) {
    await t.open('json-to-js-object');
    await t.type('[data-input]', '{"name": "Ali"}');
    await t.run();
    assert.match(await t.text(), /name: 'Ali'/);
  } },
  { id: 'json-keys-lowercase', async run(t) {
    await t.open('json-keys-lowercase');
    await t.type('[data-input]', '{"A": 1, "B": {"C": 2}}');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { a: 1, b: { c: 2 } });
    assert.equal((await t.kv())['Keys changed'], '3');
  } },
  { id: 'json-merge-arrays', async run(t) {
    await t.open('json-merge-arrays');
    await t.setValue('[data-input]', '[1, 2]\n---\n[3]');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [1, 2, 3]);
  } },

  { id: 'css-class-extract', async run(t) {
    await t.open('css-class-extract');
    await t.type('[data-input]', '.card { color: red } .card-title { }');
    await t.run();
    assert.deepEqual(await lines(t), ['card', 'card-title']);
  } },
  { id: 'css-important-count', async run(t) {
    await t.open('css-important-count');
    await t.type('[data-input]', '.a { color: red !important; }\n.b { margin: 0 !important; }');
    await t.run();
    assert.equal((await t.kv())['!important uses'], '2');
  } },
  { id: 'regex-flags-describe', async run(t) {
    await t.open('regex-flags-describe');
    await t.type('[data-input]', 'gi');
    await t.run();
    assert.equal((await lines(t)).length, 2);
    assert.equal((await t.kv())['Flags'], '2');
  } },
  { id: 'base64-mime', async run(t) {
    await t.open('base64-mime');
    await t.type('[data-input]', 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
    await t.run();
    assert.equal((await t.kv())['Type'], 'image/png');
    assert.ok(Number((await t.kv())['Bytes']) > 0);
  } },
  { id: 'mime-to-ext', async run(t) {
    await t.open('mime-to-ext');
    await t.type('[data-input]', 'image/webp');
    await t.run();
    assert.equal((await t.text()).trim(), 'webp');
  } },
  { id: 'git-remote-parse', async run(t) {
    await t.open('git-remote-parse');
    await t.type('[data-input]', 'git@github.com:Saferico/toolhive.git');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Host'], 'github.com');
    assert.equal(kv['Owner'], 'Saferico');
    assert.equal(kv['Repository'], 'toolhive');
  } },
  { id: 'docker-image-tag', async run(t) {
    await t.open('docker-image-tag');
    await t.type('[data-input]', 'ghcr.io/owner/app:1.2.3');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Registry'], 'ghcr.io');
    assert.equal(kv['Repository'], 'owner/app');
    assert.equal(kv['Tag'], '1.2.3');
  } },
  { id: 'semver-to-npm-range', async run(t) {
    await t.open('semver-to-npm-range');
    await t.type('[data-input]', '1.4.2');
    await t.run();
    assert.equal((await t.kv())['Caret (same major)'], '^1.4.2');
  } },
  { id: 'ipv4-to-binary', async run(t) {
    await t.open('ipv4-to-binary');
    await t.type('[data-input]', '192.168.1.10');
    await t.run();
    assert.equal((await t.kv())['Binary'], '11000000.10101000.00000001.00001010');
    assert.equal((await t.kv())['As a number'], '3232235786');
  } },
  { id: 'unicode-code-point', async run(t) {
    await t.open('unicode-code-point');
    await t.type('[data-input]', 'a');
    await t.run();
    assert.match(await t.text(), /U\+0061/);
  } },
  { id: 'sql-where-build', async run(t) {
    await t.open('sql-where-build');
    await t.setValue('[data-input]', 'status=open\nage=30');
    await t.run();
    assert.equal((await t.text()).trim(), "WHERE status = 'open'\n  AND age = 30");
  } },
  { id: 'hostname-validate', async run(t) {
    await t.open('hostname-validate');
    await t.type('[data-input]', 'api.example.co.uk');
    await t.run();
    assert.equal((await t.text()).trim(), 'Yes');
    await t.type('[data-input]', 'bad_host!');
    await t.run();
    assert.match(await t.text(), /^No:/);
  } },

  { id: 'prime-count', async run(t) {
    await t.open('prime-count');
    await t.type('[data-input]', '100');
    await t.run();
    assert.equal((await t.text()).trim(), '25');
  } },
  { id: 'divisors-count', async run(t) {
    await t.open('divisors-count');
    await t.type('[data-input]', '36');
    await t.run();
    assert.equal((await t.kv())['Divisors'], '9');
  } },
  { id: 'sum-range', async run(t) {
    await t.open('sum-range');
    await t.type('[data-input]', '1 100');
    await t.run();
    assert.equal((await t.text()).trim(), '5050');
  } },
  { id: 'average-speed', async run(t) {
    await t.open('average-speed');
    await t.type('[data-input]', '120 2');
    await t.run();
    assert.equal((await t.text()).trim(), '60');
  } },
  { id: 'pace-calculator', async run(t) {
    await t.open('pace-calculator');
    await t.type('[data-input]', '10 50');
    await t.run();
    assert.equal((await t.text()).trim(), '5:00');
  } },
  { id: 'water-intake', async run(t) {
    await t.open('water-intake');
    await t.type('[data-input]', '75');
    await t.run();
    assert.equal((await t.text()).trim(), '2.48');
  } },
  { id: 'heart-rate-zones', async run(t) {
    await t.open('heart-rate-zones');
    await t.type('[data-input]', '34');
    await t.run();
    assert.equal((await t.kv())['Max heart rate'], '186');
  } },
  { id: 'rule-of-72', async run(t) {
    await t.open('rule-of-72');
    await t.type('[data-input]', '8');
    await t.run();
    assert.equal((await t.text()).trim(), '9');
  } },
  { id: 'present-value', async run(t) {
    await t.open('present-value');
    await t.type('[data-input]', '10000');
    await t.run();
    const pv = Number((await t.text()).trim());
    assert.ok(Math.abs(pv - 6139.13) < 0.05, `got ${pv}`);
  } },
  { id: 'future-value', async run(t) {
    await t.open('future-value');
    await t.type('[data-input]', '10000');
    await t.run();
    const fv = Number((await t.text()).trim());
    assert.ok(Math.abs(fv - 16288.95) < 0.05, `got ${fv}`);
  } },
  { id: 'loan-extra-payment', async run(t) {
    await t.open('loan-extra-payment');
    await t.type('[data-input]', '200000');
    await t.run();
    assert.ok(Number((await t.text()).trim()) > 0);
    assert.ok(Number((await t.kv())['Interest saved']) > 0);
  } },
  { id: 'step-calories', async run(t) {
    await t.open('step-calories');
    await t.type('[data-input]', '10000');
    await t.run();
    assert.equal((await t.text()).trim(), '480');
  } },

  { id: 'date-quarter-end', async run(t) {
    await t.open('date-quarter-end');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Quarter'], 'Q4 2026');
    assert.equal(kv['Quarter ends'], '2026-12-31');
    assert.equal(kv['Days left in it'], '16');
  } },
  { id: 'date-month-name', async run(t) {
    await t.open('date-month-name');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    assert.equal((await t.text()).trim(), 'December');
    assert.equal((await t.kv())['Day of the year'], '349');
  } },
  { id: 'date-is-weekend', async run(t) {
    await t.open('date-is-weekend');
    await t.type('[data-input]', '2026-12-19');
    await t.run();
    assert.equal((await t.text()).trim(), 'Yes, it is a weekend');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    assert.equal((await t.text()).trim(), 'No, it is a working day');
  } },
  { id: 'date-age-in-months', async run(t) {
    await t.open('date-age-in-months');
    await t.setValue('[data-input]', '1992-10-01\n2026-12-15');
    await t.run();
    assert.equal((await t.kv())['Months'], '410');
  } },
  { id: 'date-first-last-day', async run(t) {
    await t.open('date-first-last-day');
    await t.type('[data-input]', '2026-02-10');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['First day'], '2026-02-01');
    assert.equal(kv['Last day'], '2026-02-28');
    assert.equal(kv['Days in the month'], '28');
  } },
  { id: 'date-same-week', async run(t) {
    await t.open('date-same-week');
    await t.setValue('[data-input]', '2026-12-15\n2026-12-18');
    await t.run();
    assert.equal((await t.text()).trim(), 'Yes, same week');
  } },
  { id: 'date-days-left-in-year', async run(t) {
    await t.open('date-days-left-in-year');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    assert.equal((await t.text()).trim(), '16');
  } },

  { id: 'kelvin-to-celsius', async run(t) {
    await t.open('kelvin-to-celsius');
    await t.type('[data-input]', '298.15');
    await t.run();
    assert.equal((await t.text()).trim(), '25');
  } },
  { id: 'kg-to-stone', async run(t) {
    await t.open('kg-to-stone');
    await t.type('[data-input]', '70');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 11.0231) < 0.001);
  } },
  { id: 'mbps-to-mbs', async run(t) {
    await t.open('mbps-to-mbs');
    await t.type('[data-input]', '100');
    await t.run();
    assert.equal((await t.text()).trim(), '12.5');
  } },
  { id: 'kw-to-hp', async run(t) {
    await t.open('kw-to-hp');
    await t.type('[data-input]', '100');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 134.1) < 0.05);
  } },
  { id: 'psi-to-bar', async run(t) {
    await t.open('psi-to-bar');
    await t.type('[data-input]', '32');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 2.2063) < 0.001);
  } },
  { id: 'miles-to-nautical', async run(t) {
    await t.open('miles-to-nautical');
    await t.type('[data-input]', '100');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 86.8976) < 0.01);
  } },

  { id: 'url-path-join', async run(t) {
    await t.open('url-path-join');
    await t.type('[data-input]', 'https://example.com/blog');
    await t.setOpt('path', '/2026/post');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/blog/2026/post');
  } },
  { id: 'url-strip-fragment', async run(t) {
    await t.open('url-strip-fragment');
    await t.type('[data-input]', 'https://example.com/a#x');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/a');
    assert.equal((await t.kv())['Fragment removed'], '#x');
  } },
  { id: 'url-domain-extract', async run(t) {
    await t.open('url-domain-extract');
    await t.setValue('[data-input]', 'https://www.example.com/a\nhttps://x.io/b');
    await t.run();
    assert.deepEqual(await lines(t), ['example.com', 'x.io']);
  } },
  { id: 'slug-from-url', async run(t) {
    await t.open('slug-from-url');
    await t.type('[data-input]', 'https://example.com/Blog/My First Post/');
    await t.run();
    assert.equal((await t.text()).trim(), 'my-first-post');
  } },
  { id: 'canonical-tag', async run(t) {
    await t.open('canonical-tag');
    await t.type('[data-input]', 'https://example.com/p?utm_source=x');
    await t.run();
    assert.match(await t.text(), /<link rel="canonical" href="https:\/\/example\.com\/p">/);
  } },
  { id: 'url-add-trailing-slash', async run(t) {
    await t.open('url-add-trailing-slash');
    await t.type('[data-input]', 'https://example.com/about');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/about/');
  } },

  { id: 'file-insert-lines', async run(t) {
    await t.open('file-insert-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('at', 1);
    await t.setOpt('text', 'INSERTED');
    await t.run();
    assert.equal((await lines(t))[0], 'INSERTED');
  } },
  { id: 'file-remove-lines', async run(t) {
    await t.open('file-remove-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('range', '1');
    await t.run();
    const kv = await t.kv();
    assert.equal((await lines(t)).length, Number(kv['Lines kept']));
    assert.equal(kv['Lines removed'], '1');
  } },
  { id: 'file-number-lines', async run(t) {
    await t.open('file-number-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    assert.match((await lines(t))[0], /^\s*1 {2}/);
  } },
  { id: 'file-append-text', async run(t) {
    await t.open('file-append-text');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('text', 'THE END');
    await t.run();
    const out = await lines(t);
    assert.equal(out.filter(Boolean).pop(), 'THE END');
  } },
  { id: 'file-dedupe-lines', async run(t) {
    await t.open('file-dedupe-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Lines after']) <= Number(kv['Lines before']));
    assert.equal((await lines(t)).length, Number(kv['Lines after']));
  } },
  { id: 'file-sort-lines-file', async run(t) {
    await t.open('file-sort-lines-file');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const out = await lines(t);
    const sorted = [...out].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    assert.deepEqual(out, sorted);
  } },

  { id: 'random-username', async run(t) {
    await t.open('random-username');
    await t.type('[data-input]', '3');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 3);
    out.forEach((l) => assert.match(l, /^[a-z]+\d{2}$/));
  } },
  { id: 'random-slug', async run(t) {
    await t.open('random-slug');
    await t.type('[data-input]', '2');
    await t.run();
    (await lines(t)).forEach((l) => assert.match(l, /^[a-z]+-[a-z]+-\d{3}$/));
  } },
  { id: 'random-sentence', async run(t) {
    await t.open('random-sentence');
    await t.type('[data-input]', '2');
    await t.run();
    const out = (await t.text()).trim();
    assert.match(out, /^[A-Z].*\.$/);
    assert.equal((await t.kv())['Sentences'], '2');
  } },
  { id: 'random-coordinates', async run(t) {
    await t.open('random-coordinates');
    await t.type('[data-input]', '3');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 3);
    out.forEach((l) => assert.match(l, /^-?\d+\.\d{4}, -?\d+\.\d{4}$/));
  } },
  { id: 'random-credit-card', async run(t) {
    await t.open('random-credit-card');
    await t.type('[data-input]', '2');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 2);
    const luhnOk = (num) => {
      let sum = 0;
      num.split('').map(Number).reverse().forEach((d, i) => {
        if (i % 2 === 1) { const x = d * 2; sum += x > 9 ? x - 9 : x; } else sum += d;
      });
      return sum % 10 === 0;
    };
    out.forEach((n) => {
      assert.match(n, /^4242\d{12}$/);
      assert.ok(luhnOk(n), `${n} should pass Luhn`);
    });
  } },
];
