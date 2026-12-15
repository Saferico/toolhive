/* tests/specs/part30.mjs — zones and durations, head tags, file sets, dice, image work, PDF pages. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

async function uploadMany(t, names) {
  const input = await t.page.$('[data-input="file"]');
  await input.uploadFile(...names.map((n) => `${process.cwd()}/tests/fixtures/${n}`));
  await t.page.waitForFunction((n) => {
    const el = document.querySelector('[data-input="file"]');
    return el && el.files && el.files.length === n;
  }, {}, names.length);
}

export const specs = [
  { id: 'timezone-offsets', async run(t) {
    await t.open('timezone-offsets');
    await t.type('[data-input]', '2026-12-15 12:00');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /Cairo/);
    assert.match(txt, /New York/);
    assert.equal((await t.kv())['Zones'], '16');
  } },

  { id: 'duration-between', async run(t) {
    await t.open('duration-between');
    await t.setValue('[data-input]', '2026-01-05 09:00\n2026-03-08 17:30');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Days'], '62');
    assert.equal(kv['Hours'], '8');
    assert.ok(Number(kv['Working days']) > 40);
  } },

  { id: 'date-truncate', async run(t) {
    await t.open('date-truncate');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    assert.equal((await t.text()).trim(), '2026-12-14');
    await t.setOpt('what', 'quarter');
    await t.run();
    assert.equal((await t.text()).trim(), '2026-10-01');
  } },

  { id: 'date-to-words', async run(t) {
    await t.open('date-to-words');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    assert.equal((await t.text()).trim(), 'Tuesday, 15 December 2026');
    assert.equal((await t.kv())['Short form'], '15 Dec 2026');
  } },

  { id: 'date-validate', async run(t) {
    await t.open('date-validate');
    await t.type('[data-input]', '2026-02-30');
    await t.run();
    assert.match((await t.kv())['A real date'], /Not a real date/);
    await t.type('[data-input]', '15/12/2026');
    const status = await t.run();
    assert.match(status.text, /A real date/);
    assert.equal((await t.kv())['Days left in the month'], '16');
  } },

  { id: 'sort-dates', async run(t) {
    await t.open('sort-dates');
    await t.setValue('[data-input]', '2026-12-15\n2025-01-02\n15/03/2026');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['2025-01-02', '15/03/2026', '2026-12-15']);
  } },

  { id: 'date-range-list', async run(t) {
    await t.open('date-range-list');
    await t.type('[data-input]', '2026-12-01..2026-12-05');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    await t.setOpt('weekdays', true);
    await t.type('[data-input]', '2026-12-01..2026-12-07');
    await t.run();
    assert.equal((await t.kv())['Dates'], '5');
  } },

  { id: 'leap-years', async run(t) {
    await t.open('leap-years');
    await t.type('[data-input]', '2024');
    await t.run();
    assert.equal((await t.kv())['Leap'], 'Leap');
    assert.equal((await t.kv())['Next leap year'], '2024');
    await t.type('[data-input]', '1900');
    await t.run();
    assert.equal((await t.kv())['Leap'], 'Not leap');
    assert.equal((await t.kv())['Next leap year'], '1904');
  } },

  { id: 'json-ld-breadcrumb', async run(t) {
    await t.open('json-ld-breadcrumb');
    await t.setValue('[data-input]', 'Home https://example.com/\nGuides https://example.com/guides');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /"@type": "BreadcrumbList"/);
    assert.match(txt, /"position": 2/);
    assert.equal((await t.kv())['Crumbs'], '2');
  } },

  { id: 'json-ld-product', async run(t) {
    await t.open('json-ld-product');
    await t.type('[data-input]', 'Canvas tote');
    await t.setOpt('price', 19.99);
    await t.setOpt('currency', 'egp');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /"@type": "Product"/);
    assert.match(txt, /"price": "19.99"/);
    assert.match(txt, /"priceCurrency": "EGP"/);
  } },

  { id: 'json-ld-person', async run(t) {
    await t.open('json-ld-person');
    await t.type('[data-input]', 'Haithem Ragab');
    await t.setOpt('job', 'Founder');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /"@type": "Person"/);
    assert.match(txt, /"jobTitle": "Founder"/);
  } },

  { id: 'og-tags', async run(t) {
    await t.open('og-tags');
    await t.type('[data-input]', 'Water filters');
    await t.setOpt('description', 'How to pick one');
    await t.setOpt('url', 'https://example.com/filters');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /<meta property="og:title" content="Water filters">/);
    assert.match(txt, /og:url/);
    assert.equal((await t.kv())['Tags'], '4');
  } },

  { id: 'twitter-tags', async run(t) {
    await t.open('twitter-tags');
    await t.type('[data-input]', 'Water filters');
    await t.setOpt('description', 'How to pick one');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /twitter:card" content="summary_large_image"/);
    assert.match(txt, /twitter:title/);
  } },

  { id: 'nginx-redirects', async run(t) {
    await t.open('nginx-redirects');
    await t.setValue('[data-input]', '/old /new\n/docs https://example.com/guides');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /location = \/old \{ return 301 \/new; \}/);
    assert.equal((await t.kv())['Rules'], '2');
    await t.setOpt('status', 'temporary');
    await t.run();
    assert.match(await t.text(), /return 302/);
  } },

  { id: 'security-headers', async run(t) {
    await t.open('security-headers');
    await t.type('[data-input]', '');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /Strict-Transport-Security: max-age=63072000/);
    assert.match(txt, /X-Frame-Options: DENY/);
    assert.match(txt, /Permissions-Policy/);
  } },

  { id: 'web-manifest', async run(t) {
    await t.open('web-manifest');
    await t.type('[data-input]', 'Toolhive');
    await t.run();
    const manifest = JSON.parse(await t.text());
    assert.equal(manifest.name, 'Toolhive');
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.icons.length, 2);
  } },

  { id: 'text-files-compare', async run(t) {
    await t.open('text-files-compare');
    await uploadMany(t, ['join-a.txt', 'join-b.txt']);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Lines changed'], '4');
    const txt = await t.text();
    assert.match(txt, /- alpha/);
    assert.match(txt, /\+ gamma/);
  } },

  { id: 'file-text-stats', async run(t) {
    await t.open('file-text-stats');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Lines']) >= 2);
    assert.ok(Number(kv['Words']) >= 4);
    assert.match(kv['Bytes'], /B$/);
  } },

  { id: 'csv-files-merge', async run(t) {
    await t.open('csv-files-merge');
    await uploadMany(t, ['data.csv', 'data.csv']);
    await t.run();
    assert.equal((await t.kv())['Files'], '2');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'merged.csv');
  } },

  { id: 'file-to-base64', async run(t) {
    await t.open('file-to-base64');
    await t.upload('[data-input="file"]', 'join-a.txt');
    await t.run();
    const txt = (await t.text()).trim();
    assert.match(txt, /^YWxwaGE/);
    assert.equal(Buffer.from(txt, 'base64').toString('utf8'), 'alpha\nbeta\n');
  } },

  { id: 'base64-to-file', async run(t) {
    await t.open('base64-to-file');
    await t.type('[data-input]', 'aGVsbG8=');
    await t.run();
    assert.equal((await t.kv())['Bytes'], '5 B');
    const dl = await t.downloads();
    assert.equal(dl[0].bytes.toString('utf8'), 'hello');
  } },

  { id: 'text-files-dedupe', async run(t) {
    await t.open('text-files-dedupe');
    await uploadMany(t, ['join-a.txt', 'join-b.txt']);
    await t.run();
    assert.equal((await t.kv())['Lines kept'], '4');
    assert.deepEqual((await t.text()).split('\n'), ['alpha', 'beta', 'gamma', 'delta']);
  } },

  { id: 'dice-notation', async run(t) {
    await t.open('dice-notation');
    await t.type('[data-input]', '2d6+3');
    await t.run();
    assert.match(await t.text(), /^\d+ \+ \d+ \+ 3 = \d+$/);
    const total = Number((await t.text()).split('= ')[1]);
    assert.ok(total >= 5 && total <= 15);
    await t.type('[data-input]', 'x2d6');
    await mustFail(t, /dice notation/);
  } },

  { id: 'weighted-pick', async run(t) {
    await t.open('weighted-pick');
    await t.setValue('[data-input]', 'ali 3\nsara 1');
    await t.run();
    assert.match((await t.text()).trim(), /^(ali|sara)$/);
    await t.setOpt('count', 2);
    await t.run();
    assert.equal((await t.text()).split('\n').length, 2);
  } },

  { id: 'random-mac', async run(t) {
    await t.open('random-mac');
    await t.type('[data-input]', '3');
    await t.setOpt('prefix', '02:00:5e');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 3);
    lines.forEach((l) => assert.match(l, /^02:00:5e:[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}$/));
  } },

  { id: 'random-user-agent', async run(t) {
    await t.open('random-user-agent');
    await t.type('[data-input]', '2');
    await t.setOpt('kind', 'mobile');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    lines.forEach((l) => assert.match(l, /Mozilla\/5\.0/));
  } },

  { id: 'image-hue-rotate', async run(t) {
    await t.open('image-hue-rotate');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo.png');
    assert.ok(dl[0].bytes.length > 100);
  } },

  { id: 'image-gamma', async run(t) {
    await t.open('image-gamma');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
    assert.ok((await t.downloads())[0].bytes.length > 100);
  } },

  { id: 'image-contrast', async run(t) {
    await t.open('image-contrast');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-temperature', async run(t) {
    await t.open('image-temperature');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-tint', async run(t) {
    await t.open('image-tint');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('colour', '#0f766e');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-glitch', async run(t) {
    await t.open('image-glitch');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-edge-detect', async run(t) {
    await t.open('image-edge-detect');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-emboss', async run(t) {
    await t.open('image-emboss');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-noise', async run(t) {
    await t.open('image-noise');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-opacity', async run(t) {
    await t.open('image-opacity');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('opacity', 40);
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-collage', async run(t) {
    await t.open('image-collage');
    await uploadMany(t, ['photo.png', 'plan-photo.jpg']);
    await t.run();
    const imgs = await t.images();
    assert.equal(imgs.length, 1);
    assert.ok(imgs[0].w > 100 && imgs[0].h > 100);
  } },

  { id: 'image-crop-circle', async run(t) {
    await t.open('image-crop-circle');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const imgs = await t.images();
    assert.equal(imgs.length, 1);
    assert.equal(imgs[0].w, imgs[0].h);
  } },

  { id: 'image-polaroid', async run(t) {
    await t.open('image-polaroid');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-text-overlay', async run(t) {
    await t.open('image-text-overlay');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('text', 'Toolhive');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-square-pad', async run(t) {
    await t.open('image-square-pad');
    await t.upload('[data-input="file"]', 'plan-photo.jpg');
    await t.run();
    const imgs = await t.images();
    assert.equal(imgs[0].w, imgs[0].h);
  } },

  { id: 'image-fit', async run(t) {
    await t.open('image-fit');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('width', 120);
    await t.setOpt('height', 120);
    await t.run();
    const imgs = await t.images();
    assert.ok(imgs[0].w <= 120 && imgs[0].h <= 120);
  } },

  { id: 'image-gradient-overlay', async run(t) {
    await t.open('image-gradient-overlay');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    assert.equal((await t.images()).length, 1);
  } },

  { id: 'image-ascii', async run(t) {
    await t.open('image-ascii');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('width', 40);
    await t.run();
    const txt = await t.text();
    assert.ok(txt.includes('\n'));
    assert.ok(txt.split('\n')[0].length === 40);
  } },

  { id: 'pdf-duplicate-pages', async run(t) {
    await t.open('pdf-duplicate-pages');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.setOpt('pages', '1');
    await t.run();
    const dl = await t.downloads();
    assert.match(dl[0].filename, /-duplicated\.pdf$/);
    assert.ok(dl[0].bytes.length > 100);
  } },

  { id: 'pdf-blank-page', async run(t) {
    await t.open('pdf-blank-page');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.setOpt('after', 0);
    await t.setOpt('count', 2);
    await t.run();
    assert.equal((await t.kv())['How many blank pages'], '2');
    assert.match((await t.downloads())[0].filename, /-blanks\.pdf$/);
  } },

  { id: 'pdf-remove-metadata', async run(t) {
    await t.open('pdf-remove-metadata');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.match((await t.downloads())[0].filename, /-clean\.pdf$/);
  } },

  { id: 'pdf-scale-pages', async run(t) {
    await t.open('pdf-scale-pages');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.setOpt('factor', 2);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Scale factor (1 keeps the size)'], '2');
    assert.match((await t.downloads())[0].filename, /-scaled\.pdf$/);
  } },
];
