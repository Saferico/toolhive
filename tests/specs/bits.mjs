/* tests/specs/bits.mjs — regular expressions, bits and bytes.
 * Each expected value is worked out in the comment beside it, so the test
 * proves the arithmetic rather than recording it. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'regex-test', async run(t) {
    await t.setValue('[data-input]', 'The rain in Spain');
    await t.setOpt('pattern', 'ain');
    await t.setOpt('flags', 'g');
    await t.run();
    assert.equal(await t.text(), 'Match');
    const kv = await t.kv();
    assert.equal(kv.Matches, '2');
    assert.equal(kv['First match at'], '5');
    await t.setValue('[data-input]', 'The rain in Spain');
    await t.setOpt('pattern', 'xyz');
    await t.run();
    assert.equal(await t.text(), 'No match');
  } },
  { id: 'regex-extract', async run(t) {
    await t.setValue('[data-input]', 'a1 b22 c333');
    await t.setOpt('pattern', '\\d+');
    await t.setOpt('flags', 'g');
    await t.run();
    assert.equal(await t.text(), '1\n22\n333');
    assert.equal((await t.kv()).Matches, '3');
    await t.setValue('[data-input]', 'id=7 id=42');
    await t.setOpt('pattern', 'id=(\\d+)');
    await t.setOpt('groups', true);
    await t.run();
    assert.equal(await t.text(), 'id=7\t7\nid=42\t42');
  } },
  { id: 'regex-replace', async run(t) {
    await t.setValue('[data-input]', 'a1 b22 c333');
    await t.setOpt('pattern', '\\d+');
    await t.setOpt('flags', 'g');
    await t.setOpt('replacement', '#');
    await t.run();
    assert.equal(await t.text(), 'a# b# c#');
    await t.setOpt('pattern', '(\\w)(\\d+)');
    await t.setOpt('replacement', '$2$1');
    await t.run();
    assert.equal(await t.text(), '1a 22b 333c');
  } },
  { id: 'regex-split', async run(t) {
    await t.setValue('[data-input]', 'a, b; c');
    await t.setOpt('pattern', '[,;]\\s*');
    await t.setOpt('flags', 'g');
    await t.run();
    assert.equal(await t.text(), 'a\nb\nc');
    assert.equal((await t.kv()).Parts, '3');
  } },
  { id: 'regex-count', async run(t) {
    await t.setValue('[data-input]', 'a1 b22 c333');
    await t.setOpt('pattern', '\\d');
    await t.setOpt('flags', 'g');
    await t.run();
    assert.equal(await t.text(), '6');
  } },
  { id: 'regex-escape', async run(t) {
    await t.setValue('[data-input]', 'a.b*c');
    await t.run();
    assert.equal(await t.text(), 'a\\.b\\*c');
    assert.equal((await t.kv())['Escaped characters'], '2');
  } },

  { id: 'bitwise-calculator', async run(t) {
    await t.setValue('[data-input]', '12, 10');
    await t.setOpt('op', 'and');
    await t.run();
    assert.equal(await t.text(), '12 AND 10 = 8');
    const kv = await t.kv();
    assert.equal(kv.Hex, '0x8');
    assert.equal(kv.Binary, '1000');
    await t.setOpt('op', 'xor');
    await t.run();
    assert.equal(await t.text(), '12 XOR 10 = 6');
    await t.setValue('[data-input]', '1, 4');
    await t.setOpt('op', 'shl');
    await t.run();
    assert.equal(await t.text(), '1 << 4 = 16');
  } },
  { id: 'bit-count', async run(t) {
    await t.setValue('[data-input]', '255');
    await t.run();
    assert.equal(await t.text(), '8 bits set');
    assert.equal((await t.kv())['Bit length'], '8');
    await t.setValue('[data-input]', '0x0f');
    await t.run();
    assert.equal(await t.text(), '4 bits set');
  } },
  { id: 'bit-reverse', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('width', '8');
    await t.run();
    assert.equal(await t.text(), '128');
    assert.equal((await t.kv()).Before, '00000001');
    await t.setValue('[data-input]', '0b11000000');
    await t.run();
    assert.equal(await t.text(), '3');
    assert.equal((await t.kv()).After, '00000011');
  } },
  { id: 'byte-swap', async run(t) {
    await t.setValue('[data-input]', '0x12345678');
    await t.run();
    assert.equal(await t.text(), '0x78563412');
    assert.equal((await t.kv()).Decimal, '2018915346');
  } },
  { id: 'twos-complement', async run(t) {
    await t.setValue('[data-input]', '-1');
    await t.setOpt('width', '8');
    await t.run();
    assert.equal(await t.text(), '11111111');
    assert.equal((await t.kv()).Hex, '0xff');
    await t.setValue('[data-input]', '-128');
    await t.run();
    assert.equal(await t.text(), '10000000');
  } },
  { id: 'hex-dump', async run(t) {
    await t.setValue('[data-input]', 'Hi');
    await t.run();
    assert.equal(await t.text(), '00000000  48 69  |Hi|');
    assert.equal((await t.kv()).Bytes, '2');
  } },
  { id: 'bytes-to-bits', async run(t) {
    await t.setValue('[data-input]', 'AB');
    await t.setOpt('group', true);
    await t.run();
    assert.equal(await t.text(), '01000001 01000010');
    assert.equal((await t.kv()).Bits, '16');
    await t.setOpt('group', false);
    await t.run();
    assert.equal(await t.text(), '0100000101000010');
  } },
];
