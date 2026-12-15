/* tests/specs/part34.mjs — text analysis, data columns, code files, shapes, image looks, units, generators, links, file lines, dates, PDF pages. */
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
  { id: 'text-replace-many', async run(t) {
    await t.open('text-replace-many');
    await t.type('[data-input]', 'a b');
    await t.setOpt('pairs', 'a=1, b=2');
    await t.run();
    assert.equal((await t.text()).trim(), '1 2');
    assert.equal((await t.kv())['Replacements made'], '2');
  } },
  { id: 'text-find-positions', async run(t) {
    await t.open('text-find-positions');
    await t.type('[data-input]', 'one two one');
    await t.setOpt('needle', 'one');
    await t.run();
    assert.equal((await lines(t)).length, 2);
    assert.equal((await t.kv())['Matches'], '2');
  } },
  { id: 'text-limit-words', async run(t) {
    await t.open('text-limit-words');
    await t.type('[data-input]', 'a b c d');
    await t.setOpt('max', 2);
    await t.run();
    assert.equal((await t.text()).trim(), 'a b…');
  } },
  { id: 'text-character-breakdown', async run(t) {
    await t.open('text-character-breakdown');
    await t.type('[data-input]', 'Hi 42!');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Letters'], '2');
    assert.equal(kv['Digits'], '2');
    assert.equal(kv['Spaces'], '1');
    assert.equal(kv['Total'], '6');
  } },
  { id: 'text-column', async run(t) {
    await t.open('text-column');
    await t.setValue('[data-input]', 'Ali 30\nSara 28');
    await t.setOpt('n', 2);
    await t.run();
    assert.deepEqual(await lines(t), ['30', '28']);
  } },
  { id: 'text-anagram-check', async run(t) {
    await t.open('text-anagram-check');
    await t.setValue('[data-input]', 'listen\nsilent');
    await t.run();
    assert.equal((await t.text()).trim(), 'Yes, they use the same letters');
  } },
  { id: 'vowel-count', async run(t) {
    await t.open('vowel-count');
    await t.type('[data-input]', 'abc');
    await t.run();
    assert.equal((await t.kv())['Vowels'], '1');
    assert.equal((await t.kv())['Consonants'], '2');
  } },
  { id: 'hapax-words', async run(t) {
    await t.open('hapax-words');
    await t.type('[data-input]', 'one two two');
    await t.run();
    assert.equal((await t.text()).trim(), 'one');
    assert.equal((await t.kv())['Words used once'], '1');
  } },
  { id: 'doubled-words', async run(t) {
    await t.open('doubled-words');
    await t.type('[data-input]', 'this is is a test');
    await t.run();
    assert.equal((await t.text()).trim(), 'is is');
    assert.equal((await t.kv())['Doubled words'], '1');
  } },
  { id: 'text-to-json-lines', async run(t) {
    await t.open('text-to-json-lines');
    await t.setValue('[data-input]', 'a\nb');
    await t.run();
    assert.deepEqual(await lines(t), ['"a"', '"b"']);
  } },
  { id: 'text-split-by-word', async run(t) {
    await t.open('text-split-by-word');
    await t.type('[data-input]', 'one and two and three');
    await t.setOpt('word', 'and');
    await t.run();
    assert.deepEqual(await lines(t), ['one', 'two', 'three']);
  } },
  { id: 'text-strip-brackets', async run(t) {
    await t.open('text-strip-brackets');
    await t.type('[data-input]', 'a(b)c');
    await t.run();
    assert.equal((await t.text()).trim(), 'abc');
    await t.setOpt('style', 'inside');
    await t.run();
    assert.equal((await t.text()).trim(), 'ac');
  } },
  { id: 'text-wrap-css', async run(t) {
    await t.open('text-wrap-css');
    await t.type('[data-input]', 'anything');
    await t.setOpt('width', 40);
    await t.run();
    assert.match(await t.text(), /max-width: 40ch;/);
  } },
  { id: 'text-sort-by-length-desc', async run(t) {
    await t.open('text-sort-by-length-desc');
    await t.setValue('[data-input]', 'a\naaa\naa');
    await t.run();
    assert.deepEqual(await lines(t), ['aaa', 'aa', 'a']);
  } },
  { id: 'text-group-by-first-letter', async run(t) {
    await t.open('text-group-by-first-letter');
    await t.setValue('[data-input]', 'apple\navocado\nbanana');
    await t.run();
    assert.deepEqual(await lines(t), ['A: apple, avocado', 'B: banana']);
  } },
  { id: 'text-bigram-count', async run(t) {
    await t.open('text-bigram-count');
    await t.type('[data-input]', 'the cat and the cat');
    await t.run();
    assert.match((await lines(t))[0], /^ +2 {2}the cat$/);
  } },
  { id: 'text-trigram-count', async run(t) {
    await t.open('text-trigram-count');
    await t.type('[data-input]', 'a b c a b c');
    await t.run();
    assert.match((await lines(t))[0], /^ +2 {2}a b c$/);
  } },
  { id: 'text-common-prefix', async run(t) {
    await t.open('text-common-prefix');
    await t.setValue('[data-input]', 'report-2024\nreport-2025');
    await t.run();
    assert.equal((await t.text()).trim(), 'report-202');
  } },
  { id: 'text-common-suffix', async run(t) {
    await t.open('text-common-suffix');
    await t.setValue('[data-input]', 'file-1.txt\nfile-2.txt');
    await t.run();
    assert.equal((await t.text()).trim(), '.txt');
  } },
  { id: 'text-levenshtein', async run(t) {
    await t.open('text-levenshtein');
    await t.setValue('[data-input]', 'kitten\nsitting');
    await t.run();
    assert.equal((await t.text()).trim(), '3');
  } },
  { id: 'text-hamming-distance', async run(t) {
    await t.open('text-hamming-distance');
    await t.setValue('[data-input]', 'karolin\nkathrin');
    await t.run();
    assert.equal((await t.text()).trim(), '3');
  } },
  { id: 'text-jaccard', async run(t) {
    await t.open('text-jaccard');
    await t.setValue('[data-input]', 'the cat sat\nthe dog sat');
    await t.run();
    assert.equal((await t.text()).trim(), '0.5');
  } },

  { id: 'csv-value-counts', async run(t) {
    await t.open('csv-value-counts');
    await t.setValue('[data-input]', 'dept,city\neng,cairo\neng,alex\nops,cairo');
    await t.setOpt('col', 'dept');
    await t.run();
    assert.match((await lines(t))[0], /2 {2}eng/);
    assert.equal((await t.kv())['Different values'], '2');
  } },
  { id: 'csv-unique-column', async run(t) {
    await t.open('csv-unique-column');
    await t.setValue('[data-input]', 'dept,city\neng,cairo\nops,alex');
    await t.setOpt('col', 'city');
    await t.run();
    assert.deepEqual(await lines(t), ['alex', 'cairo']);
  } },
  { id: 'csv-duplicate-rows', async run(t) {
    await t.open('csv-duplicate-rows');
    await t.setValue('[data-input]', 'id,name\n1,Ali\n1,Ali\n2,Sara');
    await t.run();
    assert.equal((await t.kv())['Duplicated rows'], '1');
  } },
  { id: 'json-find-value', async run(t) {
    await t.open('json-find-value');
    await t.type('[data-input]', '{"users":[{"name":"Ali"}]}');
    await t.setOpt('needle', 'Ali');
    await t.run();
    assert.equal((await t.text()).trim(), '/users/0/name');
  } },
  { id: 'json-rename-keys', async run(t) {
    await t.open('json-rename-keys');
    await t.type('[data-input]', '{"a": 1}');
    await t.setOpt('pairs', 'a=b');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { b: 1 });
    assert.equal((await t.kv())['Keys renamed'], '1');
  } },
  { id: 'json-remove-keys', async run(t) {
    await t.open('json-remove-keys');
    await t.type('[data-input]', '{"a": 1, "debug": true}');
    await t.setOpt('keys', 'debug');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { a: 1 });
  } },
  { id: 'json-array-columns', async run(t) {
    await t.open('json-array-columns');
    await t.type('[data-input]', '[{"id":1,"name":"a"},{"id":2,"city":"c"}]');
    await t.run();
    assert.equal((await t.kv())['Columns'], '3');
  } },

  { id: 'css-px-to-rem', async run(t) {
    await t.open('css-px-to-rem');
    await t.type('[data-input]', '16');
    await t.run();
    assert.equal((await t.text()).trim(), '1rem');
  } },
  { id: 'uuid-version-detect', async run(t) {
    await t.open('uuid-version-detect');
    await t.type('[data-input]', 'f47ac10b-58cc-4372-a567-0e02b2c3d479');
    await t.run();
    assert.equal((await t.text()).trim(), 'v4');
    assert.equal((await t.kv())['Variant'], 'RFC 4122');
  } },
  { id: 'hash-type-detect', async run(t) {
    await t.open('hash-type-detect');
    await t.type('[data-input]', '5d41402abc4b2a76b9719d911017c592');
    await t.run();
    assert.match(await t.text(), /MD5/);
    assert.equal((await t.kv())['Length'], '32');
  } },
  { id: 'makefile-targets', async run(t) {
    await t.open('makefile-targets');
    await t.setValue('[data-input]', 'build:\n\ttrue\n\ntest:\n\ttrue');
    await t.run();
    assert.deepEqual(await lines(t), ['build', 'test']);
  } },
  { id: 'npm-scripts', async run(t) {
    await t.open('npm-scripts');
    await t.type('[data-input]', '{"scripts": {"dev": "vite", "test": "vitest"}}');
    await t.run();
    assert.equal((await t.kv())['Scripts'], '2');
    assert.match(await t.text(), /dev/);
  } },
  { id: 'html-duplicate-ids', async run(t) {
    await t.open('html-duplicate-ids');
    await t.type('[data-input]', '<div id="a"></div><p id="a"></p>');
    await t.run();
    assert.equal((await t.kv())['Repeated ids'], '1');
  } },
  { id: 'js-strip-comments', async run(t) {
    await t.open('js-strip-comments');
    await t.setValue('[data-input]', 'const a = 1; // note');
    await t.run();
    assert.equal((await t.text()).trim(), 'const a = 1;');
    assert.equal((await t.kv())['Comments removed'], '1');
  } },
  { id: 'html-form-actions', async run(t) {
    await t.open('html-form-actions');
    await t.type('[data-input]', '<form action="/save" method="post">');
    await t.run();
    assert.equal((await t.text()).trim(), 'POST   /save');
  } },
  { id: 'sql-select-build', async run(t) {
    await t.open('sql-select-build');
    await t.type('[data-input]', 'id, name');
    await t.setOpt('table', 'users');
    await t.run();
    assert.equal((await t.text()).trim(), 'SELECT id, name\nFROM users;');
  } },

  { id: 'triangle-type', async run(t) {
    await t.open('triangle-type');
    await t.type('[data-input]', '3 4 5');
    await t.run();
    assert.equal((await t.kv())['By sides'], 'scalene');
    assert.equal((await t.kv())['By angles'], 'right');
  } },
  { id: 'circle-sector', async run(t) {
    await t.open('circle-sector');
    await t.type('[data-input]', '10 45');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 39.27) < 0.01);
  } },
  { id: 'sphere-volume', async run(t) {
    await t.open('sphere-volume');
    await t.type('[data-input]', '5');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 523.6) < 0.01);
  } },
  { id: 'cylinder-volume', async run(t) {
    await t.open('cylinder-volume');
    await t.type('[data-input]', '5 10');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 785.4) < 0.01);
  } },
  { id: 'cone-volume', async run(t) {
    await t.open('cone-volume');
    await t.type('[data-input]', '5 10');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 261.8) < 0.01);
  } },
  { id: 'rectangle-diagonal', async run(t) {
    await t.open('rectangle-diagonal');
    await t.type('[data-input]', '4 3');
    await t.run();
    assert.equal((await t.text()).trim(), '5');
  } },
  { id: 'log-any-base', async run(t) {
    await t.open('log-any-base');
    await t.type('[data-input]', '1000 10');
    await t.run();
    assert.equal((await t.text()).trim(), '3');
  } },
  { id: 'modular-inverse', async run(t) {
    await t.open('modular-inverse');
    await t.type('[data-input]', '3 11');
    await t.run();
    assert.equal((await t.text()).trim(), '4');
    assert.equal((await t.kv())['Check (a × inverse mod m)'], '1');
  } },
  { id: 'mod-pow', async run(t) {
    await t.open('mod-pow');
    await t.type('[data-input]', '2 10 1000');
    await t.run();
    assert.equal((await t.text()).trim(), '24');
  } },
  { id: 'dice-probability', async run(t) {
    await t.open('dice-probability');
    await t.type('[data-input]', '2 7');
    await t.run();
    assert.equal((await t.kv())['Ways to roll it'], '6');
    assert.equal((await t.text()).trim(), '16.67');
  } },
  { id: 'inflation-adjust', async run(t) {
    await t.open('inflation-adjust');
    await t.type('[data-input]', '1000');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 1610.51) < 0.02);
  } },
  { id: 'salary-raise', async run(t) {
    await t.open('salary-raise');
    await t.type('[data-input]', '15000');
    await t.run();
    assert.equal((await t.text()).trim(), '16500');
  } },
  { id: 'break-even', async run(t) {
    await t.open('break-even');
    await t.type('[data-input]', '5000');
    await t.run();
    assert.equal((await t.text()).trim(), '250');
  } },
  { id: 'tax-add', async run(t) {
    await t.open('tax-add');
    await t.type('[data-input]', '100');
    await t.run();
    assert.equal((await t.text()).trim(), '114');
  } },
  { id: 'tax-remove', async run(t) {
    await t.open('tax-remove');
    await t.type('[data-input]', '114');
    await t.run();
    assert.equal((await t.text()).trim(), '100');
  } },

  imageSpec('image-pencil'),
  imageSpec('image-cartoon'),
  imageSpec('image-zoom-blur'),
  imageSpec('image-outline'),
  imageSpec('image-pixel-art'),
  imageSpec('image-document-scan'),
  imageSpec('image-spotlight'),
  imageSpec('image-crosshatch'),
  imageSpec('image-noise-tint'),
  imageSpec('image-mirror-tile'),

  convSpec('stone-to-lbs', '11', 154),
  convSpec('ml-to-litres', '500', 0.5),
  convSpec('meters-to-yards', '100', 109.36133, 0.001),
  convSpec('km-to-meters', '5', 5000),
  convSpec('days-to-hours', '3', 72),
  convSpec('weeks-to-days', '4', 28),
  convSpec('kb-to-mb', '2048', 2),
  convSpec('joules-to-calories', '4184', 1000, 0.01),
  convSpec('bar-to-psi', '2', 29.007548, 0.001),
  convSpec('mps-to-kmh', '10', 36),

  { id: 'random-time', async run(t) {
    await t.open('random-time');
    await t.type('[data-input]', '2');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 2);
    out.forEach((l) => assert.match(l, /^\d{2}:\d{2}:\d{2}$/));
  } },
  { id: 'random-license-plate', async run(t) {
    await t.open('random-license-plate');
    await t.type('[data-input]', '2');
    await t.run();
    (await lines(t)).forEach((l) => assert.match(l, /^[A-Z]{3}-\d{3}-\d{2}$/));
  } },
  { id: 'random-emoji', async run(t) {
    await t.open('random-emoji');
    await t.type('[data-input]', '3');
    await t.run();
    assert.equal((await t.kv())['Emoji'], '3');
    assert.ok((await t.text()).trim().length > 0);
  } },
  { id: 'random-word', async run(t) {
    await t.open('random-word');
    await t.type('[data-input]', '3');
    await t.run();
    assert.equal((await t.text()).trim().split(/\s+/).length, 3);
  } },
  { id: 'random-email', async run(t) {
    await t.open('random-email');
    await t.type('[data-input]', '2');
    await t.run();
    (await lines(t)).forEach((l) => assert.match(l, /@example\.(com|org|net)$/));
  } },
  { id: 'random-isbn', async run(t) {
    await t.open('random-isbn');
    await t.type('[data-input]', '2');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 2);
    out.forEach((n) => {
      assert.match(n, /^\d{13}$/);
      let sum = 0;
      n.split('').forEach((d, i) => { sum += Number(d) * (i % 2 === 0 ? 1 : 3); });
      assert.equal(sum % 10, 0);
    });
  } },
  { id: 'random-hex-bytes', async run(t) {
    await t.open('random-hex-bytes');
    await t.type('[data-input]', '4');
    await t.run();
    assert.match((await t.text()).trim(), /^[0-9a-f]{8}$/);
  } },
  { id: 'random-phone-format', async run(t) {
    await t.open('random-phone-format');
    await t.type('[data-input]', '2');
    await t.run();
    (await lines(t)).forEach((l) => assert.match(l, /^\+20 1[0125] \d{4} \d{4}$/));
  } },

  { id: 'url-fragment-extract', async run(t) {
    await t.open('url-fragment-extract');
    await t.type('[data-input]', 'https://example.com/doc#section-3');
    await t.run();
    assert.equal((await t.text()).trim(), 'section-3');
  } },
  { id: 'url-port-extract', async run(t) {
    await t.open('url-port-extract');
    await t.type('[data-input]', 'https://example.com:8443/path');
    await t.run();
    assert.equal((await t.kv())['Port'], '8443');
  } },
  { id: 'url-to-https', async run(t) {
    await t.open('url-to-https');
    await t.type('[data-input]', 'http://example.com/a');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/a');
  } },
  { id: 'url-remove-www', async run(t) {
    await t.open('url-remove-www');
    await t.type('[data-input]', 'https://www.example.com/a');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/a');
  } },
  { id: 'url-compare', async run(t) {
    await t.open('url-compare');
    await t.setValue('[data-input]', 'https://www.example.com/a/?utm_source=x\nhttps://example.com/a');
    await t.run();
    assert.equal((await t.text()).trim(), 'Yes, they point to the same page');
  } },
  { id: 'url-to-markdown', async run(t) {
    await t.open('url-to-markdown');
    await t.setValue('[data-input]', 'https://example.com/post\nA good post');
    await t.run();
    assert.equal((await t.text()).trim(), '[A good post](https://example.com/post)');
  } },

  { id: 'file-reverse-lines', async run(t) {
    await t.open('file-reverse-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Lines']) > 0);
    assert.equal((await lines(t)).length, Number(kv['Lines']));
  } },
  { id: 'file-line-count', async run(t) {
    await t.open('file-line-count');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Lines']) > 0);
    assert.ok(Number(kv['Words']) > 0);
    assert.ok(Number(kv['Bytes']) > 0);
  } },
  { id: 'file-wrap-columns', async run(t) {
    await t.open('file-wrap-columns');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('width', 20);
    await t.run();
    (await lines(t)).forEach((l) => assert.ok(l.length <= 20, `line too long: ${l.length}`));
  } },
  { id: 'file-swap-columns', async run(t) {
    await t.open('file-swap-columns');
    await t.upload('[data-input="file"]', 'data.csv');
    await t.setOpt('first', 1);
    await t.setOpt('second', 2);
    await t.run();
    assert.ok(Number((await t.kv())['Lines']) > 0);
    assert.equal((await t.downloads()).length, 1);
  } },
  { id: 'file-column-extract', async run(t) {
    await t.open('file-column-extract');
    await t.upload('[data-input="file"]', 'data.csv');
    await t.setOpt('col', 1);
    await t.run();
    assert.ok(Number((await t.kv())['Lines']) > 0);
    assert.ok((await t.text()).trim().length > 0);
  } },
  { id: 'file-strip-bom', async run(t) {
    await t.open('file-strip-bom');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    assert.ok(Number((await t.kv())['Bytes']) > 0);
    assert.equal((await t.downloads()).length, 1);
  } },

  { id: 'fiscal-year', async run(t) {
    await t.open('fiscal-year');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Fiscal year'], 'FY2026-27');
    assert.equal(kv['Starts'], '2026-07-01');
  } },
  { id: 'business-days-between', async run(t) {
    await t.open('business-days-between');
    await t.setValue('[data-input]', '2026-12-01\n2026-12-31');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Weekend days'], '8');
    assert.equal(kv['Working days'], '23');
  } },
  { id: 'weekend-dates', async run(t) {
    await t.open('weekend-dates');
    await t.type('[data-input]', '2026-12');
    await t.run();
    assert.equal((await t.kv())['How many'], '8');
  } },
  { id: 'quarter-dates', async run(t) {
    await t.open('quarter-dates');
    await t.type('[data-input]', '2026');
    await t.run();
    assert.equal((await lines(t)).length, 4);
    assert.equal((await t.kv())['Quarter 4'], 'Oct 1 – Dec 31');
  } },

  { id: 'pdf-reset-rotation', async run(t) {
    await t.open('pdf-reset-rotation');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.ok(Number((await t.kv())['Pages']) > 0);
    assert.equal((await t.downloads()).length, 1);
  } },
  { id: 'pdf-pad-even', async run(t) {
    await t.open('pdf-pad-even');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.equal(Number((await t.kv())['Pages']) % 2, 0);
  } },
  { id: 'pdf-remove-annotations', async run(t) {
    await t.open('pdf-remove-annotations');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.run();
    assert.ok(Number((await t.kv())['Pages']) > 0);
    assert.equal((await t.downloads()).length, 1);
  } },
];
