/* tests/specs/thin2.mjs — working days, colour names, gradients, CSV columns. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'business-days', async run(t) {
    await t.open('business-days');
    await t.setValue('[data-input]', '2026-12-11\n2026-12-14');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Working days'], '1');
    assert.equal(kv['Days in between'], '3');
    assert.equal(kv['Weekend days'], '2');
    await t.setOpt('include', true);
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Working days'], '2');
    assert.equal(kv['Days in between'], '4');
    await t.setValue('[data-input]', '2026-12-14\n2026-12-18');
    await t.run();
    assert.equal((await t.kv())['Working days'], '5');
    await t.setValue('[data-input]', '2026-12-31\n2027-01-04');
    await t.run();
    assert.equal((await t.kv())['Working days'], '3');
    await t.setValue('[data-input]', '2027-01-04\n2026-12-31');
    await mustFail(t, /before the first/);
    await t.setValue('[data-input]', '2026-12-31\n2027-01-04');
    await t.run();
    await t.shot('business-days');
  } },

  { id: 'colour-name', async run(t) {
    await t.open('colour-name');
    await t.setValue('[data-input]', '#ff0000');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Nearest name'], 'red #ff0000');
    assert.equal(kv['Exact match'], 'Yes');
    assert.equal(kv.Distance, '0.0');
    await t.setValue('[data-input]', '#fe0101');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Nearest name'], 'red #ff0000');
    assert.equal(kv['Exact match'], 'No, it is a near match');
    assert.ok(Number(kv.Distance) > 0);
    await t.setValue('[data-input]', '#36c');
    await t.run();
    assert.equal((await t.kv())['Nearest name'], 'royalblue #4169e1');
    await t.setValue('[data-input]', 'blue-ish');
    await mustFail(t, /hex colour/);
    await t.setValue('[data-input]', '#3366cc');
    await t.run();
    await t.shot('colour-name');
  } },

  { id: 'css-gradient', async run(t) {
    await t.open('css-gradient');
    await t.setValue('[data-input]', '#3366cc\n#7c3aed');
    await t.run();
    assert.equal(await t.text(), 'background: linear-gradient(135deg, #3366cc 0%, #7c3aed 100%);');
    await t.setOpt('angle', 45);
    await t.run();
    assert.equal(await t.text(), 'background: linear-gradient(45deg, #3366cc 0%, #7c3aed 100%);');
    await t.setOpt('type', 'radial');
    await t.run();
    assert.equal(await t.text(), 'background: radial-gradient(circle, #3366cc 0%, #7c3aed 100%);');
    await t.setValue('[data-input]', '#000000\n#ff0000\n#ffffff');
    await t.setOpt('type', 'linear');
    await t.run();
    assert.equal(await t.text(), 'background: linear-gradient(45deg, #000000 0%, #ff0000 50%, #ffffff 100%);');
    await t.setValue('[data-input]', 'red\nblue');
    await mustFail(t, /hex colours/);
    await t.setValue('[data-input]', '#3366cc\n#7c3aed');
    await t.run();
    await t.shot('css-gradient');
  } },

  { id: 'csv-columns', async run(t) {
    await t.open('csv-columns');
    await t.setValue('[data-input]', 'name,city,age\nAda,London,36\n"Grace, H",New York,45');
    await t.run();
    assert.equal(await t.text(), 'name,age\nAda,36\n"Grace, H",45');
    const kv = await t.kv();
    assert.equal(kv['Columns kept'], 'name, age');
    assert.equal(kv['Data rows'], '2');
    await t.setOpt('columns', 'city');
    await t.run();
    assert.equal(await t.text(), 'city\nLondon\nNew York');
    await t.setOpt('columns', 'salary');
    await mustFail(t, /No column is called salary/);
    await t.setOpt('columns', 'name,city');
    await t.run();
    assert.equal(await t.text(), 'name,city\nAda,London\n"Grace, H",New York');
    await t.shot('csv-columns');
  } },
];
