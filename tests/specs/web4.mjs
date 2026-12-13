/* tests/specs/web4.mjs — relative URLs, dice, colour transparency. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'url-resolve', async run(t) {
    await t.open('url-resolve');
    await t.setOpt('base', 'https://example.com/blog/post/index.html');
    await t.setValue('[data-input]', '../images/logo.png');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/blog/images/logo.png');
    let kv = await t.kv();
    assert.equal(kv['Origin'], 'https://example.com');
    assert.equal(kv['Path'], '/blog/images/logo.png');
    assert.equal(kv['Query'], 'none');

    await t.setValue('[data-input]', '../../c/d?x=1#frag');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/c/d?x=1#frag');
    kv = await t.kv();
    assert.equal(kv['Query'], 'x=1');
    assert.equal(kv['Fragment'], 'frag');

    await t.setValue('[data-input]', '/root');
    await t.run();
    assert.equal(await t.text(), 'https://example.com/root');

    await t.setValue('[data-input]', '//cdn.test/x.js');
    await t.run();
    assert.equal(await t.text(), 'https://cdn.test/x.js');

    await t.setValue('[data-input]', 'https://other.test/z?a=b');
    await t.run();
    assert.equal(await t.text(), 'https://other.test/z?a=b');
    assert.equal((await t.kv())['Origin'], 'https://other.test');

    await t.setValue('[data-input]', '');
    await mustFail(t, /link to resolve/);
    await t.setOpt('base', 'not a url');
    await t.setValue('[data-input]', 'x');
    await mustFail(t, /base URL is not valid/);

    await t.setOpt('base', 'https://example.com/blog/post/index.html');
    await t.setValue('[data-input]', '../images/logo.png');
    await t.run();
    await t.shot('url-resolve');
  } },

  { id: 'dice-roll', async run(t) {
    await t.open('dice-roll');
    await t.setValue('[data-input]', 'Attack roll');
    await t.setOpt('count', 2);
    await t.setOpt('sides', 6);
    await t.run();
    let kv = await t.kv();
    let rolls = kv['Rolls'].split(',').map((s) => Number(s.trim()));
    assert.equal(rolls.length, 2);
    for (const r of rolls) assert.ok(Number.isInteger(r) && r >= 1 && r <= 6, `roll ${r} is a d6`);
    assert.equal(Number(kv['Total']), rolls.reduce((a, b) => a + b, 0));
    assert.ok((await t.text()).startsWith('Attack roll: '));

    await t.setOpt('count', 5);
    await t.setOpt('sides', 20);
    await t.run();
    kv = await t.kv();
    rolls = kv['Rolls'].split(',').map((s) => Number(s.trim()));
    assert.equal(rolls.length, 5);
    for (const r of rolls) assert.ok(r >= 1 && r <= 20, `roll ${r} is a d20`);
    assert.equal(Number(kv['Total']), rolls.reduce((a, b) => a + b, 0));
    assert.equal(kv['Sides per die'], 'd20');

    await t.setValue('[data-input]', '');
    await t.setOpt('count', 1);
    await t.setOpt('sides', 6);
    await t.run();
    assert.ok(/^\d+ = \d+$/.test(await t.text()), 'unlabelled roll reads "4 = 4"');
    await t.setValue('[data-input]', 'Attack roll');
    await t.setOpt('count', 3);
    await t.run();
    await t.shot('dice-roll');
  } },

  { id: 'colour-alpha', async run(t) {
    await t.open('colour-alpha');
    await t.setValue('[data-input]', '#ff0000');
    await t.setOpt('opacity', 50);
    await t.run();
    assert.equal(await t.text(), '#ff000080\nrgba(255, 0, 0, 0.5)');
    let kv = await t.kv();
    assert.equal(kv['Hex with alpha'], '#ff000080');
    assert.equal(kv['Alpha value'], '0x80 (50%)');

    await t.setOpt('opacity', 100);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Hex with alpha'], '#ff0000ff');
    assert.equal(kv['RGBA'], 'rgba(255, 0, 0, 1)');

    await t.setOpt('opacity', 0);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Hex with alpha'], '#ff000000');
    assert.equal(kv['RGBA'], 'rgba(255, 0, 0, 0)');

    await t.setValue('[data-input]', '#0f0');
    await t.setOpt('opacity', 25);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Hex with alpha'], '#00ff0040');
    assert.equal(kv['RGBA'], 'rgba(0, 255, 0, 0.25)');

    await t.setValue('[data-input]', 'red');
    await mustFail(t, /hex colour/);
    await t.setValue('[data-input]', '#3366cc');
    await t.setOpt('opacity', 60);
    await t.run();
    await t.shot('colour-alpha');
  } },
];

export default specs;
