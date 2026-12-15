/* tests/specs/part32.mjs — data shapes, text lines, sequences, code helpers, file parts, dates, units, images, links. */
import assert from 'node:assert/strict';

const lines = async (t) => (await t.text()).split('\n');

export const specs = [
  { id: 'json-to-php-array', async run(t) {
    await t.open('json-to-php-array');
    await t.type('[data-input]', '{"name":"Ali","age":30}');
    await t.run();
    const body = await t.text();
    assert.ok(body.startsWith('$data = ['));
    assert.match(body, /'name' => 'Ali'/);
    assert.equal((await t.kv())['Keys'], '2');
  } },
  { id: 'json-to-go-struct', async run(t) {
    await t.open('json-to-go-struct');
    await t.type('[data-input]', '{"name":"Ali","age":30,"tags":["a"]}');
    await t.run();
    const body = await t.text();
    assert.match(body, /type Data struct \{/);
    assert.match(body, /Name string/);
    assert.match(body, /`json:"name"`/);
  } },
  { id: 'json-to-rust-struct', async run(t) {
    await t.open('json-to-rust-struct');
    await t.type('[data-input]', '{"name":"Ali","age":30}');
    await t.run();
    const body = await t.text();
    assert.match(body, /pub struct Data \{/);
    assert.match(body, /pub name: String,/);
    assert.match(body, /pub age: i64,/);
  } },
  { id: 'json-to-python-dataclass', async run(t) {
    await t.open('json-to-python-dataclass');
    await t.type('[data-input]', '{"name":"Ali","tags":["a"]}');
    await t.run();
    const body = await t.text();
    assert.match(body, /from dataclasses import dataclass/);
    assert.match(body, /class Data:/);
    assert.match(body, /name: str/);
    assert.match(body, /tags: List\[str\]/);
  } },
  { id: 'json-pointer-query', async run(t) {
    await t.open('json-pointer-query');
    await t.type('[data-input]', '{"users":[{"name":"Ali"}]}');
    await t.setOpt('pointer', '/users/0/name');
    await t.run();
    assert.equal((await t.text()).trim(), '"Ali"');
    assert.equal((await t.kv())['Type'], 'string');
  } },
  { id: 'json-merge-patch', async run(t) {
    await t.open('json-merge-patch');
    await t.setValue('[data-input]', '{"a":1,"b":2}\n---\n{"b":null,"c":3}');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { a: 1, c: 3 });
  } },
  { id: 'json-canonicalize', async run(t) {
    await t.open('json-canonicalize');
    await t.type('[data-input]', '{"b":2,"a":1}');
    await t.run();
    assert.equal((await t.text()).trim(), '{"a":1,"b":2}');
  } },
  { id: 'json-mask-keys', async run(t) {
    await t.open('json-mask-keys');
    await t.type('[data-input]', '{"user":"ali","password":"hunter2"}');
    await t.run();
    const body = await t.text();
    assert.ok(!body.includes('hunter2'));
    assert.equal(JSON.parse(body).password, '***');
    assert.equal((await t.kv())['Values masked'], '1');
  } },
  { id: 'json-object-to-array', async run(t) {
    await t.open('json-object-to-array');
    await t.type('[data-input]', '{"a":1}');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [{ key: 'a', value: 1 }]);
  } },
  { id: 'csv-add-column', async run(t) {
    await t.open('csv-add-column');
    await t.setValue('[data-input]', 'name,city\nAli,Cairo');
    await t.setOpt('header', 'note');
    await t.setOpt('value', 'x{n}');
    await t.run();
    assert.equal((await t.text()).trim(), 'name,city,note\nAli,Cairo,x1');
  } },
  { id: 'csv-drop-columns', async run(t) {
    await t.open('csv-drop-columns');
    await t.setValue('[data-input]', 'name,city,note\nAli,Cairo,x');
    await t.setOpt('cols', 'city');
    await t.run();
    assert.equal((await t.text()).trim(), 'name,note\nAli,x');
  } },
  { id: 'csv-rename-headers', async run(t) {
    await t.open('csv-rename-headers');
    await t.setValue('[data-input]', 'name,city\nAli,Cairo');
    await t.setOpt('pairs', 'city=town');
    await t.run();
    assert.equal((await t.text()).trim(), 'name,town\nAli,Cairo');
  } },
  { id: 'csv-pivot', async run(t) {
    await t.open('csv-pivot');
    await t.setValue('[data-input]', 'dept,city\neng,cairo\neng,alex\nops,cairo');
    await t.setOpt('rowCol', 'dept');
    await t.setOpt('colCol', 'city');
    await t.run();
    const out = await lines(t);
    assert.equal(out[0], 'dept,alex,cairo,total');
    assert.equal(out[1], 'eng,1,1,2');
    assert.equal(out[2], 'ops,0,1,1');
  } },
  { id: 'csv-to-sql-insert', async run(t) {
    await t.open('csv-to-sql-insert');
    await t.setValue('[data-input]', 'id,name\n1,Ali');
    await t.setOpt('table', 'people');
    await t.run();
    assert.equal((await t.text()).trim(), "INSERT INTO people (id, name) VALUES (1, 'Ali');");
  } },

  { id: 'title-case-smart', async run(t) {
    await t.open('title-case-smart');
    await t.type('[data-input]', 'the lord of the rings');
    await t.run();
    assert.equal((await t.text()).trim(), 'The Lord of the Rings');
  } },
  { id: 'sentence-split', async run(t) {
    await t.open('sentence-split');
    await t.type('[data-input]', 'One. Two! Three?');
    await t.run();
    assert.deepEqual(await lines(t), ['One.', 'Two!', 'Three?']);
    assert.equal((await t.kv())['Sentences'], '3');
  } },
  { id: 'paragraph-split', async run(t) {
    await t.open('paragraph-split');
    await t.setValue('[data-input]', 'a  b\n\nc d');
    await t.run();
    assert.deepEqual(await lines(t), ['a b', 'c d']);
  } },
  { id: 'dedupe-words', async run(t) {
    await t.open('dedupe-words');
    await t.type('[data-input]', 'apple Pear apple');
    await t.run();
    assert.deepEqual(await lines(t), ['apple', 'Pear']);
    assert.equal((await t.kv())['Words after'], '2');
  } },
  { id: 'sort-paragraphs', async run(t) {
    await t.open('sort-paragraphs');
    await t.setValue('[data-input]', 'Beta\n\nAlpha');
    await t.run();
    assert.equal((await t.text()).trim(), 'Alpha\n\nBeta');
  } },
  { id: 'text-to-one-line', async run(t) {
    await t.open('text-to-one-line');
    await t.setValue('[data-input]', 'a\nb  c');
    await t.run();
    assert.equal((await t.text()).trim(), 'a b c');
  } },
  { id: 'text-pad-lines', async run(t) {
    await t.open('text-pad-lines');
    await t.setValue('[data-input]', 'a\nbbb');
    await t.setOpt('width', 5);
    await t.run();
    const out = await lines(t);
    assert.deepEqual(out.map((l) => l.length), [5, 5]);
    assert.equal(out[0], 'a    ');
  } },
  { id: 'text-substring', async run(t) {
    await t.open('text-substring');
    await t.type('[data-input]', 'abcdef');
    await t.setOpt('start', 2);
    await t.setOpt('end', 4);
    await t.run();
    assert.equal((await t.text()).trim(), 'bcd');
  } },
  { id: 'split-identifier', async run(t) {
    await t.open('split-identifier');
    await t.type('[data-input]', 'camelCaseName');
    await t.run();
    assert.equal((await t.text()).trim(), 'camel case name');
    await t.setOpt('style', 'kebab');
    await t.run();
    assert.equal((await t.text()).trim(), 'camel-case-name');
  } },
  { id: 'line-length-stats', async run(t) {
    await t.open('line-length-stats');
    await t.setValue('[data-input]', 'ab\nabcd');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Lines'], '2');
    assert.equal(kv['Longest line'], '4');
    assert.equal(kv['Shortest line'], '2');
  } },
  { id: 'text-histogram', async run(t) {
    await t.open('text-histogram');
    await t.type('[data-input]', 'a bb ccc');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 3);
    assert.ok(out[0].startsWith(' 1 #'));
  } },
  { id: 'shell-quote', async run(t) {
    await t.open('shell-quote');
    await t.setValue('[data-input]', "hello world\nit's");
    await t.run();
    assert.equal((await t.text()).trim(), "'hello world' 'it'\\''s'");
  } },
  { id: 'text-center-lines', async run(t) {
    await t.open('text-center-lines');
    await t.setValue('[data-input]', 'a\nbbb');
    await t.setOpt('width', 5);
    await t.run();
    const out = await lines(t);
    assert.deepEqual(out.map((l) => l.length), [5, 5]);
    assert.equal(out[1], ' bbb ');
  } },
  { id: 'text-frame', async run(t) {
    await t.open('text-frame');
    await t.type('[data-input]', 'hi');
    await t.run();
    assert.deepEqual(await lines(t), ['+----+', '| hi |', '+----+']);
  } },

  { id: 'prime-list', async run(t) {
    await t.open('prime-list');
    await t.type('[data-input]', '20');
    await t.run();
    assert.equal((await t.text()).trim(), '2 3 5 7 11 13 17 19');
    assert.equal((await t.kv())['Primes'], '8');
  } },
  { id: 'fibonacci', async run(t) {
    await t.open('fibonacci');
    await t.type('[data-input]', '10');
    await t.run();
    assert.equal((await t.text()).trim(), '0 1 1 2 3 5 8 13 21 34');
  } },
  { id: 'collatz-sequence', async run(t) {
    await t.open('collatz-sequence');
    await t.type('[data-input]', '6');
    await t.run();
    assert.equal((await t.text()).trim(), '6 → 3 → 10 → 5 → 16 → 8 → 4 → 2 → 1');
    assert.equal((await t.kv())['Steps'], '8');
  } },
  { id: 'digit-sum', async run(t) {
    await t.open('digit-sum');
    await t.type('[data-input]', '12345');
    await t.run();
    assert.equal((await t.text()).trim(), '15');
  } },
  { id: 'digital-root', async run(t) {
    await t.open('digital-root');
    await t.type('[data-input]', '9875');
    await t.run();
    assert.equal((await t.text()).trim(), '2');
    assert.equal((await t.kv())['Passes'], '3');
  } },
  { id: 'pythagorean', async run(t) {
    await t.open('pythagorean');
    await t.type('[data-input]', '3 4');
    await t.run();
    assert.equal((await t.text()).trim(), '5');
  } },
  { id: 'distance-between-points', async run(t) {
    await t.open('distance-between-points');
    await t.setValue('[data-input]', '0 0\n3 4');
    await t.run();
    assert.equal((await t.text()).trim(), '5');
  } },
  { id: 'triangle-area', async run(t) {
    await t.open('triangle-area');
    await t.type('[data-input]', '3 4 5');
    await t.run();
    assert.equal((await t.text()).trim(), '6');
  } },
  { id: 'radians-to-degrees', async run(t) {
    await t.open('radians-to-degrees');
    await t.type('[data-input]', '3.141592653589793');
    await t.run();
    assert.equal((await t.text()).trim(), '180');
  } },
  { id: 'markup-calc', async run(t) {
    await t.open('markup-calc');
    await t.type('[data-input]', '80');
    await t.setOpt('markup', 25);
    await t.run();
    assert.equal((await t.text()).trim(), '100');
    assert.equal((await t.kv())['Profit'], '20');
  } },
  { id: 'hourly-to-salary', async run(t) {
    await t.open('hourly-to-salary');
    await t.type('[data-input]', '25');
    await t.run();
    assert.equal((await t.text()).trim(), '52000');
  } },
  { id: 'savings-goal', async run(t) {
    await t.open('savings-goal');
    await t.type('[data-input]', '1000');
    await t.setOpt('saved', 0);
    await t.setOpt('monthly', 100);
    await t.run();
    assert.equal((await t.text()).trim(), '10');
  } },
  { id: 'celsius-to-kelvin', async run(t) {
    await t.open('celsius-to-kelvin');
    await t.type('[data-input]', '25');
    await t.run();
    assert.equal((await t.text()).trim(), '298.15');
  } },
  { id: 'watts-to-horsepower', async run(t) {
    await t.open('watts-to-horsepower');
    await t.type('[data-input]', '745.6998715822702');
    await t.run();
    assert.equal((await t.text()).trim(), '1');
  } },
  { id: 'knots-to-kmh', async run(t) {
    await t.open('knots-to-kmh');
    await t.type('[data-input]', '10');
    await t.run();
    assert.equal((await t.text()).trim(), '18.52');
  } },
  { id: 'oz-to-ml', async run(t) {
    await t.open('oz-to-ml');
    await t.type('[data-input]', '8');
    await t.run();
    assert.ok(Math.abs(Number((await t.text()).trim()) - 236.5882365) < 1e-4);
  } },

  { id: 'uuid-v1-generate', async run(t) {
    await t.open('uuid-v1-generate');
    await t.type('[data-input]', '3');
    await t.run();
    const out = await lines(t);
    assert.equal(out.length, 3);
    out.forEach((l) => assert.match(l, /^[0-9a-f]{8}-[0-9a-f]{4}-1[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/));
  } },
  { id: 'env-example', async run(t) {
    await t.open('env-example');
    await t.setValue('[data-input]', 'DB_URL=postgres://x\nPORT=3000');
    await t.run();
    assert.equal((await t.text()).trim(), 'DB_URL=\nPORT=');
    assert.equal((await t.kv())['Keys kept'], '2');
  } },
  { id: 'css-specificity', async run(t) {
    await t.open('css-specificity');
    await t.type('[data-input]', '#main .card a:hover');
    await t.run();
    assert.match((await lines(t))[0], /^1,2,1/);
  } },
  { id: 'css-variables-extract', async run(t) {
    await t.open('css-variables-extract');
    await t.type('[data-input]', ':root { --brand: #0f766e; --gap: 8px; }');
    await t.run();
    assert.deepEqual(await lines(t), ['--brand: #0f766e;', '--gap: 8px;']);
  } },
  { id: 'html-tag-count', async run(t) {
    await t.open('html-tag-count');
    await t.type('[data-input]', '<div><p>Hi</p><p>There</p></div>');
    await t.run();
    assert.equal((await t.kv())['Tags'], '2');
    assert.ok((await lines(t))[0].startsWith('p'));
  } },
  { id: 'html-attribute-extract', async run(t) {
    await t.open('html-attribute-extract');
    await t.type('[data-input]', '<a href="/one">x</a><a href="/two">y</a>');
    await t.run();
    assert.deepEqual(await lines(t), ['/one', '/two']);
  } },
  { id: 'js-object-to-json', async run(t) {
    await t.open('js-object-to-json');
    await t.type('[data-input]', "{ name: 'Ali', age: 30, }");
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { name: 'Ali', age: 30 });
  } },
  { id: 'python-dict-to-json', async run(t) {
    await t.open('python-dict-to-json');
    await t.type('[data-input]', "{'a': True, 'b': None}");
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { a: true, b: null });
  } },
  { id: 'query-string-build', async run(t) {
    await t.open('query-string-build');
    await t.setValue('[data-input]', 'q=coffee shop\npage=2');
    await t.run();
    assert.equal((await t.text()).trim(), '?q=coffee%20shop&page=2');
  } },
  { id: 'cron-build', async run(t) {
    await t.open('cron-build');
    await t.run();
    assert.equal((await t.text()).trim(), '0 9 * * 1-5');
  } },
  { id: 'chmod-calculator', async run(t) {
    await t.open('chmod-calculator');
    await t.type('[data-input]', '755');
    await t.run();
    assert.equal((await t.kv())['Symbolic'], 'rwxr-xr-x');
    await t.type('[data-input]', 'rw-r--r--');
    await t.run();
    assert.equal((await t.kv())['Octal'], '644');
  } },
  { id: 'ipv6-expand', async run(t) {
    await t.open('ipv6-expand');
    await t.type('[data-input]', '2001:db8::1');
    await t.run();
    assert.equal((await t.text()).trim(), '2001:0db8:0000:0000:0000:0000:0000:0001');
  } },

  { id: 'file-head', async run(t) {
    await t.open('file-head');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('lines', 2);
    await t.run();
    assert.equal((await lines(t)).length, 2);
    assert.equal((await t.kv())['Lines kept'], '2');
    assert.equal((await t.downloads()).length, 1);
  } },
  { id: 'file-tail', async run(t) {
    await t.open('file-tail');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('lines', 2);
    await t.run();
    assert.equal((await lines(t)).length, 2);
  } },
  { id: 'file-grep', async run(t) {
    await t.open('file-grep');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('pattern', 'zzzz');
    await t.setOpt('invert', true);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Lines kept'], kv['Lines read']);
  } },
  { id: 'file-rotate-lines', async run(t) {
    await t.open('file-rotate-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('by', 0);
    await t.run();
    const before = await lines(t);
    await t.setOpt('by', 1);
    await t.run();
    const after = await lines(t);
    assert.equal(after.length, before.length);
    assert.equal(after[0], before[before.length - 1]);
  } },
  { id: 'file-add-bom', async run(t) {
    await t.open('file-add-bom');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.run();
    const [dl] = await t.downloads();
    assert.equal(dl.bytes[0], 0xef);
    assert.equal(dl.bytes[1], 0xbb);
    assert.equal(dl.bytes[2], 0xbf);
  } },
  { id: 'file-split-by-lines', async run(t) {
    await t.open('file-split-by-lines');
    await t.upload('[data-input="file"]', 'notes.txt');
    await t.setOpt('per', 1);
    await t.run();
    assert.ok((await t.downloads()).length > 1);
    assert.match(await t.text(), /part1/);
  } },

  { id: 'date-add-weeks', async run(t) {
    await t.open('date-add-weeks');
    await t.type('[data-input]', '2026-12-15');
    await t.setOpt('weeks', 2);
    await t.run();
    assert.equal((await t.text()).trim(), '2026-12-29');
  } },
  { id: 'zodiac-sign', async run(t) {
    await t.open('zodiac-sign');
    await t.type('[data-input]', '1992-10-01');
    await t.run();
    assert.equal((await t.text()).trim(), 'Libra');
  } },
  { id: 'chinese-zodiac', async run(t) {
    await t.open('chinese-zodiac');
    await t.type('[data-input]', '1992');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Animal'], 'Monkey');
    assert.equal(kv['Element'], 'Water');
  } },
  { id: 'friday-the-13th', async run(t) {
    await t.open('friday-the-13th');
    await t.type('[data-input]', '2026-12-15');
    await t.setOpt('count', 1);
    await t.run();
    const d = (await t.text()).trim();
    assert.match(d, /^\d{4}-\d{2}-13$/);
    assert.equal(new Date(`${d}T00:00:00Z`).getUTCDay(), 5);
  } },
  { id: 'date-week-of-month', async run(t) {
    await t.open('date-week-of-month');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    assert.equal((await t.kv())['Week of the month'], '3');
  } },

  { id: 'image-checkerboard', async run(t) {
    await t.open('image-checkerboard');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const [c] = await t.canvases();
    assert.ok(c.w > 0 && c.h > 0);
    assert.equal((await t.downloads()).length, 1);
  } },
  { id: 'image-dither', async run(t) {
    await t.open('image-dither');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const [c] = await t.canvases();
    assert.ok(c.w > 0);
  } },
  { id: 'image-shadow', async run(t) {
    await t.open('image-shadow');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const [c] = await t.canvases();
    assert.ok(c.w > 0);
  } },

  { id: 'url-add-query', async run(t) {
    await t.open('url-add-query');
    await t.type('[data-input]', 'https://example.com/search');
    await t.setOpt('params', 'q=coffee&page=2');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/search?q=coffee&page=2');
  } },
  { id: 'url-remove-query', async run(t) {
    await t.open('url-remove-query');
    await t.type('[data-input]', 'https://example.com/?utm_source=x&id=7');
    await t.run();
    assert.equal((await t.text()).trim(), 'https://example.com/?id=7');
    assert.equal((await t.kv())['Parameters removed'], '1');
  } },
];
