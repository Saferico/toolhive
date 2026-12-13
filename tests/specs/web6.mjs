/* tests/specs/web6.mjs — every colour format, Easter dates, compound interest. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'colour-all', async run(t) {
    await t.open('colour-all');
    await t.setValue('[data-input]', '#ff0000');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Hex'], '#ff0000');
    assert.equal(kv['RGB'], 'rgb(255, 0, 0)');
    assert.equal(kv['HSL'], 'hsl(0, 100%, 50%)');
    assert.equal(kv['HSV'], 'hsv(0, 100%, 100%)');
    assert.equal(kv['CMYK'], 'cmyk(0%, 100%, 100%, 0%)');

    await t.setValue('[data-input]', '#3366cc');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['RGB'], 'rgb(51, 102, 204)');
    assert.equal(kv['HSL'], 'hsl(220, 60%, 50%)');
    assert.equal(kv['HSV'], 'hsv(220, 75%, 80%)');
    assert.equal(kv['CMYK'], 'cmyk(75%, 50%, 0%, 20%)');

    await t.setValue('[data-input]', '#000000');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['HSL'], 'hsl(0, 0%, 0%)');
    assert.equal(kv['CMYK'], 'cmyk(0%, 0%, 0%, 100%)');

    await t.setValue('[data-input]', '#abc');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Hex'], '#aabbcc');
    assert.equal(kv['RGB'], 'rgb(170, 187, 204)');

    await t.setValue('[data-input]', 'not a colour');
    await mustFail(t, /hex colour/);
    await t.setValue('[data-input]', '#3366cc');
    await t.run();
    await t.shot('colour-all');
  } },

  { id: 'easter', async run(t) {
    await t.open('easter');
    await t.setValue('[data-input]', '2026');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Western Easter'], 'April 5');
    assert.equal(kv['Orthodox Easter'], 'April 12');
    assert.equal(kv['Weeks apart'], '1');
    assert.equal(await t.text(), 'Western Easter: 2026-04-05 (April 5)\nOrthodox Easter: 2026-04-12 (April 12)');

    await t.setValue('[data-input]', '2024');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Western Easter'], 'March 31');
    assert.equal(kv['Orthodox Easter'], 'May 5');
    assert.equal(kv['Weeks apart'], '5');

    await t.setValue('[data-input]', '2025');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Western Easter'], 'April 20');
    assert.equal(kv['Orthodox Easter'], 'April 20');
    assert.equal(kv['Weeks apart'], '0');

    await t.setValue('[data-input]', '2038');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Western Easter'], 'April 25');

    await t.setValue('[data-input]', '1200');
    await mustFail(t, /between 1583 and 4099/);
    await t.setValue('[data-input]', '2026');
    await t.run();
    await t.shot('easter');
  } },

  { id: 'compound-interest', async run(t) {
    await t.open('compound-interest');
    await t.setValue('[data-input]', '1000');
    await t.setOpt('rate', 10);
    await t.setOpt('years', 2);
    await t.setOpt('per', '1');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Final amount'], '1,210.00');
    assert.equal(kv['Interest earned'], '210.00');
    assert.equal(kv['Effective yearly rate'], '10.00%');

    await t.setOpt('per', '2');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Final amount'], '1,215.51');
    assert.equal(kv['Effective yearly rate'], '10.25%');

    await t.setOpt('per', '12');
    await t.setOpt('rate', 12);
    await t.setOpt('years', 1);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Final amount'], '1,126.83');
    assert.equal(kv['Interest earned'], '126.83');
    assert.equal(kv['Effective yearly rate'], '12.68%');

    await t.setValue('[data-input]', '5,000');
    await t.setOpt('rate', 6);
    await t.setOpt('years', 5);
    await t.setOpt('per', '4');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Final amount'], '6,734.28');
    assert.equal(kv['Interest earned'], '1,734.28');
    assert.equal(kv['Effective yearly rate'], '6.14%');

    await t.setValue('[data-input]', '0');
    await mustFail(t, /positive numbers/);
    await t.setValue('[data-input]', '1000');
    await t.setOpt('rate', 5);
    await t.setOpt('years', 10);
    await t.setOpt('per', '12');
    await t.run();
    await t.shot('compound-interest');
  } },
];

export default specs;
