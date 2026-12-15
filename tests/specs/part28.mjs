/* tests/specs/part28.mjs — one-time codes, hashes, subnets, curl, versions, repo files, regex, cron. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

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
  { id: 'totp-generate', async run(t) {
    await t.open('totp-generate');
    await t.type('[data-input]', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    await t.setOpt('digits', '8');
    await t.setOpt('at', 59);
    await t.run();
    assert.equal((await t.text()).trim(), '94287082');
  } },

  { id: 'hotp-generate', async run(t) {
    await t.open('hotp-generate');
    await t.type('[data-input]', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    await t.setOpt('counter', 0);
    await t.run();
    assert.equal((await t.text()).trim(), '755224');
    await t.setOpt('counter', 1);
    await t.run();
    assert.equal((await t.text()).trim(), '287082');
    await t.type('[data-input]', 'not base32!');
    await mustFail(t, /base32/i);
  } },

  { id: 'otpauth-uri', async run(t) {
    await t.open('otpauth-uri');
    await t.type('[data-input]', 'JBSWY3DPEHPK3PXP');
    await t.setOpt('issuer', 'ACME');
    await t.setOpt('account', 'ali@example.com');
    await t.run();
    const txt = (await t.text()).trim();
    assert.equal(txt, 'otpauth://totp/ACME%3Aali%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=ACME&algorithm=SHA1&digits=6&period=30');
  } },

  { id: 'gitignore-generate', async run(t) {
    await t.open('gitignore-generate');
    await t.type('[data-input]', 'node, python, macos');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /node_modules\//);
    assert.match(txt, /__pycache__\//);
    assert.match(txt, /\.DS_Store/);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, '.gitignore');
    await t.type('[data-input]', 'cobol');
    await mustFail(t, /Unknown stack/);
  } },

  { id: 'ssh-fingerprint', async run(t) {
    await t.open('ssh-fingerprint');
    const key = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl test@example';
    await t.type('[data-input]', key);
    await t.run();
    const raw = Buffer.from(key.split(' ')[1], 'base64');
    const want = createHash('sha256').update(raw).digest('base64').replace(/=+$/, '');
    const txt = (await t.text()).trim();
    assert.equal(txt, `SHA256:${want}`);
    assert.match(want, /^[A-Za-z0-9+/]{43}$/);
  } },

  { id: 'pem-decode', async run(t) {
    await t.open('pem-decode');
    const body = Buffer.from('hello world').toString('base64').replace(/(.{16})/g, '$1\n');
    await t.type('[data-input]', `-----BEGIN TEST-----\n${body}\n-----END TEST-----`);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['DER size'], '11');
    assert.equal(kv['First bytes'], '68 65 6c 6c 6f 20 77 6f');
    assert.equal(kv['PEM type'], 'TEST');
    await t.type('[data-input]', 'nothing here');
    await mustFail(t, /PEM/);
  } },

  { id: 'crc16-checksum', async run(t) {
    await t.open('crc16-checksum');
    await t.type('[data-input]', '123456789');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['CRC-16/CCITT-FALSE'], '0x29B1');
    assert.equal(kv['Bytes'], '9');
  } },

  { id: 'fnv1a-hash', async run(t) {
    await t.open('fnv1a-hash');
    await t.type('[data-input]', 'a');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['FNV-1a 32'], '0xe40c292c');
    assert.match(kv['FNV-1a 64'], /^0x[0-9a-f]{16}$/);
  } },

  { id: 'murmur3-hash', async run(t) {
    await t.open('murmur3-hash');
    await t.type('[data-input]', 'hello');
    await t.run();
    const one = (await t.text()).trim();
    assert.match(one, /^0x[0-9a-f]{8}$/);
    await t.type('[data-input]', 'world');
    await t.run();
    assert.notEqual((await t.text()).trim(), one);
    await t.type('[data-input]', '');
    await t.run();
    assert.equal((await t.text()).trim(), '0x00000000');
  } },

  { id: 'regex-explain', async run(t) {
    await t.open('regex-explain');
    await t.type('[data-input]', '^\\d{3}-\\d{4}$');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /start of the text/);
    assert.match(txt, /a digit 0-9/);
    assert.match(txt, /exactly 3 times/);
    assert.match(txt, /end of the text/);
    await t.type('[data-input]', '(abc');
    await mustFail(t, /not valid/);
  } },

  { id: 'cron-describe', async run(t) {
    await t.open('cron-describe');
    await t.type('[data-input]', '*/15 9-17 * * 1-5');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /^Every 15 minutes/);
    assert.match(txt, /Monday to Friday/);
    assert.match(txt, /9 to 17/);
    await t.type('[data-input]', '* * *');
    await mustFail(t, /five fields/);
  } },

  { id: 'curl-to-python', async run(t) {
    await t.open('curl-to-python');
    await t.type('[data-input]', `curl -X POST https://api.example.com/v1/items -H "Content-Type: application/json" -d '{"a":1}'`);
    await t.run();
    const txt = await t.text();
    assert.match(txt, /^import requests/);
    assert.match(txt, /requests\.post\(url, headers=headers, data=payload\)/);
    assert.match(txt, /"https:\/\/api\.example\.com\/v1\/items"/);
    assert.match(txt, /"Content-Type": "application\/json"/);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'request.py');
  } },

  { id: 'curl-to-node', async run(t) {
    await t.open('curl-to-node');
    await t.type('[data-input]', `curl https://api.example.com/v1/items -H "Accept: application/json"`);
    await t.run();
    const txt = await t.text();
    assert.match(txt, /await fetch\("https:\/\/api\.example\.com\/v1\/items", \{/);
    assert.match(txt, /method: "GET"/);
    assert.match(txt, /"Accept": "application\/json"/);
    assert.doesNotMatch(txt, /body:/);
  } },

  { id: 'env-sort', async run(t) {
    await t.open('env-sort');
    await t.type('[data-input]', '# app\nB=2\nA=1\nB=3\n');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines[0], '# app');
    assert.equal(lines[1], '');
    assert.equal(lines[2], 'A=1');
    assert.equal(lines[3], 'B=3');
    const kv = await t.kv();
    assert.equal(kv['Keys'], '2');
    assert.equal(kv['Duplicates removed'], '1');
  } },

  { id: 'semver-bump', async run(t) {
    await t.open('semver-bump');
    await t.type('[data-input]', '1.2.3');
    await t.run();
    assert.equal((await t.text()).trim(), '1.2.4');
    await t.setOpt('part', 'minor');
    await t.run();
    assert.equal((await t.text()).trim(), '1.3.0');
    await t.setOpt('part', 'major');
    await t.run();
    assert.equal((await t.text()).trim(), '2.0.0');
    await t.type('[data-input]', 'one.two');
    await mustFail(t, /version like/);
  } },

  { id: 'version-sort', async run(t) {
    await t.open('version-sort');
    await t.type('[data-input]', '1.10.0\n1.9.3\n2.0.0-rc.1\n2.0.0');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['1.9.3', '1.10.0', '2.0.0-rc.1', '2.0.0']);
    await t.setOpt('order', 'desc');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['2.0.0', '2.0.0-rc.1', '1.10.0', '1.9.3']);
  } },

  { id: 'subnet-calc', async run(t) {
    await t.open('subnet-calc');
    await t.type('[data-input]', '192.168.10.25/24');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Network'], '192.168.10.0/24');
    assert.equal(kv['Broadcast'], '192.168.10.255');
    assert.equal(kv['Netmask'], '255.255.255.0');
    assert.equal(kv['First host'], '192.168.10.1');
    assert.equal(kv['Last host'], '192.168.10.254');
    assert.equal(kv['Usable hosts'], '254');
    assert.equal(kv['Private range'], 'Yes');
    await t.type('[data-input]', '10.0.0.5/8');
    await t.run();
    assert.equal((await t.kv())['Usable hosts'], '16777214');
  } },

  { id: 'ip-range-list', async run(t) {
    await t.open('ip-range-list');
    await t.type('[data-input]', '192.168.0.0/30');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.deepEqual(lines, ['192.168.0.0', '192.168.0.1', '192.168.0.2', '192.168.0.3']);
    assert.equal((await t.kv())['Addresses'], '4');
    await t.type('[data-input]', '10.0.0.0/8');
    await mustFail(t, /too large/);
  } },

  { id: 'sql-in-clause', async run(t) {
    await t.open('sql-in-clause');
    await t.type('[data-input]', "ali\nsara\nit's\n");
    await t.run();
    assert.equal((await t.text()).trim(), "IN ('ali', 'sara', 'it''s')");
    await t.setOpt('quote', 'none');
    await t.run();
    assert.equal((await t.text()).trim(), 'IN (ali, sara, it\'s)');
  } },

  { id: 'http-cookie-builder', async run(t) {
    await t.open('http-cookie-builder');
    await t.type('[data-input]', 'session=abc123');
    await t.setOpt('domain', 'example.com');
    await t.setOpt('maxAge', 3600);
    await t.run();
    const txt = (await t.text()).trim();
    assert.equal(txt, 'Set-Cookie: session=abc123; Domain=example.com; Path=/; Max-Age=3600; SameSite=Lax; Secure; HttpOnly');
    await t.type('[data-input]', 'not a pair');
    await mustFail(t, /name=value/);
  } },

  { id: 'sort-words', async run(t) {
    await t.open('sort-words');
    await t.type('[data-input]', 'pear apple fig apple');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['apple', 'apple', 'fig', 'pear']);
    await t.setOpt('dedupe', true);
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['apple', 'fig', 'pear']);
  } },

  { id: 'sort-by-last-name', async run(t) {
    await t.open('sort-by-last-name');
    await t.type('[data-input]', 'Ali Hassan\nSara Fouad\nOmar Adel');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['Omar Adel', 'Sara Fouad', 'Ali Hassan']);
  } },

  { id: 'comma-separate-lines', async run(t) {
    await t.open('comma-separate-lines');
    await t.type('[data-input]', 'ali\nsara\nomar');
    await t.run();
    assert.equal((await t.text()).trim(), 'ali, sara, omar');
    await t.setOpt('quote', 'single');
    await t.run();
    assert.equal((await t.text()).trim(), "'ali', 'sara', 'omar'");
  } },

  { id: 'lines-to-quotes', async run(t) {
    await t.open('lines-to-quotes');
    await t.type('[data-input]', 'first\nsecond');
    await t.run();
    assert.equal((await t.text()), '"first",\n"second",');
    assert.equal((await t.kv())['Lines'], '2');
  } },

  { id: 'find-longest-line', async run(t) {
    await t.open('find-longest-line');
    await t.type('[data-input]', 'short\nthe longest line\nmid');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Longest line'], 'the longest line');
    assert.equal(kv['Characters'], '16');
    assert.equal(kv['Line number'], '2');
  } },

  { id: 'count-occurrences', async run(t) {
    await t.open('count-occurrences');
    await t.type('[data-input]', 'The cat and the hat');
    await t.setOpt('needle', 'the');
    await t.run();
    assert.equal((await t.kv())['Occurrences'], '1');
    await t.setOpt('case', false);
    await t.run();
    assert.equal((await t.kv())['Occurrences'], '2');
  } },

  { id: 'extract-hashtags', async run(t) {
    await t.open('extract-hashtags');
    await t.type('[data-input]', 'launch #egypt #startup and #egypt again');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['#egypt', '#startup']);
  } },

  { id: 'extract-phone-numbers', async run(t) {
    await t.open('extract-phone-numbers');
    await t.type('[data-input]', 'Call +20 100 123 4567 or 0100 999 8888, not 12.');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    assert.match(lines[0], /\+20 100 123 4567/);
  } },

  { id: 'extract-ip-addresses', async run(t) {
    await t.open('extract-ip-addresses');
    await t.type('[data-input]', '203.0.113.9 and 203.0.113.9 and 999.1.1.1');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['203.0.113.9']);
  } },

  { id: 'reverse-lines', async run(t) {
    await t.open('reverse-lines');
    await t.type('[data-input]', 'one\ntwo\nthree');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['three', 'two', 'one']);
  } },

  { id: 'sort-lines-by-length', async run(t) {
    await t.open('sort-lines-by-length');
    await t.type('[data-input]', 'longer line\nshort\nmid');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['mid', 'short', 'longer line']);
    await t.setOpt('order', 'desc');
    await t.run();
    assert.deepEqual((await t.text()).split('\n'), ['longer line', 'short', 'mid']);
  } },

  { id: 'lines-to-json-array', async run(t) {
    await t.open('lines-to-json-array');
    await t.type('[data-input]', 'ali\n3\n2.5');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), ['ali', 3, 2.5]);
  } },

  { id: 'chunk-by-length', async run(t) {
    await t.open('chunk-by-length');
    await t.type('[data-input]', 'aaaaaaaaaabbbbbbbbbbcccccccccc');
    await t.setOpt('size', 10);
    await t.setOpt('keepWords', false);
    await t.run();
    assert.equal((await t.kv())['Pieces'], '3');
    assert.match(await t.text(), /--- 3 ---\ncccccccccc/);
  } },

  { id: 'text-justify', async run(t) {
    await t.open('text-justify');
    await t.type('[data-input]', 'one two three four five six seven eight');
    await t.setOpt('width', 20);
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines[0].length, 20);
    assert.match(lines[0], /^one\s+two\s+three\s+four$/);
  } },

  { id: 'tabs-to-spaces', async run(t) {
    await t.open('tabs-to-spaces');
    await t.setValue('[data-input]', 'a\tb\n\tindented');
    await t.run();
    assert.equal(await t.text(), 'a   b\n    indented');
    assert.equal((await t.kv())['Tabs replaced'], '2');
  } },

  { id: 'spaces-to-tabs', async run(t) {
    await t.open('spaces-to-tabs');
    await t.setValue('[data-input]', '    indented\nplain');
    await t.run();
    assert.equal(await t.text(), '\tindented\nplain');
    assert.equal((await t.kv())['Indents converted'], '1');
  } },

  { id: 'strip-markdown', async run(t) {
    await t.open('strip-markdown');
    await t.type('[data-input]', '# Title\nSome **bold** and [a link](https://example.com)');
    await t.run();
    assert.equal(await t.text(), 'Title\nSome bold and a link');
  } },

  { id: 'comment-lines', async run(t) {
    await t.open('comment-lines');
    await t.type('[data-input]', 'a\nb');
    await t.run();
    assert.equal(await t.text(), '# a\n# b');
    await t.setOpt('style', '// ');
    await t.run();
    assert.equal(await t.text(), '// a\n// b');
  } },

  { id: 'uncomment-lines', async run(t) {
    await t.open('uncomment-lines');
    await t.type('[data-input]', '# one\n# two');
    await t.run();
    assert.equal(await t.text(), 'one\ntwo');
    assert.equal((await t.kv())['Lines uncommented'], '2');
  } },

  { id: 'align-columns', async run(t) {
    await t.open('align-columns');
    await t.type('[data-input]', 'name,age\nali,3');
    await t.run();
    assert.equal(await t.text(), 'name  age\nali   3');
    assert.equal((await t.kv())['Columns'], '2');
  } },

  { id: 'unicode-style', async run(t) {
    await t.open('unicode-style');
    await t.type('[data-input]', 'Hi');
    await t.run();
    assert.equal(await t.text(), '\u{1D407}\u{1D422}');
    await t.setOpt('style', 'strike');
    await t.run();
    assert.equal(await t.text(), 'H\u0336i\u0336');
  } },

  { id: 'percentile', async run(t) {
    await t.open('percentile');
    await t.type('[data-input]', '12, 15, 18, 22, 31, 40');
    await t.run();
    assert.equal((await t.text()).trim(), '35.5');
    const kv = await t.kv();
    assert.equal(kv['Median'], '20');
    assert.equal(kv['Numbers'], '6');
    assert.equal(kv['Largest'], '40');
  } },

  { id: 'combinations-permutations', async run(t) {
    await t.open('combinations-permutations');
    await t.type('[data-input]', '5 3');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Combinations (order ignored)'], '10');
    assert.equal(kv['Permutations (order counts)'], '60');
  } },

  { id: 'factorial', async run(t) {
    await t.open('factorial');
    await t.type('[data-input]', '5');
    await t.run();
    assert.equal((await t.text()).trim(), '120');
    await t.type('[data-input]', '0');
    await t.run();
    assert.equal((await t.text()).trim(), '1');
    await t.type('[data-input]', '2.5');
    await mustFail(t, /whole number/);
  } },

  { id: 'power-root', async run(t) {
    await t.open('power-root');
    await t.type('[data-input]', '2 10');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Power'], '1024');
    assert.equal(kv['Exponent-th root'], '1.071773');
  } },

  { id: 'trigonometry', async run(t) {
    await t.open('trigonometry');
    await t.type('[data-input]', '30');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['sin'], '0.5');
    assert.equal(kv['cos'], '0.866025');
    await t.setOpt('unit', 'rad');
    await t.type('[data-input]', '0');
    await t.run();
    assert.equal((await t.kv())['sin'], '0');
  } },

  { id: 'sig-figs', async run(t) {
    await t.open('sig-figs');
    await t.type('[data-input]', '12345');
    await t.run();
    assert.equal((await t.text()).trim(), '12300');
    await t.setOpt('figures', 2);
    await t.run();
    assert.equal((await t.text()).trim(), '12000');
  } },

  { id: 'decimal-to-fraction', async run(t) {
    await t.open('decimal-to-fraction');
    await t.type('[data-input]', '0.75');
    await t.run();
    assert.equal((await t.text()).trim(), '3/4');
    await t.type('[data-input]', '1.5');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Fraction'], '3/2');
    assert.equal(kv['Mixed number'], '1 1/2');
  } },

  { id: 'percent-error', async run(t) {
    await t.open('percent-error');
    await t.type('[data-input]', '105 100');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Percent error'], '5.0000%');
    assert.equal(kv['Absolute difference'], '5.00');
  } },

  { id: 'simple-interest', async run(t) {
    await t.open('simple-interest');
    await t.type('[data-input]', '1000');
    await t.setOpt('rate', 5);
    await t.setOpt('years', 2);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Interest'], '100.00');
    assert.equal(kv['Total'], '1,100.00');
  } },

  { id: 'discount-price', async run(t) {
    await t.open('discount-price');
    await t.type('[data-input]', '250');
    await t.setOpt('discount', 20);
    await t.setOpt('tax', 14);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['You save'], '50.00');
    assert.equal(kv['Final price'], '228.00');
  } },

  { id: 'markup-margin', async run(t) {
    await t.open('markup-margin');
    await t.type('[data-input]', '80 100');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Margin'], '20.00%');
    assert.equal(kv['Markup'], '25.00%');
    assert.equal(kv['Profit'], '20.00');
  } },

  { id: 'aspect-ratio', async run(t) {
    await t.open('aspect-ratio');
    await t.type('[data-input]', '1920x1080');
    await t.run();
    assert.equal((await t.kv())['Ratio'], '16:9');
    await t.setOpt('width', 1280);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['New width'], '1280');
    assert.equal(kv['New height'], '720');
  } },

  { id: 'slope-line', async run(t) {
    await t.open('slope-line');
    await t.type('[data-input]', '0 0 2 4');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Slope'], '2');
    assert.equal(kv['Y intercept'], '0');
    assert.equal(kv['Distance'], '4.4721');
    assert.equal(kv['Midpoint'], '1, 2');
    assert.equal(kv['Equation'], 'y = 2x + 0');
  } },

  { id: 'circle-calc', async run(t) {
    await t.open('circle-calc');
    await t.type('[data-input]', '5');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Radius'], '5');
    assert.equal(kv['Diameter'], '10');
    assert.equal(kv['Area'], '78.5398');
  } },

  { id: 'json-to-xml', async run(t) {
    await t.open('json-to-xml');
    await t.type('[data-input]', '{"name":"ali","tags":["a","b"]}');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /^<root>\n  <name>ali<\/name>/);
    assert.equal((txt.match(/<tags>/g) || []).length, 2);
    assert.match(txt, /<\/root>$/);
    await t.type('[data-input]', '{oops}');
    await mustFail(t, /not valid JSON/);
  } },

  { id: 'json-pick', async run(t) {
    await t.open('json-pick');
    await t.type('[data-input]', '{"id":1,"name":"ali","age":30}');
    await t.setOpt('keys', 'id, name');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), { id: 1, name: 'ali' });
    assert.equal((await t.kv())['Keys not found'], '—');
  } },

  { id: 'json-to-html-table', async run(t) {
    await t.open('json-to-html-table');
    await t.type('[data-input]', '[{"name":"ali","age":30},{"name":"sara","age":28}]');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /<th>name<\/th>/);
    assert.match(txt, /<td>ali<\/td>/);
    assert.equal((await t.kv())['Rows'], '2');
  } },

  { id: 'json-stats', async run(t) {
    await t.open('json-stats');
    await t.type('[data-input]', '{"a":1,"b":{"c":[1,2,3]}}');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Deepest level'], '4');
    assert.equal(kv['Keys'], '3');
    assert.equal(kv['Leaf values'], '4');
    assert.equal(kv['Arrays'], '1');
    assert.equal(kv['Top level type'], 'object');
  } },

  { id: 'html-table-to-json', async run(t) {
    await t.open('html-table-to-json');
    await t.type('[data-input]', '<table><tr><th>name</th><th>age</th></tr><tr><td>ali</td><td>30</td></tr></table>');
    await t.run();
    assert.deepEqual(JSON.parse(await t.text()), [{ name: 'ali', age: 30 }]);
    await t.type('[data-input]', '<p>no table</p>');
    await mustFail(t, /No table/);
  } },

  { id: 'xml-minify', async run(t) {
    await t.open('xml-minify');
    await t.type('[data-input]', '<root>\n  <!-- note -->\n  <item>1</item>\n</root>');
    await t.run();
    assert.equal((await t.text()).trim(), '<root><item>1</item></root>');
    assert.match((await t.kv())['Saved'], /bytes/);
  } },

  { id: 'csv-transpose', async run(t) {
    await t.open('csv-transpose');
    await t.type('[data-input]', 'name,age\nali,30');
    await t.run();
    assert.equal(await t.text(), 'name,ali\nage,30');
    const kv = await t.kv();
    assert.equal(kv['Rows'], '2');
    assert.equal(kv['Columns'], '2');
  } },

  { id: 'csv-dedupe-rows', async run(t) {
    await t.open('csv-dedupe-rows');
    await t.type('[data-input]', 'name,city\nali,cairo\nali,cairo\nsara,giza');
    await t.run();
    assert.equal(await t.text(), 'name,city\nali,cairo\nsara,giza');
    const kv = await t.kv();
    assert.equal(kv['Rows kept'], '2');
    assert.equal(kv['Duplicates dropped'], '1');
  } },

  { id: 'tsv-to-csv', async run(t) {
    await t.open('tsv-to-csv');
    await t.setValue('[data-input]', 'name\tage\nali\t30');
    await t.run();
    assert.equal(await t.text(), 'name,age\nali,30');
    assert.equal((await t.kv())['Rows'], '2');
  } },

  { id: 'csv-to-ndjson', async run(t) {
    await t.open('csv-to-ndjson');
    await t.type('[data-input]', 'name,age\nali,30\nsara,28');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.deepEqual(JSON.parse(lines[0]), { name: 'ali', age: 30 });
    assert.equal(lines.length, 2);
    assert.equal((await t.kv())['Objects'], '2');
  } },

  { id: 'jsonl-to-csv', async run(t) {
    await t.open('jsonl-to-csv');
    await t.type('[data-input]', '{"name":"ali","age":30}\n{"name":"sara","age":28}');
    await t.run();
    assert.equal(await t.text(), 'name,age\nali,30\nsara,28');
    await t.type('[data-input]', '[1,2]');
    await mustFail(t, /JSON object/);
  } },

  { id: 'csv-summary', async run(t) {
    await t.open('csv-summary');
    await t.type('[data-input]', 'name,age,city\nali,30,cairo\nsara,,giza');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Data rows'], '2');
    assert.equal(kv['Columns'], '3');
    assert.equal(kv['Empty cells'], '1');
    assert.equal(kv['Header'], 'name, age, city');
  } },

  { id: 'json-ld-organization', async run(t) {
    await t.open('json-ld-organization');
    await t.type('[data-input]', 'Acme Ltd');
    await t.setOpt('url', 'https://acme.test');
    await t.setOpt('phone', '+20 100 000 0000');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /^<script type="application\/ld\+json">/);
    assert.match(txt, /"@type": "Organization"/);
    assert.match(txt, /"name": "Acme Ltd"/);
    assert.match(txt, /"telephone": "\+20 100 000 0000"/);
    await t.setOpt('url', '');
    await mustFail(t, /company name/);
  } },

  { id: 'json-ld-faq', async run(t) {
    await t.open('json-ld-faq');
    await t.type('[data-input]', 'Q: Do you ship abroad?\nA: Yes, to most countries.\n\nQ: How long does it take?\nA: Two to five days.');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /"@type": "FAQPage"/);
    assert.equal((txt.match(/"@type": "Question"/g) || []).length, 2);
    assert.equal((await t.kv())['Questions'], '2');
  } },

  { id: 'json-ld-article', async run(t) {
    await t.open('json-ld-article');
    await t.type('[data-input]', 'How to choose a filter');
    await t.setOpt('author', 'Haithem R');
    await t.setOpt('url', 'https://acme.test/post');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /"@type": "Article"/);
    assert.match(txt, /"headline": "How to choose a filter"/);
    assert.match(txt, /"name": "Haithem R"/);
  } },

  { id: 'hreflang-tags', async run(t) {
    await t.open('hreflang-tags');
    await t.type('[data-input]', 'en https://example.com/en/\nar https://example.com/ar/');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /hreflang="ar" href="https:\/\/example\.com\/ar\/"/);
    assert.match(txt, /hreflang="x-default" href="https:\/\/example\.com\/en\/"/);
    assert.equal((await t.kv())['Languages'], '2');
  } },

  { id: 'favicon-links', async run(t) {
    await t.open('favicon-links');
    await t.type('[data-input]', 'https://example.com');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /rel="icon"/);
    assert.match(txt, /apple-touch-icon\.png/);
    assert.equal((await t.kv())['Tags'], '5');
    await t.type('[data-input]', 'example.com');
    await mustFail(t, /full URL/);
  } },

  { id: 'share-links', async run(t) {
    await t.open('share-links');
    await t.type('[data-input]', 'https://example.com/article');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /WhatsApp: https:\/\/wa\.me\/\?text=/);
    assert.match(txt, /https%3A%2F%2Fexample\.com%2Farticle/);
    assert.equal((await t.kv())['Links'], '7');
  } },

  { id: 'mailto-builder', async run(t) {
    await t.open('mailto-builder');
    await t.type('[data-input]', 'hello@example.com');
    await t.setOpt('subject', 'Hello there');
    await t.run();
    assert.equal((await t.text()).trim(), 'mailto:hello@example.com?subject=Hello%20there');
    await t.type('[data-input]', 'not-an-email');
    await mustFail(t, /email address/);
  } },

  { id: 'htaccess-redirects', async run(t) {
    await t.open('htaccess-redirects');
    await t.type('[data-input]', '/old-page /new-page\n/old-blog/* /blog/$1');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /^RewriteEngine On/);
    assert.match(txt, /RewriteRule \^\/old-page\$ \/new-page \[R=301,L\]/);
    assert.ok(txt.includes('RewriteRule ^/old-blog/(.*)$ /blog/$1 [R=301,L]'));
    assert.equal((await t.kv())['Rules'], '2');
  } },

  { id: 'csp-builder', async run(t) {
    await t.open('csp-builder');
    await t.type('[data-input]', '');
    await t.run();
    const txt = await t.text();
    assert.match(txt, /^Content-Security-Policy: default-src 'self';/);
    assert.match(txt, /frame-ancestors 'none'/);
    assert.match(txt, /script-src 'self'/);
    await t.setOpt('inline', true);
    await t.run();
    assert.match(await t.text(), /script-src 'self' 'unsafe-inline'/);
  } },

  { id: 'spf-check', async run(t) {
    await t.open('spf-check');
    await t.type('[data-input]', 'v=spf1 include:_spf.google.com include:mailgun.org ~all');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['DNS lookups'], '2');
    assert.equal(kv['The all rule'], '~all');
    await t.type('[data-input]', 'v=spf1 include:a include:b include:c include:d include:e include:f include:g include:h include:i include:j include:k ~all');
    const status = await t.run();
    assert.match(status.text, /Over the ten lookup limit/);
  } },

  { id: 'dmarc-builder', async run(t) {
    await t.open('dmarc-builder');
    await t.type('[data-input]', 'example.com');
    await t.setOpt('policy', 'quarantine');
    await t.setOpt('rua', 'dmarc@example.com');
    await t.run();
    const txt = (await t.text()).trim();
    assert.equal(txt, '_dmarc.example.com TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc@example.com; fo=1"');
  } },

  { id: 'sri-hash', async run(t) {
    await t.open('sri-hash');
    await t.type('[data-input]', 'alert(1)');
    await t.run();
    const want = 'sha384-' + createHash('sha384').update('alert(1)').digest('base64');
    assert.equal((await t.kv())['SHA-384'], want);
    assert.match(await t.text(), /integrity="sha384-/);
  } },

  { id: 'gregorian-to-hijri', async run(t) {
    await t.open('gregorian-to-hijri');
    await t.type('[data-input]', '2026-12-15');
    await t.run();
    const kv = await t.kv();
    assert.match(kv['Hijri date'], /^14\d\d-\d\d-\d\d$/);
    assert.equal(kv['Day of week'], 'Tuesday');
    assert.ok(kv['Hijri month'].length > 3);
    await t.type('[data-input]', '2026-13-01');
    await mustFail(t, /date like/);
  } },

  { id: 'hijri-to-gregorian', async run(t) {
    await t.open('hijri-to-gregorian');
    await t.type('[data-input]', '0001-01-01');
    await t.run();
    assert.equal((await t.kv())['Gregorian date'], '0622-07-19');
    await t.type('[data-input]', '1447-06-05');
    await t.run();
    assert.match((await t.kv())['Gregorian date'], /^20\d\d-\d\d-\d\d$/);
  } },

  { id: 'julian-day', async run(t) {
    await t.open('julian-day');
    await t.type('[data-input]', '2000-01-01');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Julian day number'], '2451545');
    assert.equal(kv['Modified Julian day'], '51544.5');
    assert.equal(kv['Days since 1970-01-01'], '10957');
  } },

  { id: 'relative-time', async run(t) {
    await t.open('relative-time');
    await t.type('[data-input]', '2026-12-15 12:00');
    await t.setOpt('now', '2026-12-18 12:00');
    await t.run();
    assert.equal((await t.text()).trim(), '3 days ago');
    await t.setOpt('now', '2026-12-15 12:30');
    await t.run();
    assert.equal((await t.text()).trim(), '30 minutes ago');
  } },

  { id: 'countdown', async run(t) {
    await t.open('countdown');
    await t.type('[data-input]', '2027-01-01 00:00');
    await t.setOpt('now', '2026-12-31 00:00');
    await t.run();
    assert.equal((await t.text()).trim(), '1 day, 0 hours, 0 minutes');
    const kv = await t.kv();
    assert.equal(kv['Days'], '1');
  } },

  { id: 'date-overlap', async run(t) {
    await t.open('date-overlap');
    await t.setValue('[data-input]', '2026-01-01..2026-01-10\n2026-01-05..2026-01-20');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Overlaps'], 'Yes');
    assert.equal(kv['Days shared'], '6');
    await t.setValue('[data-input]', '2026-01-01..2026-01-10\n2026-02-05..2026-02-20');
    await t.run();
    assert.equal((await t.kv())['Overlaps'], 'No');
  } },

  { id: 'fiscal-quarter', async run(t) {
    await t.open('fiscal-quarter');
    await t.type('[data-input]', '2026-05-15');
    await t.setOpt('start', '7');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Quarter'], 'Q4');
    assert.equal(kv['Fiscal year'], 'FY2026');
    assert.equal(kv['Quarter runs'], '2026-04-01 to 2026-06-30');
  } },

  { id: 'iso-duration-parse', async run(t) {
    await t.open('iso-duration-parse');
    await t.type('[data-input]', 'P1Y2M3DT4H5M6S');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Years'], '1');
    assert.equal(kv['Months'], '2');
    assert.equal(kv['Days'], '3');
    assert.equal(kv['Hours'], '4');
    assert.equal(kv['Minutes'], '5');
    await t.type('[data-input]', 'nonsense');
    await mustFail(t, /duration like/);
  } },

  { id: 'date-add-duration', async run(t) {
    await t.open('date-add-duration');
    await t.type('[data-input]', '2026-01-31');
    await t.run();
    assert.equal((await t.text()).trim(), '2026-02-28');
    await t.setOpt('duration', '-P3D');
    await t.type('[data-input]', '2026-01-01');
    await t.run();
    assert.equal((await t.text()).trim(), '2025-12-29');
  } },

  { id: 'age-at-date', async run(t) {
    await t.open('age-at-date');
    await t.type('[data-input]', '1992-10-01');
    await t.setOpt('at', '2026-12-15');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Years'], '34');
    assert.equal(kv['Months'], '2');
    assert.equal(kv['Days'], '14');
    assert.equal(kv['Days alive'], '12493');
  } },

  { id: 'hex-to-lab', async run(t) {
    await t.open('hex-to-lab');
    await t.type('[data-input]', '#ff0000');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Lightness'], '53.24');
    assert.equal(kv['a (green to red)'], '80.09');
    assert.equal(kv['b (blue to yellow)'], '67.2');
    await t.type('[data-input]', '#gggggg');
    await mustFail(t, /hex colour/);
  } },

  { id: 'lab-to-hex', async run(t) {
    await t.open('lab-to-hex');
    await t.type('[data-input]', '53.24 80.09 67.20');
    await t.run();
    assert.equal((await t.text()).trim(), '#ff0000');
    await t.type('[data-input]', '100 0 0');
    await t.run();
    assert.equal((await t.text()).trim(), '#ffffff');
  } },

  { id: 'hex-to-oklch', async run(t) {
    await t.open('hex-to-oklch');
    await t.type('[data-input]', '#ff0000');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Chroma'], '0.26');
    assert.equal(kv['Hue'], '29.23');
    assert.match(kv['CSS'], /^oklch\(62\.8% 0\.26 29\.23\)$/);
  } },

  { id: 'oklch-to-hex', async run(t) {
    await t.open('oklch-to-hex');
    await t.type('[data-input]', '0.6279 0.2577 29.23');
    await t.run();
    assert.equal((await t.text()).trim(), '#ff0000');
    await t.type('[data-input]', '100% 0 0');
    await t.run();
    assert.equal((await t.text()).trim(), '#ffffff');
  } },

  { id: 'kelvin-to-rgb', async run(t) {
    await t.open('kelvin-to-rgb');
    await t.type('[data-input]', '6500');
    await t.run();
    const kv = await t.kv();
    assert.match(kv['RGB'], /^255, 25\d, 2\d\d$/);
    assert.match(kv['Hex'], /^#[0-9a-f]{6}$/);
    await t.type('[data-input]', '500');
    await mustFail(t, /1000 and 40000/);
  } },

  { id: 'delta-e', async run(t) {
    await t.open('delta-e');
    await t.type('[data-input]', '#3366cc #3366cc');
    await t.run();
    assert.equal((await t.text()).trim(), '0');
    assert.equal((await t.run()).text, 'Same colour');
    await t.type('[data-input]', '#3366cc #cc6633');
    await t.run();
    assert.ok(Number(await t.text()) > 20);
  } },

  { id: 'nearest-web-colour', async run(t) {
    await t.open('nearest-web-colour');
    await t.type('[data-input]', '#3366cc');
    await t.run();
    assert.equal((await t.text()).trim(), '#3366cc');
    await t.type('[data-input]', '#000000');
    await t.run();
    assert.equal((await t.text()).trim(), '#000000');
  } },

  { id: 'hex-expand', async run(t) {
    await t.open('hex-expand');
    await t.type('[data-input]', '#abc');
    await t.run();
    assert.equal((await t.text()).trim(), '#aabbcc');
    await t.type('[data-input]', '#abcd');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Full hex'], '#aabbccdd');
    assert.equal(kv['With alpha'], 'rgba(170, 187, 204, 0.87)');
  } },

  { id: 'gzip-create', async run(t) {
    await t.open('gzip-create');
    await t.type('[data-input]', 'hello hello hello hello hello hello hello hello');
    await t.run();
    const kv = await t.kv();
    assert.match(kv['Before'], /B$/);
    assert.match(kv['Saved'], /%$/);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'text.txt.gz');
    assert.equal(dl[0].bytes[0], 0x1f);
    assert.equal(dl[0].bytes[1], 0x8b);
  } },

  { id: 'gzip-extract', async run(t) {
    await t.open('gzip-extract');
    await t.upload('[data-input="file"]', 'hello.txt.gz');
    await t.run();
    assert.match(await t.text(), /hello from the fixture/);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'unpacked.txt');
    assert.match(dl[0].bytes.toString('utf8'), /second line/);
  } },

  { id: 'text-files-join', async run(t) {
    await t.open('text-files-join');
    await uploadMany(t, ['join-a.txt', 'join-b.txt']);
    await t.run();
    assert.equal(await t.text(), 'alpha\nbeta\n\ngamma\ndelta\n');
    const kv = await t.kv();
    assert.equal(kv['Files'], '2');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'joined.txt');
  } },
];
