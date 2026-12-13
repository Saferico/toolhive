/* tests/specs/calc.mjs — colour, dates and maths: exact expected values, no shared helpers. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'hex-to-rgb', async run(t) {
    await t.setValue('[data-input]', '#ff0000');
    await t.run();
    assert.equal(await t.text(), '255, 0, 0');
    assert.equal((await t.kv()).HSL, 'hsl(0, 100%, 50%)');
  } },
  { id: 'rgb-to-hex', async run(t) {
    await t.setValue('[data-input]', '14, 116, 144');
    await t.run();
    assert.equal(await t.text(), '#0e7490');
  } },
  { id: 'rgb-to-hsl', async run(t) {
    await t.setValue('[data-input]', '0, 255, 0');
    await t.run();
    assert.equal(await t.text(), 'hsl(120, 100%, 50%)');
  } },
  { id: 'hsl-to-rgb', async run(t) {
    await t.setValue('[data-input]', '240, 100%, 50%');
    await t.run();
    assert.equal(await t.text(), '0, 0, 255');
    assert.equal((await t.kv()).Hex, '#0000ff');
  } },
  { id: 'contrast-check', async run(t) {
    await t.setValue('[data-input]', '#000000\n#ffffff');
    await t.run();
    assert.equal(await t.text(), '21.00:1');
    assert.equal((await t.kv()).WCAG, 'AAA');
    await t.setValue('[data-input]', '#777777\n#777777');
    await t.run();
    assert.equal(await t.text(), '1.00:1');
  } },
  { id: 'date-difference', async run(t) {
    await t.setValue('[data-input]', '2024-01-01\n2024-03-01');
    await t.run();
    assert.equal(await t.text(), '60');
    assert.equal((await t.kv()).Weeks, '8 weeks 4 days');
  } },
  { id: 'add-days', async run(t) {
    await t.setValue('[data-input]', '2024-02-28\n1');
    await t.run();
    assert.equal(await t.text(), '2024-02-29');
    await t.setValue('[data-input]', '2024-02-28\n2');
    await t.run();
    assert.equal(await t.text(), '2024-03-01');
  } },
  { id: 'age-calculator', async run(t) {
    await t.setValue('[data-input]', '1992-10-01\n2026-12-11');
    await t.run();
    assert.equal(await t.text(), '34 years, 2 months, 10 days');
    assert.equal((await t.kv())['Total days'], '12489');
  } },
  { id: 'day-of-week', async run(t) {
    await t.setValue('[data-input]', '2026-12-11');
    await t.run();
    assert.equal(await t.text(), 'Friday');
    await t.setValue('[data-input]', '2024-02-29');
    await t.run();
    assert.equal(await t.text(), 'Thursday');
  } },
  { id: 'percentage', async run(t) {
    await t.setValue('[data-input]', '15\n240');
    await t.run();
    assert.equal(await t.text(), '36');
    assert.equal((await t.kv())['Value plus it'], '276');
  } },
  { id: 'percentage-change', async run(t) {
    await t.setValue('[data-input]', '200\n250');
    await t.run();
    assert.equal(await t.text(), '+25%');
    await t.setValue('[data-input]', '200\n150');
    await t.run();
    assert.equal(await t.text(), '-25%');
  } },
  { id: 'average', async run(t) {
    await t.setValue('[data-input]', '2 4 4 4 5 5 7 9');
    await t.run();
    assert.equal(await t.text(), 'mean 5, median 4.5');
    const kv = await t.kv();
    assert.equal(kv.Sum, '40');
    assert.equal(kv.Median, '4.5');
    assert.equal(kv.Min, '2');
    assert.equal(kv.Max, '9');
  } },
  { id: 'round-number', async run(t) {
    await t.setValue('[data-input]', '3.14159');
    await t.run();
    assert.equal(await t.text(), '3.14');
    await t.setOpt('places', 4);
    await t.run();
    assert.equal(await t.text(), '3.1416');
  } },
  { id: 'ratio-simplify', async run(t) {
    await t.setValue('[data-input]', '1920:1080');
    await t.run();
    assert.equal(await t.text(), '16:9');
    assert.equal((await t.kv())['As decimal'], '1.7777777778');
  } },
];

export default specs;
