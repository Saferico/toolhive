/* tests/specs/colour2.mjs — colour formats and colour maths.
 * Expected values are worked out from the colour definitions in the test
 * comments, and each conversion is also checked backwards where a round trip
 * should land on the colour it started from. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'hex-to-hsv', async run(t) {
    await t.setValue('[data-input]', '#ff8000');
    await t.run();
    // 255,128,0: max 255, min 0, hue 60 * (128/255) = 30.1
    assert.equal(await t.text(), 'hsv(30.1, 100%, 100%)');
    assert.equal((await t.kv()).Hex, '#ff8000');
  } },
  { id: 'hsv-to-hex', async run(t) {
    await t.setValue('[data-input]', '30, 100%, 100%');
    await t.run();
    assert.equal(await t.text(), '#ff8000');
    assert.equal((await t.kv()).RGB, '255, 128, 0');
  } },
  { id: 'rgb-to-hsv', async run(t) {
    await t.setValue('[data-input]', '255, 128, 0');
    await t.run();
    assert.equal(await t.text(), 'hsv(30.1, 100%, 100%)');
  } },
  { id: 'hsv-to-rgb', async run(t) {
    await t.setValue('[data-input]', '30, 100%, 100%');
    await t.run();
    assert.equal(await t.text(), '255, 128, 0');
    await t.setValue('[data-input]', '0, 0%, 100%');
    await t.run();
    assert.equal(await t.text(), '255, 255, 255');
  } },
  { id: 'rgb-to-cmyk', async run(t) {
    await t.setValue('[data-input]', '255, 0, 0');
    await t.run();
    assert.equal(await t.text(), 'cmyk(0%, 100%, 100%, 0%)');
    await t.setValue('[data-input]', '0, 0, 0');
    await t.run();
    assert.equal(await t.text(), 'cmyk(0%, 0%, 0%, 100%)');
  } },
  { id: 'cmyk-to-rgb', async run(t) {
    await t.setValue('[data-input]', '0%, 100%, 100%, 0%');
    await t.run();
    assert.equal(await t.text(), '255, 0, 0');
    assert.equal((await t.kv()).Hex, '#ff0000');
  } },
  { id: 'hex-to-cmyk', async run(t) {
    await t.setValue('[data-input]', '#00ff00');
    await t.run();
    assert.equal(await t.text(), 'cmyk(100%, 0%, 100%, 0%)');
  } },
  { id: 'cmyk-to-hex', async run(t) {
    await t.setValue('[data-input]', '100%, 0%, 100%, 0%');
    await t.run();
    assert.equal(await t.text(), '#00ff00');
  } },
  { id: 'hex-to-hsl', async run(t) {
    await t.setValue('[data-input]', '#336699');
    await t.run();
    // 51,102,153: max 153 min 51, l = 40%, s = 50%, hue = 210
    assert.equal(await t.text(), 'hsl(210, 50%, 40%)');
  } },
  { id: 'hsl-to-hex', async run(t) {
    await t.setValue('[data-input]', '210, 50%, 40%');
    await t.run();
    assert.equal(await t.text(), '#336699');
    assert.equal((await t.kv()).RGB, '51, 102, 153');
  } },
  { id: 'colour-invert', async run(t) {
    await t.setValue('[data-input]', '#ff0000');
    await t.run();
    assert.equal(await t.text(), '#00ffff');
    await t.setValue('[data-input]', '#336699');
    await t.run();
    assert.equal(await t.text(), '#cc9966');
  } },
  { id: 'colour-complement', async run(t) {
    await t.setValue('[data-input]', '#336699');
    await t.run();
    assert.equal(await t.text(), '#996633');
    await t.setValue('[data-input]', '#ff0000');
    await t.run();
    assert.equal(await t.text(), '#00ffff');
  } },
  { id: 'colour-lighten', async run(t) {
    await t.setValue('[data-input]', '#336699');
    await t.setOpt('amount', '10');
    await t.run();
    assert.equal(await t.text(), '#4080bf');
    assert.equal((await t.kv()).HSL, 'hsl(210, 50%, 50%)');
  } },
  { id: 'colour-darken', async run(t) {
    await t.setValue('[data-input]', '#336699');
    await t.setOpt('amount', '10');
    await t.run();
    assert.equal(await t.text(), '#264d73');
    assert.equal((await t.kv()).HSL, 'hsl(210, 50%, 30%)');
  } },
  { id: 'colour-luminance', async run(t) {
    await t.setValue('[data-input]', '#808080');
    await t.run();
    assert.equal(await t.text(), '0.216');
    assert.equal((await t.kv())['Contrast with white'], '3.95:1');
    await t.setValue('[data-input]', '#ffffff');
    await t.run();
    assert.equal(await t.text(), '1.000');
    await t.setValue('[data-input]', '#000000');
    await t.run();
    assert.equal(await t.text(), '0.000');
  } },
];
