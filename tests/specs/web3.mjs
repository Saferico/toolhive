/* tests/specs/web3.mjs — user agents, email syntax, query strings, random picking. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
const EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const FIREFOX = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

export const specs = [
  { id: 'user-agent-parse', async run(t) {
    await t.open('user-agent-parse');
    await t.setValue('[data-input]', CHROME);
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Browser'], 'Chrome');
    assert.equal(kv['Version'], '131.0.0.0');
    assert.equal(kv['Engine'], 'Blink');
    assert.equal(kv['Operating system'], 'Windows 10 or 11');
    assert.equal(kv['Device'], 'Desktop');

    await t.setValue('[data-input]', SAFARI);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Browser'], 'Safari');
    assert.equal(kv['Version'], '17.4');
    assert.equal(kv['Engine'], 'WebKit');
    assert.equal(kv['Operating system'], 'macOS');

    await t.setValue('[data-input]', EDGE);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Browser'], 'Edge');
    assert.equal(kv['Version'], '131.0.0.0');
    assert.equal(kv['Engine'], 'Blink');

    await t.setValue('[data-input]', FIREFOX);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Browser'], 'Firefox');
    assert.equal(kv['Version'], '133.0');
    assert.equal(kv['Engine'], 'Gecko');
    assert.equal(kv['Operating system'], 'Linux');

    await t.setValue('[data-input]', IPHONE);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Browser'], 'Safari');
    assert.equal(kv['Operating system'], 'iOS');
    assert.equal(kv['Device'], 'Mobile');

    await t.setValue('[data-input]', '   ');
    await mustFail(t, /user-agent string/);
    await t.setValue('[data-input]', CHROME);
    await t.run();
    await t.shot('user-agent-parse');
  } },

  { id: 'email-validate', async run(t) {
    await t.open('email-validate');
    await t.setValue('[data-input]', 'ada@example.com\nada@localhost\nada..b@example.com\n@example.com\nada@example.c\nAda Lovelace@example.com');
    await t.run();
    assert.equal(await t.text(), [
      'ada@example.com: looks valid',
      'ada@localhost: the domain needs a dot in it, like example.com',
      'ada..b@example.com: two dots in a row before the @',
      '@example.com: nothing comes before the @',
      'ada@example.c: the ending after the last dot must be two letters or more',
      'Ada Lovelace@example.com: it has a space in it',
    ].join('\n'));
    const kv = await t.kv();
    assert.equal(kv['Checked'], '6');
    assert.equal(kv['Valid'], '1');
    assert.equal(kv['Invalid'], '5');

    await t.setValue('[data-input]', 'first.last+tag@mail.example.co.uk');
    await t.run();
    assert.equal(await t.text(), 'first.last+tag@mail.example.co.uk: looks valid');

    await t.setValue('[data-input]', '');
    await mustFail(t, /at least one address/);
    await t.setValue('[data-input]', 'ada@example.com\nnope@nope\ninfo@example.org');
    await t.run();
    await t.shot('email-validate');
  } },

  { id: 'query-string-parse', async run(t) {
    await t.open('query-string-parse');
    await t.setValue('[data-input]', 'https://example.com/search?q=red+shoes&page=2&q=blue#top');
    await t.run();
    assert.equal(await t.text(), 'q = red shoes\npage = 2\nq = blue');
    let kv = await t.kv();
    assert.equal(kv['Parameters'], '3');
    assert.equal(kv['Different names'], '2');

    await t.setValue('[data-input]', 'a=1&b=&c');
    await t.run();
    assert.equal(await t.text(), 'a = 1\nb\nc');

    await t.setValue('[data-input]', 'x=a%20b%26c&y=%E2%9C%93');
    await t.run();
    assert.equal(await t.text(), 'x = a b&c\ny = ✓');

    await t.setValue('[data-input]', 'https://example.com/path');
    await mustFail(t, /no \?query/);
    await t.setValue('[data-input]', 'https://example.com/path?');
    await mustFail(t, /No parameters/);
    await t.setValue('[data-input]', 'https://example.com/search?q=red+shoes&page=2&q=blue');
    await t.run();
    await t.shot('query-string-parse');
  } },

  { id: 'random-pick', async run(t) {
    await t.open('random-pick');
    const items = ['Ada', 'Grace', 'Alan', 'Edsger'];
    await t.setValue('[data-input]', items.join('\n'));
    await t.setOpt('count', 1);
    await t.run();
    let lines = (await t.text()).split('\n').filter(Boolean);
    assert.equal(lines.length, 1);
    assert.ok(items.includes(lines[0]), `pick ${lines[0]} came from the list`);

    await t.setOpt('count', 3);
    await t.setOpt('unique', true);
    await t.run();
    lines = (await t.text()).split('\n').filter(Boolean);
    assert.equal(lines.length, 3);
    assert.equal(new Set(lines).size, 3, 'unique picks do not repeat');
    for (const l of lines) assert.ok(items.includes(l), `${l} came from the list`);

    await t.setOpt('count', 4);
    await t.run();
    assert.deepEqual((await t.text()).split('\n').filter(Boolean).sort(), [...items].sort());

    await t.setOpt('count', 5);
    await mustFail(t, /only 4 items/);

    await t.setOpt('count', 6);
    await t.setOpt('unique', false);
    await t.run();
    lines = (await t.text()).split('\n').filter(Boolean);
    assert.equal(lines.length, 6);
    for (const l of lines) assert.ok(items.includes(l), `${l} came from the list`);

    await t.setValue('[data-input]', '');
    await mustFail(t, /at least one item/);

    await t.setValue('[data-input]', items.join('\n'));
    await t.setOpt('count', 2);
    await t.setOpt('unique', true);
    await t.run();
    await t.shot('random-pick');
  } },
];

export default specs;
