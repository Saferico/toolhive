/* tests/specs/extra.mjs — encoders and converters, exact values both directions. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'hex-encode', async run(t) {
    await t.setValue('[data-input]', 'Hi');
    await t.run();
    assert.equal(await t.text(), '4869');
    assert.equal((await t.kv()).Bytes, '2');
  } },
  { id: 'hex-decode', async run(t) {
    await t.setValue('[data-input]', '4869');
    await t.run();
    assert.equal(await t.text(), 'Hi');
  } },
  { id: 'text-to-binary', async run(t) {
    await t.setValue('[data-input]', 'Hi');
    await t.run();
    assert.equal(await t.text(), '01001000 01101001');
  } },
  { id: 'binary-to-text', async run(t) {
    await t.setValue('[data-input]', '01001000 01101001');
    await t.run();
    assert.equal(await t.text(), 'Hi');
  } },
  { id: 'json-escape', async run(t) {
    await t.setValue('[data-input]', 'He said "hi"');
    await t.run();
    assert.equal(await t.text(), 'He said \\"hi\\"');
  } },
  { id: 'json-unescape', async run(t) {
    await t.setValue('[data-input]', 'He said \\"hi\\"');
    await t.run();
    assert.equal(await t.text(), 'He said "hi"');
  } },
  { id: 'csv-to-tsv', async run(t) {
    await t.setValue('[data-input]', 'a,b\n1,"x,y"');
    await t.run();
    assert.equal(await t.text(), 'a\tb\n1\tx,y');
    assert.equal((await t.kv()).Columns, '2');
  } },
  { id: 'date-format-convert', async run(t) {
    await t.setValue('[data-input]', '2024-03-05');
    await t.run();
    assert.equal(await t.text(), '05/03/2024');
    await t.setOpt('style', 'mdy');
    await t.run();
    assert.equal(await t.text(), '03/05/2024');
    await t.setOpt('style', 'long');
    await t.run();
    assert.equal(await t.text(), '5 March 2024');
  } },
  { id: 'prime-check', async run(t) {
    await t.setValue('[data-input]', '97');
    await t.run();
    assert.equal(await t.text(), '97 is prime');
    assert.equal((await t.kv()).Prime, 'yes');
    await t.setValue('[data-input]', '12');
    await t.run();
    assert.equal(await t.text(), '12 is not prime');
    assert.equal((await t.kv())['Prime factors'], '2 × 2 × 3');
  } },
  { id: 'path-split', async run(t) {
    await t.setValue('[data-input]', '/home/user/report.pdf');
    await t.run();
    assert.equal(await t.text(), 'report.pdf');
    const kv = await t.kv();
    assert.equal(kv.Directory, '/home/user');
    assert.equal(kv.Extension, 'pdf');
    assert.equal(kv['Base name'], 'report');
  } },
];

export default specs;
