/* tests/specs/part31.mjs — colour schemes, scales and conversions, random test data. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'colour-scheme', async run(t) {
    await t.open('colour-scheme');
    await t.type('[data-input]', '#0f766e');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 3);
    lines.forEach((l) => assert.match(l, /^#[0-9a-f]{6}\s+\+?-?\d+$/));
    await t.setOpt('kind', 'complementary');
    await t.run();
    assert.equal((await t.text()).split('\n').length, 2);
  } },

  { id: 'colour-accessible-text', async run(t) {
    await t.open('colour-accessible-text');
    await t.type('[data-input]', '#0f766e');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Best text colour'], '#ffffff');
    assert.ok(Number(kv['Contrast ratio']) > 4.5);
    await t.type('[data-input]', '#fef3c7');
    await t.run();
    assert.equal((await t.kv())['Best text colour'], '#000000');
  } },

  { id: 'colour-tints', async run(t) {
    await t.open('colour-tints');
    await t.type('[data-input]', '#0f766e');
    await t.setOpt('steps', 4);
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 4);
    lines.forEach((l) => assert.match(l, /^#[0-9a-f]{6}$/));
    assert.notEqual(lines[0], '#0f766e');
  } },

  { id: 'colour-to-array', async run(t) {
    await t.open('colour-to-array');
    await t.type('[data-input]', '#0f766e');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Array'], '[15, 118, 110]');
    assert.match(kv['Floats 0 to 1'], /^\[0\.06, 0\.46, 0\.43\]$/);
  } },

  { id: 'colour-alpha-blend', async run(t) {
    await t.open('colour-alpha-blend');
    await t.setValue('[data-input]', '#000000 0.5\n#ffffff');
    await t.run();
    assert.equal((await t.text()).trim(), '#808080');
    assert.equal((await t.kv())['Alpha used'], '0.5');
  } },

  { id: 'colour-grayscale-hex', async run(t) {
    await t.open('colour-grayscale-hex');
    await t.type('[data-input]', '#0f766e');
    await t.run();
    assert.match((await t.text()).trim(), /^#[0-9a-f]{6}$/);
    assert.ok(Number((await t.kv())['Luminance']) > 0);
  } },

  { id: 'colour-with-alpha', async run(t) {
    await t.open('colour-with-alpha');
    await t.type('[data-input]', '#0f766e');
    await t.setOpt('alpha', 50);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Eight digit hex'], '#0f766e80');
    assert.equal(kv['rgba()'], 'rgba(15, 118, 110, 0.5)');
  } },

  { id: 'css-colour-parse', async run(t) {
    await t.open('css-colour-parse');
    await t.type('[data-input]', 'rgb(15 118 110)');
    await t.run();
    assert.equal((await t.text()).trim(), '#0f766e');
    await t.type('[data-input]', 'teal');
    await t.run();
    assert.equal((await t.text()).trim(), '#008080');
    await t.type('[data-input]', 'notacolour');
    await mustFail(t, /not a colour/);
  } },

  { id: 'colour-scale', async run(t) {
    await t.open('colour-scale');
    await t.type('[data-input]', '#0f766e');
    await t.setOpt('steps', 5);
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 5);
    assert.match(lines[0], /^100\s+#[0-9a-f]{6}$/);
    assert.match(lines[4], /^500\s+#[0-9a-f]{6}$/);
  } },

  { id: 'colour-saturate', async run(t) {
    await t.open('colour-saturate');
    await t.type('[data-input]', '#808080');
    await t.setOpt('amount', 50);
    await t.run();
    assert.match((await t.text()).trim(), /^#[0-9a-f]{6}$/);
    assert.notEqual((await t.text()).trim(), '#808080');
  } },

  { id: 'colour-hue-shift', async run(t) {
    await t.open('colour-hue-shift');
    await t.type('[data-input]', '#ff0000');
    await t.setOpt('degrees', 120);
    await t.run();
    assert.equal((await t.text()).trim(), '#00ff00');
  } },

  { id: 'colour-contrast-pairs', async run(t) {
    await t.open('colour-contrast-pairs');
    await t.setValue('[data-input]', '#0f766e\n#ffffff\n#111827');
    await t.run();
    const kv = await t.kv();
    assert.ok(Number(kv['Pairs that pass']) >= 1);
    assert.equal(kv['Pairs checked'], '3');
    assert.match(await t.text(), /on/);
  } },

  { id: 'colour-hex-to-hsl-css', async run(t) {
    await t.open('colour-hex-to-hsl-css');
    await t.type('[data-input]', '#0f766e');
    await t.run();
    assert.match((await t.text()).trim(), /^hsl\(\d+ \d+% \d+%\)$/);
    assert.equal((await t.kv())['hsl()'], (await t.text()).trim());
  } },

  { id: 'colour-rgb-percent', async run(t) {
    await t.open('colour-rgb-percent');
    await t.type('[data-input]', '#0f766e');
    await t.run();
    assert.equal((await t.text()).trim(), 'rgb(6% 46% 43%)');
    assert.equal((await t.kv())['RGB'], 'rgb(15 118 110)');
  } },

  { id: 'colour-contrast-ratios', async run(t) {
    await t.open('colour-contrast-ratios');
    await t.type('[data-input]', '#ffffff');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Relative luminance'], '1');
    assert.equal(kv['Against white'], '1');
  } },

  { id: 'colour-name-to-hex', async run(t) {
    await t.open('colour-name-to-hex');
    await t.type('[data-input]', 'teal');
    await t.run();
    assert.equal((await t.text()).trim(), '#008080');
    assert.equal((await t.kv())['RGB'], 'rgb(0, 128, 128)');
    await t.type('[data-input]', 'mauve');
    await mustFail(t, /not in the list/);
  } },

  { id: 'colour-validate', async run(t) {
    await t.open('colour-validate');
    await t.type('[data-input]', '#ABC');
    await t.run();
    assert.equal((await t.text()).trim(), '#aabbcc');
    await t.type('[data-input]', 'not a colour');
    await t.run();
    assert.match((await t.kv())['A valid colour'], /Not a colour/);
  } },

  { id: 'colour-gradient-css', async run(t) {
    await t.open('colour-gradient-css');
    await t.setValue('[data-input]', '#0f766e\n#f59e0b');
    await t.setOpt('angle', 90);
    await t.run();
    assert.equal((await t.text()).trim(), 'background: linear-gradient(90deg, #0f766e, #f59e0b);');
    assert.equal((await t.kv())['Stops'], '2');
  } },

  { id: 'random-name', async run(t) {
    await t.open('random-name');
    await t.type('[data-input]', '3');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 3);
    lines.forEach((l) => assert.match(l, /^[A-Z][a-z]+ [A-Z][a-z]+$/));
    await t.type('[data-input]', '500');
    await mustFail(t, /from 1 to 100/);
  } },

  { id: 'random-address', async run(t) {
    await t.open('random-address');
    await t.type('[data-input]', '2');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    lines.forEach((l) => assert.match(l, /St, .+ \d{5}$/));
  } },

  { id: 'random-phone', async run(t) {
    await t.open('random-phone');
    await t.type('[data-input]', '2');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    lines.forEach((l) => assert.match(l, /^\+20 1[0125] \d{4} \d{4}$/));
    await t.setOpt('format', 'local');
    await t.run();
    assert.match((await t.text()).split('\n')[0], /^01[0125] \d{4} \d{4}$/);
  } },

  { id: 'random-company', async run(t) {
    await t.open('random-company');
    await t.type('[data-input]', '2');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    lines.forEach((l) => assert.match(l, /^[A-Z][a-z]+ [A-Z][a-z]+$/));
  } },

  { id: 'password-pin', async run(t) {
    await t.open('password-pin');
    await t.type('[data-input]', '6');
    await t.setOpt('count', 3);
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 3);
    lines.forEach((l) => {
      assert.match(l, /^\d{6}$/);
      assert.notEqual(l[0], '0');
    });
    await t.type('[data-input]', '2');
    await mustFail(t, /4 to 12/);
  } },

  { id: 'random-port', async run(t) {
    await t.open('random-port');
    await t.type('[data-input]', '3');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 3);
    lines.forEach((l) => {
      const n = Number(l);
      assert.ok(n >= 1024 && n <= 49151);
    });
  } },

  { id: 'random-ip', async run(t) {
    await t.open('random-ip');
    await t.type('[data-input]', '3');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 3);
    lines.forEach((l) => assert.match(l, /^(10\.|192\.168\.)/));
    await t.setOpt('kind', 'v6');
    await t.run();
    assert.match((await t.text()).split('\n')[0], /^[0-9a-f]+(:[0-9a-f]+){7}$/);
  } },

  { id: 'random-domain', async run(t) {
    await t.open('random-domain');
    await t.type('[data-input]', '2');
    await t.setOpt('tld', 'io');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    lines.forEach((l) => assert.match(l, /^[a-z]+\d{2}\.io$/));
  } },

  { id: 'random-cron', async run(t) {
    await t.open('random-cron');
    await t.type('[data-input]', '2');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    lines.forEach((l) => assert.equal(l.split(' ').length, 5));
  } },

  { id: 'random-colour-pair', async run(t) {
    await t.open('random-colour-pair');
    await t.type('[data-input]', '2');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    lines.forEach((l) => assert.match(l, /^#[0-9a-f]{6} {2}#[0-9a-f]{6} {2}\d+(\.\d+)?$/));
  } },
];
