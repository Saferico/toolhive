/* tests/specs/part35.mjs — the last fifty-three: text, data, code, maths, dates, units, web, files, generators, images, colour. */
import assert from 'node:assert/strict';

const lines = async (t) => (await t.text()).split('\n');
const convSpec = (id, input, expected, tol = 1e-4) => ({
  id,
  async run(t) {
    await t.open(id);
    await t.type('[data-input]', input);
    await t.run();
    const got = Number((await t.text()).trim());
    assert.ok(Math.abs(got - expected) < tol, `${id}: got ${got}, wanted ${expected}`);
  },
});

export const specs = [
  { id: 'text-shortest-line', async run(t) {
    await t.open('text-shortest-line');
    await t.setValue('[data-input]', 'long line here\nab');
    await t.run();
    assert.equal((await t.text()).trim(), 'ab');
    assert.equal((await t.kv())['Its length'], '2');
  } },
  { id: 'text-replace-tabs', async run(t) {
    await t.open('text-replace-tabs');
    await t.type('[data-input]', 'a\tb');
    await t.setOpt('width', 2);
    await t.run();
    assert.equal((await t.text()).trim(), 'a  b');
    assert.equal((await t.kv())['Tabs replaced'], '1');
  } },
  { id: 'text-quote-csv', async run(t) {
    await t.open('text-quote-csv');
    await t.setValue('[data-input]', 'plain\nan item, with comma');
    await t.run();
    assert.equal((await t.text()).trim(), 'plain, "an item, with comma"');
  } },
  { id: 'text-unwrap-paragraphs', async run(t) {
    await t.open('text-unwrap-paragraphs');
    await t.setValue('[data-input]', 'a\nb\n\nc');
    await t.run();
    assert.equal((await t.text()).trim(), 'a b\n\nc');
  } },
  { id: 'text-split-csv-row', async run(t) {
    await t.open('text-split-csv-row');
    await t.type('[data-input]', 'Ali,"Cairo, EG",30');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 3);
    assert.equal(out[1], 'Cairo, EG');
  } },
  { id: 'text-remove-links', async run(t) {
    await t.open('text-remove-links');
    await t.type('[data-input]', 'see https://example.com now');
    await t.run();
    assert.equal((await t.text()).trim(), 'see now');
  } },
  { id: 'text-markdown-checkboxes', async run(t) {
    await t.open('text-markdown-checkboxes');
    await t.type('[data-input]', '- milk');
    await t.run();
    assert.equal((await t.text()).trim(), '- [ ] milk');
    await t.setOpt('style', 'done');
    await t.run();
    assert.equal((await t.text()).trim(), '- [x] milk');
  } },
  { id: 'text-line-ending-count', async run(t) {
    await t.open('text-line-ending-count');
    await t.setValue('[data-input]', 'a\nb\r\nc');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Line feeds (LF)'], '2');
    assert.equal(kv['Windows breaks (CRLF)'], '0');
    assert.match(kv['Mixed'], /^No/);
  } },

  { id: 'json-depth', async run(t) {
    await t.open('json-depth');
    await t.type('[data-input]', '{"a": {"b": [1]}}');
    await t.run();
    assert.equal((await t.kv())['Deepest level'], '4');
  } },
  { id: 'json-array-join-keys', async run(t) {
    await t.open('json-array-join-keys');
    await t.type('[data-input]', '{"a": "x", "b": "y"}');
    await t.setOpt('sep', '&');
    await t.run();
    assert.deepEqual(await lines(t), ['a&x', 'b&y']);
  } },
  { id: 'json-to-array-of-arrays', async run(t) {
    await t.open('json-to-array-of-arrays');
    await t.type('[data-input]', '[{"a":1,"b":2},{"a":3,"b":4}]');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [['a', 'b'], [1, 2], [3, 4]]);
  } },
  { id: 'csv-row-numbers', async run(t) {
    await t.open('csv-row-numbers');
    await t.setValue('[data-input]', 'name\nAli\nSara');
    await t.run();
    assert.equal((await t.text()).trim(), 'row,name\n1,Ali\n2,Sara');
  } },
  { id: 'csv-reorder-columns', async run(t) {
    await t.open('csv-reorder-columns');
    await t.setValue('[data-input]', 'name,city,note\nAli,Cairo,x');
    await t.setOpt('order', '3,1');
    await t.run();
    assert.equal((await t.text()).trim(), 'note,name\nx,Ali');
  } },
  { id: 'csv-to-json-arrays', async run(t) {
    await t.open('csv-to-json-arrays');
    await t.setValue('[data-input]', 'name,city\nAli,Cairo');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [['Ali', 'Cairo']]);
  } },
  { id: 'csv-to-json-objects', async run(t) {
    await t.open('csv-to-json-objects');
    await t.setValue('[data-input]', 'id,name\n1,Ali');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [{ id: 1, name: 'Ali' }]);
  } },

  { id: 'html-input-types', async run(t) {
    await t.open('html-input-types');
    await t.type('[data-input]', '<input type="email"><input type="text">');
    await t.run();
    assert.equal((await t.kv())['Inputs'], '2');
    assert.match(await t.text(), /email\s+1/);
  } },
  { id: 'html-script-srcs', async run(t) {
    await t.open('html-script-srcs');
    await t.type('[data-input]', '<script src="/app.js"></script>');
    await t.run();
    assert.equal((await t.text()).trim(), '/app.js');
  } },
  { id: 'html-link-hrefs', async run(t) {
    await t.open('html-link-hrefs');
    await t.type('[data-input]', '<link rel="stylesheet" href="/a.css">');
    await t.run();
    assert.equal((await t.text()).trim(), '/a.css');
  } },
  { id: 'html-meta-robots', async run(t) {
    await t.open('html-meta-robots');
    await t.type('[data-input]', '<meta name="robots" content="noindex, nofollow">');
    await t.run();
    assert.equal((await t.text()).trim(), 'noindex, nofollow');
    assert.equal((await t.kv())['Directives'], '2');
  } },
  { id: 'js-imports-list', async run(t) {
    await t.open('js-imports-list');
    await t.setValue('[data-input]', "import x from './x.js';\nimport { a } from 'lib';");
    await t.run();
    assert.deepEqual(await lines(t), ['./x.js', 'lib']);
  } },
  { id: 'sql-insert-build', async run(t) {
    await t.open('sql-insert-build');
    await t.setValue('[data-input]', 'id=1\nname=Ali');
    await t.setOpt('table', 'people');
    await t.run();
    assert.equal((await t.text()).trim(), "INSERT INTO people (id, name)\nVALUES (1, 'Ali');");
  } },
  { id: 'sql-update-build', async run(t) {
    await t.open('sql-update-build');
    await t.type('[data-input]', 'name=Ali');
    await t.setOpt('table', 'people');
    await t.run();
    assert.equal((await t.text()).trim(), "UPDATE people\nSET name = 'Ali'\nWHERE id = 1;");
  } },
  { id: 'base64-padding-fix', async run(t) {
    await t.open('base64-padding-fix');
    await t.type('[data-input]', 'SGVsbG8');
    await t.run();
    assert.equal((await t.text()).trim(), 'SGVsbG8=');
    assert.equal((await t.kv())['Padding added'], '1');
  } },
  { id: 'http-header-value', async run(t) {
    await t.open('http-header-value');
    await t.setValue('[data-input]', 'Content-Type: text/html\nCache-Control: no-store');
    await t.setOpt('name', 'content-type');
    await t.run();
    assert.equal((await t.text()).trim(), 'text/html');
    assert.equal((await t.kv())['Headers'], '2');
  } },
  { id: 'git-branch-name', async run(t) {
    await t.open('git-branch-name');
    await t.type('[data-input]', 'Add login page!');
    await t.run();
    assert.equal((await t.text()).trim(), 'feat/add-login-page');
  } },

  { id: 'mean-absolute-deviation', async run(t) {
    await t.open('mean-absolute-deviation');
    await t.type('[data-input]', '1 2 3 4');
    await t.run();
    assert.equal((await t.text()).trim(), '1');
  } },
  { id: 'geometric-mean', async run(t) {
    await t.open('geometric-mean');
    await t.type('[data-input]', '2 8');
    await t.run();
    assert.equal((await t.text()).trim(), '4');
  } },
  { id: 'harmonic-mean', async run(t) {
    await t.open('harmonic-mean');
    await t.type('[data-input]', '40 60');
    await t.run();
    assert.equal((await t.text()).trim(), '48');
  } },
  { id: 'mean-vs-median', async run(t) {
    await t.open('mean-vs-median');
    await t.type('[data-input]', '1 2 3 100');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Mean'], '26.5');
    assert.equal(kv['Median'], '2.5');
  } },
  { id: 'percentage-points', async run(t) {
    await t.open('percentage-points');
    await t.type('[data-input]', '12 15');
    await t.run();
    assert.equal((await t.text()).trim(), '3');
    assert.equal((await t.kv())['Relative change (%)'], '25');
  } },
  { id: 'time-add-minutes', async run(t) {
    await t.open('time-add-minutes');
    await t.type('[data-input]', '09:30');
    await t.setOpt('minutes', 45);
    await t.run();
    assert.equal((await t.text()).trim(), '10:15');
    await t.setOpt('minutes', 1440);
    await t.run();
    assert.equal((await t.text()).trim(), '09:30');
    assert.equal((await t.kv())['Days later'], '1');
  } },
  { id: 'angle-normalize', async run(t) {
    await t.open('angle-normalize');
    await t.type('[data-input]', '400');
    await t.run();
    assert.equal((await t.text()).trim(), '40');
    assert.equal((await t.kv())['Between -180 and 180'], '40');
  } },
  { id: 'bearing-between-points', async run(t) {
    await t.open('bearing-between-points');
    await t.setValue('[data-input]', '31.2 29.9\n30.0 31.2');
    await t.run();
    const bearing = Number((await t.text()).trim());
    assert.ok(bearing >= 0 && bearing < 360, `bearing ${bearing}`);
    assert.ok(Number((await t.kv())['Distance (km)']) > 0);
  } },
  { id: 'rectangular-to-polar', async run(t) {
    await t.open('rectangular-to-polar');
    await t.type('[data-input]', '3 4');
    await t.run();
    assert.equal((await t.text()).trim(), '5, 53.13');
  } },
  { id: 'polar-to-rectangular', async run(t) {
    await t.open('polar-to-rectangular');
    await t.type('[data-input]', '5 53.13');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['x'], '3');
    assert.equal(kv['y'], '4');
  } },

  { id: 'weekday-count', async run(t) {
    await t.open('weekday-count');
    await t.setValue('[data-input]', '2026-12-01\n2026-12-31');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Monday'], '4');
    assert.equal(kv['Tuesday'], '5');
  } },
  { id: 'next-leap-day', async run(t) {
    await t.open('next-leap-day');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    assert.equal((await t.text()).trim(), '2028-02-29');
    assert.equal((await t.kv())['In the year'], '2028');
  } },
  { id: 'date-month-ends', async run(t) {
    await t.open('date-month-ends');
    await t.type('[data-input]', '2026');
    await t.run();
    assert.equal((await lines(t)).length, 12);
    assert.equal((await t.kv())['February has'], '28');
  } },

  convSpec('sqkm-to-sqmi', '100', 38.6101, 0.01),
  convSpec('hectares-to-sqkm', '250', 2.5),
  convSpec('mph-to-mps', '60', 26.8224, 0.001),
  convSpec('tbsp-to-ml', '2', 29.57353, 0.001),
  convSpec('cups-to-litres', '4', 0.946353, 0.001),

  { id: 'url-query-sort', async run(t) {
    await t.open('url-query-sort');
    await t.type('[data-input]', 'https://example.com/?b=2&a=1');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/?a=1&b=2');
  } },
  { id: 'url-encode-all', async run(t) {
    await t.open('url-encode-all');
    await t.type('[data-input]', 'https://example.com/a b');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/a%20b');
  } },
  { id: 'meta-refresh-parse', async run(t) {
    await t.open('meta-refresh-parse');
    await t.type('[data-input]', '<meta http-equiv="refresh" content="5; url=/next">');
    await t.run();
    assert.equal((await t.text()).trim(), '/next');
    assert.equal((await t.kv())['Delay (seconds)'], '5');
  } },
  { id: 'canonical-from-title', async run(t) {
    await t.open('canonical-from-title');
    await t.setValue('[data-input]', 'https://example.com/blog/\nMy First Post');
    await t.run();
    assert.match(await t.text(), /href="https:\/\/example\.com\/blog\/my-first-post"/);
  } },

  { id: 'file-split-every-n-bytes', async run(t) {
    await t.open('file-split-every-n-bytes');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('bytes', 20);
    await t.run();
    assert.ok((await t.downloads()).length > 1);
    assert.match(await t.text(), /part1/);
  } },
  { id: 'file-join-lines', async run(t) {
    await t.open('file-join-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('sep', ' | ');
    await t.run();
    const body = (await t.text()).trim();
    assert.ok(!body.includes('\n'));
    assert.ok(Number((await t.kv())['Lines']) > 0);
  } },
  { id: 'file-tab-to-space', async run(t) {
    await t.open('file-tab-to-space');
    await t.upload('[data-input="file"]', 'tabs.txt');
    await t.setOpt('width', 2);
    await t.run();
    assert.equal((await t.kv())['Tabs replaced'], '4');
    assert.ok(!(await t.text()).includes('\t'));
  } },

  { id: 'random-memorable-password', async run(t) {
    await t.open('random-memorable-password');
    await t.type('[data-input]', '2');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 2);
    out.forEach((l) => assert.match(l, /^[a-z]+-[a-z]+-[a-z]+-\d{2}$/));
  } },

  { id: 'image-feather-edges', async run(t) {
    await t.open('image-feather-edges');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const [c] = await t.canvases();
    assert.ok(c && c.w > 0);
    assert.equal((await t.downloads()).length, 1);
  } },

  { id: 'colour-names-list', async run(t) {
    await t.open('colour-names-list');
    await t.type('[data-input]', 'blue');
    await t.run();
    const out = await lines(t);
    assert.ok(out.length >= 4);
    out.forEach((l) => assert.match(l, /blue/i));
    assert.equal((await t.kv())['Colours'], String(out.length));
  } },
];

