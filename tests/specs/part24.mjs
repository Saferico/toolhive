/* tests/specs/part24.mjs — scheduling, versions, config files, ids, checks, networks, feeds. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'cron-next', async run(t) {
    await t.open('cron-next');
    await t.setValue('[data-input]', '*/15 * * * *');
    await t.setOpt('from', '2026-01-01T00:00:00Z');
    await t.setOpt('count', 4);
    await t.run();
    assert.equal(await t.text(), '2026-01-01 00:15\n2026-01-01 00:30\n2026-01-01 00:45\n2026-01-01 01:00');
    assert.equal((await t.kv())['Next run'], '2026-01-01 00:15');
    await t.setValue('[data-input]', '0 9 * * 1-5');
    await t.setOpt('count', 3);
    await t.run();
    assert.equal(await t.text(), '2026-01-01 09:00\n2026-01-02 09:00\n2026-01-05 09:00');
    await t.setValue('[data-input]', '30 2 * * *');
    await t.setOpt('count', 2);
    await t.run();
    assert.equal(await t.text(), '2026-01-01 02:30\n2026-01-02 02:30');
    await t.setValue('[data-input]', '0 0 1 jan *');
    await t.run();
    assert.equal((await t.kv())['Next run'], '2027-01-01 00:00');
    await t.setValue('[data-input]', 'nonsense');
    await mustFail(t, /five fields/);
    await t.setValue('[data-input]', '0 9 * * 1-5');
    await t.run();
    await t.shot('cron-next');
  } },

  { id: 'semver-compare', async run(t) {
    await t.open('semver-compare');
    await t.setValue('[data-input]', '1.10.0\n1.9.0');
    await t.run();
    assert.equal(await t.text(), '1.10.0 > 1.9.0');
    let kv = await t.kv();
    assert.equal(kv['Result'], '1');
    assert.equal(kv['Sorts first'], '1.9.0');
    await t.setValue('[data-input]', '2.0.0-beta.1\n2.0.0');
    await t.run();
    assert.equal(await t.text(), '2.0.0-beta.1 < 2.0.0');
    assert.equal((await t.kv())['Result'], '-1');
    await t.setValue('[data-input]', '1.0.0\n1.0.0');
    await t.run();
    assert.equal(await t.text(), '1.0.0 = 1.0.0');
    await t.setValue('[data-input]', '1.0');
    await mustFail(t, /version like/);
    await t.setValue('[data-input]', '1.10.0\n1.9.0');
    await t.run();
    await t.shot('semver-compare');
  } },

  { id: 'semver-satisfies', async run(t) {
    await t.open('semver-satisfies');
    await t.setValue('[data-input]', '1.4.2\n^1.2.0');
    await t.run();
    assert.equal(await t.text(), 'true');
    let kv = await t.kv();
    assert.equal(kv['Satisfies'], 'true');
    assert.equal(kv['Version'], '1.4.2');
    await t.setValue('[data-input]', '2.0.0\n^1.2.0');
    await t.run();
    assert.equal(await t.text(), 'false');
    await t.setValue('[data-input]', '1.2.9\n~1.2.0');
    await t.run();
    assert.equal(await t.text(), 'true');
    await t.setValue('[data-input]', '1.3.0\n~1.2.0');
    await t.run();
    assert.equal(await t.text(), 'false');
    await t.setValue('[data-input]', '1.5.0\n>=1.2.0 <2.0.0');
    await t.run();
    assert.equal(await t.text(), 'true');
    await t.setValue('[data-input]', '3.0.0\n>=1.2.0 <2.0.0');
    await t.run();
    assert.equal(await t.text(), 'false');
    await t.setValue('[data-input]', '1.0.0\n^oops');
    await mustFail(t, /range is not valid/);
    await t.setValue('[data-input]', '1.4.2\n^1.2.0');
    await t.run();
    await t.shot('semver-satisfies');
  } },

  { id: 'env-to-json', async run(t) {
    await t.open('env-to-json');
    await t.setValue('[data-input]', 'DATABASE_URL=postgres://localhost/app\nDEBUG=true\nAPI_KEY="abc 123"\n# a comment\n');
    await t.run();
    const out = JSON.parse(await t.text());
    assert.equal(out.DATABASE_URL, 'postgres://localhost/app');
    assert.equal(out.DEBUG, 'true');
    assert.equal(out.API_KEY, 'abc 123');
    assert.equal((await t.kv()).Keys, '3');
    await t.shot('env-to-json');
  } },

  { id: 'json-to-env', async run(t) {
    await t.open('json-to-env');
    await t.setValue('[data-input]', '{"DEBUG": true, "API_KEY": "abc 123", "db": {"host": "localhost"}}');
    await t.run();
    assert.equal(await t.text(), 'DEBUG=true\nAPI_KEY="abc 123"\ndb__host=localhost');
    await t.shot('json-to-env');
  } },

  { id: 'ini-to-json', async run(t) {
    await t.open('ini-to-json');
    await t.setValue('[data-input]', '[server]\nhost = 127.0.0.1\nport = 8080\n\n[log]\nlevel = info');
    await t.run();
    const out = JSON.parse(await t.text());
    assert.deepEqual(out, { server: { host: '127.0.0.1', port: '8080' }, log: { level: 'info' } });
    await t.shot('ini-to-json');
  } },

  { id: 'json-to-ini', async run(t) {
    await t.open('json-to-ini');
    await t.setValue('[data-input]', '{"server": {"host": "127.0.0.1", "port": 8080}}');
    await t.run();
    assert.equal(await t.text(), '[server]\nhost=127.0.0.1\nport=8080');
    await t.shot('json-to-ini');
  } },

  { id: 'sql-format', async run(t) {
    await t.open('sql-format');
    await t.setValue('[data-input]', 'select id, name from users where id=1 and active=true order by name desc');
    await t.run();
    assert.equal(await t.text(), 'SELECT id, name\nFROM users\nWHERE id = 1 AND active = TRUE\nORDER BY name DESC');
    await t.setValue('[data-input]', "select * from notes where body like '%from here%'");
    await t.run();
    assert.equal(await t.text(), "SELECT *\nFROM notes\nWHERE body LIKE '%from here%'");
    assert.equal((await t.kv())['Lines'], '3');
    await t.shot('sql-format');
  } },

  { id: 'sql-insert', async run(t) {
    await t.open('sql-insert');
    await t.setValue('[data-input]', 'id,name,active\n1,Ada,true\n2,Linus,false');
    await t.setOpt('table', 'people');
    await t.run();
    assert.equal(await t.text(), "INSERT INTO people (id, name, active) VALUES (1, 'Ada', 'true');\nINSERT INTO people (id, name, active) VALUES (2, 'Linus', 'false');");
    let kv = await t.kv();
    assert.equal(kv.Rows, '2');
    assert.equal(kv.Columns, '3');
    await t.setValue('[data-input]', '[{"id": 1, "name": "O\'Brien"}]');
    await t.run();
    assert.equal(await t.text(), "INSERT INTO people (id, name) VALUES (1, 'O''Brien');");
    await t.shot('sql-insert');
  } },

  { id: 'uuid-v7', async run(t) {
    await t.open('uuid-v7');
    await t.setValue('[data-input]', '3');
    await t.run();
    const lines = (await t.text()).split('\n').filter(Boolean);
    assert.equal(lines.length, 3);
    for (const id of lines) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(new Set(lines).size, 3);
    const stamps = lines.map((id) => id.slice(0, 8) + id.slice(9, 13));
    assert.deepEqual([...stamps].sort(), stamps);
    assert.equal((await t.kv()).Version, '7');
    await t.shot('uuid-v7');
  } },

  { id: 'ulid-generate', async run(t) {
    await t.open('ulid-generate');
    await t.setValue('[data-input]', '2');
    await t.run();
    const lines = (await t.text()).split('\n').filter(Boolean);
    assert.equal(lines.length, 2);
    for (const id of lines) assert.match(id, /^[0-9A-HJKMNP-TV-Z]{26}$/);
    assert.equal((await t.kv()).Length, '26');
    await t.shot('ulid-generate');
  } },

  { id: 'luhn-check', async run(t) {
    await t.open('luhn-check');
    await t.setValue('[data-input]', '4242 4242 4242 4242');
    await t.run();
    assert.equal(await t.text(), 'Valid');
    let kv = await t.kv();
    assert.equal(kv.Valid, 'true');
    assert.equal(kv['Check digit'], '2');
    assert.equal(kv.Digits, '16');
    assert.equal(kv.Brand, 'Visa');
    await t.setValue('[data-input]', '4242 4242 4242 4241');
    await t.run();
    assert.equal(await t.text(), 'Not valid');
    assert.equal((await t.kv()).Valid, 'false');
    await t.setValue('[data-input]', '378282246310005');
    await t.run();
    assert.equal(await t.text(), 'Valid');
    assert.equal((await t.kv()).Brand, 'American Express');
    await t.shot('luhn-check');
  } },

  { id: 'ean-check', async run(t) {
    await t.open('ean-check');
    await t.setValue('[data-input]', '4006381333931');
    await t.run();
    assert.equal(await t.text(), 'Valid');
    let kv = await t.kv();
    assert.equal(kv['Check digit'], '1');
    assert.equal(kv['With check digit'], '4006381333931');
    assert.equal(kv.Type, 'EAN-13');
    await t.setValue('[data-input]', '400638133393');
    await t.run();
    assert.equal(await t.text(), 'Valid');
    assert.equal((await t.kv())['With check digit'], '4006381333931');
    await t.setValue('[data-input]', '4006381333932');
    await t.run();
    assert.equal(await t.text(), 'Not valid');
    await t.shot('ean-check');
  } },

  { id: 'isbn-convert', async run(t) {
    await t.open('isbn-convert');
    await t.setValue('[data-input]', '0-306-40615-2');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['ISBN-10'], '0306406152');
    assert.equal(kv['ISBN-13'], '9780306406157');
    assert.equal(kv.Prefix, '978');
    await t.setValue('[data-input]', '9780306406157');
    await t.run();
    assert.equal((await t.kv())['ISBN-10'], '0306406152');
    await t.setValue('[data-input]', '0306406153');
    await mustFail(t, /valid ISBN/);
    await t.setValue('[data-input]', '0-306-40615-2');
    await t.run();
    await t.shot('isbn-convert');
  } },

  { id: 'iban-validate', async run(t) {
    await t.open('iban-validate');
    await t.setValue('[data-input]', 'GB82 WEST 1234 5698 7654 32');
    await t.run();
    assert.equal(await t.text(), 'Valid');
    let kv = await t.kv();
    assert.equal(kv.Valid, 'true');
    assert.equal(kv.Country, 'GB');
    assert.equal(kv['Check digits'], '82');
    assert.equal(kv.Length, '22');
    assert.equal(kv['Expected length'], '22');
    await t.setValue('[data-input]', 'GB82WEST12345698765431');
    await t.run();
    assert.equal(await t.text(), 'Not valid');
    await t.shot('iban-validate');
  } },

  { id: 'css-minify', async run(t) {
    await t.open('css-minify');
    await t.setValue('[data-input]', '/* header */\n.card {\n  padding: 16px;\n  color: #333;\n}\n');
    await t.run();
    assert.equal(await t.text(), '.card{padding:16px;color:#333}');
    assert.equal((await t.kv()).Rules, '1');
    await t.shot('css-minify');
  } },

  { id: 'css-format', async run(t) {
    await t.open('css-format');
    await t.setValue('[data-input]', '.card{padding:16px;color:#333}.card:hover{color:#000}');
    await t.run();
    assert.equal(await t.text(), '.card {\n  padding: 16px;\n  color: #333;\n}\n.card:hover {\n  color: #000;\n}');
    assert.equal((await t.kv()).Rules, '2');
    await t.shot('css-format');
  } },

  { id: 'http-header-parse', async run(t) {
    await t.open('http-header-parse');
    await t.setValue('[data-input]', 'GET /search?q=1 HTTP/1.1\nHost: example.com\nAccept: text/html');
    await t.run();
    assert.equal(await t.text(), 'Host: example.com\nAccept: text/html');
    const kv = await t.kv();
    assert.equal(kv['Start line'], 'GET /search?q=1 HTTP/1.1');
    assert.equal(kv.Headers, '2');
    assert.equal(kv.Host, 'example.com');
    assert.equal(kv['Content type'], 'none');
    await t.shot('http-header-parse');
  } },

  { id: 'curl-to-fetch', async run(t) {
    await t.open('curl-to-fetch');
    await t.setValue('[data-input]', "curl -X POST https://api.example.com/items -H 'Content-Type: application/json' -d '{\"name\":\"Ada\"}'");
    await t.run();
    const out = await t.text();
    assert.ok(out.startsWith('const res = await fetch("https://api.example.com/items", {'));
    assert.ok(out.includes('method: "POST",'));
    assert.ok(out.includes('"Content-Type": "application/json"'));
    assert.ok(out.includes('const data = await res.json();'));
    let kv = await t.kv();
    assert.equal(kv.Method, 'POST');
    assert.equal(kv.URL, 'https://api.example.com/items');
    assert.equal(kv.Headers, '1');
    assert.equal(kv['Body bytes'], '14 B');
    await t.setValue('[data-input]', 'curl https://example.com/feed.xml');
    await t.run();
    assert.equal((await t.kv()).Method, 'GET');
    await t.shot('curl-to-fetch');
  } },
  { id: 'ip-in-cidr', async run(t) {
    await t.open('ip-in-cidr');
    await t.setValue('[data-input]', '192.168.1.10\n192.168.1.0/24');
    await t.run();
    assert.equal(await t.text(), 'In range: yes');
    let kv = await t.kv();
    assert.equal(kv.Network, '192.168.1.0/24');
    assert.equal(kv.Broadcast, '192.168.1.255');
    assert.equal(kv['First usable'], '192.168.1.1');
    assert.equal(kv['Last usable'], '192.168.1.254');
    assert.equal(kv.Addresses, '256');
    await t.setValue('[data-input]', '10.0.0.5\n192.168.1.0/24');
    await t.run();
    assert.equal(await t.text(), 'In range: no');
    await t.setValue('[data-input]', '2001:db8::1\n2001:db8::/32');
    await t.run();
    assert.equal(await t.text(), 'In range: yes');
    assert.equal((await t.kv()).Network, '2001:db8::/32');
    await t.shot('ip-in-cidr');
  } },

  { id: 'cidr-split', async run(t) {
    await t.open('cidr-split');
    await t.setValue('[data-input]', '10.0.0.0/24');
    await t.setOpt('count', 4);
    await t.run();
    assert.equal(await t.text(), '10.0.0.0/26\n10.0.0.64/26\n10.0.0.128/26\n10.0.0.192/26');
    const kv = await t.kv();
    assert.equal(kv.Subnets, '4');
    assert.equal(kv['New prefix'], '/26');
    assert.equal(kv['Addresses each'], '64');
    await t.shot('cidr-split');
  } },

  { id: 'ip-to-int', async run(t) {
    await t.open('ip-to-int');
    await t.setValue('[data-input]', '192.168.1.1');
    await t.run();
    assert.equal(await t.text(), '3232235777');
    const kv = await t.kv();
    assert.equal(kv.Hex, '0xC0A80101');
    assert.equal(kv.Class, 'C');
    await t.shot('ip-to-int');
  } },

  { id: 'int-to-ip', async run(t) {
    await t.open('int-to-ip');
    await t.setValue('[data-input]', '3232235777');
    await t.run();
    assert.equal(await t.text(), '192.168.1.1');
    const kv = await t.kv();
    assert.equal(kv.Address, '192.168.1.1');
    assert.equal(kv['Reverse DNS name'], '1.1.168.192.in-addr.arpa');
    await t.shot('int-to-ip');
  } },

  { id: 'mac-normalize', async run(t) {
    await t.open('mac-normalize');
    await t.setValue('[data-input]', '00-1A-2B-3C-4D-5E');
    await t.run();
    assert.equal(await t.text(), '00:1a:2b:3c:4d:5e');
    const kv = await t.kv();
    assert.equal(kv['Cisco form'], '001a.2b3c.4d5e');
    assert.equal(kv['Vendor prefix (OUI)'], '00:1a:2b');
    assert.equal(kv.Multicast, 'no');
    assert.equal(kv['Locally administered'], 'no');
    await t.shot('mac-normalize');
  } },

  { id: 'jwt-sign', async run(t) {
    await t.open('jwt-sign');
    const payload = '{"sub":"1234567890","name":"Ada","iat":1516239022}';
    await t.setValue('[data-input]', payload);
    await t.setOpt('secret', 'your-256-bit-secret');
    await t.setOpt('alg', 'HS256');
    await t.run();
    const header = JSON.stringify({ alg: 'HS256', typ: 'JWT' });
    const body = Buffer.from(header).toString('base64url') + '.' + Buffer.from(payload).toString('base64url');
    const sig = crypto.createHmac('sha256', 'your-256-bit-secret').update(body).digest('base64url');
    assert.equal(await t.text(), `${body}.${sig}`);
    const kv = await t.kv();
    assert.equal(kv.Algorithm, 'HS256');
    assert.equal(kv.Segments, '3');
    assert.equal(kv['Signature bytes'], '32');
    await t.shot('jwt-sign');
  } },

  { id: 'ascii-table', async run(t) {
    await t.open('ascii-table');
    await t.setValue('[data-input]', '65-67');
    await t.run();
    assert.equal(await t.text(), ' 65  U+0041  A\n 66  U+0042  B\n 67  U+0043  C');
    const kv = await t.kv();
    assert.equal(kv.Range, '65-67');
    assert.equal(kv.Characters, '3');
    await t.shot('ascii-table');
  } },

  { id: 'char-info', async run(t) {
    await t.open('char-info');
    await t.setValue('[data-input]', 'A€');
    await t.run();
    assert.equal(await t.text(), 'A  U+0041  65  UTF-8 41  &#65;\n€  U+20AC  8364  UTF-8 E2 82 AC  &#8364;');
    const kv = await t.kv();
    assert.equal(kv.Characters, '2');
    assert.equal(kv['UTF-8 bytes'], '4');
    assert.equal(kv['Non-ASCII'], '1');
    await t.shot('char-info');
  } },

  { id: 'punycode-encode', async run(t) {
    await t.open('punycode-encode');
    await t.setValue('[data-input]', 'münchen.example');
    await t.run();
    assert.equal(await t.text(), new URL('https://münchen.example/').hostname);
    await t.setValue('[data-input]', 'مصر.example');
    await t.run();
    assert.equal(await t.text(), new URL('https://مصر.example/').hostname);
    assert.equal((await t.kv())['Labels encoded'], '1');
    await t.shot('punycode-encode');
  } },

  { id: 'punycode-decode', async run(t) {
    await t.open('punycode-decode');
    await t.setValue('[data-input]', 'xn--wgbh1c.example');
    await t.run();
    assert.equal(await t.text(), 'مصر.example');
    await t.setValue('[data-input]', 'xn--mnchen-3ya.example');
    await t.run();
    assert.equal(await t.text(), 'münchen.example');
    assert.equal((await t.kv())['Labels decoded'], '1');
    await t.shot('punycode-decode');
  } },

  { id: 'url-strip-tracking', async run(t) {
    await t.open('url-strip-tracking');
    await t.setValue('[data-input]', 'https://example.com/page?utm_source=news&id=7&fbclid=abc');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/page?id=7');
    const kv = await t.kv();
    assert.equal(kv.Removed, 'utm_source, fbclid');
    assert.equal(kv['Parameters left'], 'id');
    await t.setValue('[data-input]', 'https://example.com/clean');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/clean');
    assert.equal((await t.kv()).Removed, 'none');
    await t.shot('url-strip-tracking');
  } },

  { id: 'url-normalize', async run(t) {
    await t.open('url-normalize');
    await t.setValue('[data-input]', 'HTTPS://Example.COM:443/a/?b=2&a=1#top');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/a/?a=1&b=2');
    let kv = await t.kv();
    assert.equal(kv.Host, 'example.com');
    assert.equal(kv.Parameters, '2');
    assert.equal(kv.Changed, 'yes');
    await t.setOpt('slash', true);
    await t.run();
    assert.equal(await t.text(), 'https://example.com/a?a=1&b=2');
    await t.shot('url-normalize');
  } },

  { id: 'rss-generate', async run(t) {
    await t.open('rss-generate');
    await t.setValue('[data-input]', 'First post | https://example.com/1 | What happened\nSecond post | https://example.com/2');
    await t.setOpt('title', 'My site');
    await t.run();
    const out = await t.text();
    assert.match(out, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0">/);
    assert.ok(out.includes('<title>My site</title>'));
    assert.ok(out.includes('<title>First post</title>'));
    assert.equal((out.match(/<item>/g) || []).length, 2);
    assert.equal((await t.kv()).Items, '2');
    await t.shot('rss-generate');
  } },

  { id: 'rss-to-json', async run(t) {
    await t.open('rss-to-json');
    await t.setValue('[data-input]', '<?xml version="1.0"?><rss version="2.0"><channel><title>My site</title><link>https://example.com/</link><item><title>First</title><link>https://example.com/1</link></item><item><title>Second</title></item></channel></rss>');
    await t.run();
    const out = JSON.parse(await t.text());
    assert.equal(out.channel.title, 'My site');
    assert.equal(out.items.length, 2);
    assert.equal(out.items[0].title, 'First');
    assert.equal(out.items[0].link, 'https://example.com/1');
    assert.equal((await t.kv()).Entries, '2');
    await t.shot('rss-to-json');
  } },

  { id: 'html-to-markdown', async run(t) {
    await t.open('html-to-markdown');
    await t.setValue('[data-input]', '<h2>Hi</h2><p>Some <strong>bold</strong> and <a href="https://x.test">link</a>.</p><ul><li>one</li><li>two</li></ul>');
    await t.run();
    assert.equal(await t.text(), '## Hi\n\nSome **bold** and [link](https://x.test).\n\n- one\n- two');
    assert.equal((await t.kv()).Links, '1');
    await t.shot('html-to-markdown');
  } },

  { id: 'basic-auth-header', async run(t) {
    await t.open('basic-auth-header');
    await t.setValue('[data-input]', 'ada:secret');
    await t.run();
    assert.equal(await t.text(), 'Authorization: Basic YWRhOnNlY3JldA==');
    const kv = await t.kv();
    assert.equal(kv.Encoded, 'YWRhOnNlY3JldA==');
    assert.equal(kv.User, 'ada');
    await t.shot('basic-auth-header');
  } },
];
