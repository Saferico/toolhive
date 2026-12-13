/* tests/specs/radix2.mjs — single-direction base conversion.
 * Values are checked against the decimal the digits actually mean, including a
 * 64-bit case that would lose precision in a 32-bit parseInt. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'binary-to-decimal', async run(t) {
    await t.setValue('[data-input]', '11111111');
    await t.run();
    assert.equal(await t.text(), '11111111 (binary) = 255 (decimal)');
    const kv = await t.kv();
    assert.equal(kv.Decimal, '255');
    assert.equal(kv['Bits in the value'], '8');
  } },
  { id: 'decimal-to-binary', async run(t) {
    await t.setValue('[data-input]', '255');
    await t.run();
    assert.equal(await t.text(), '255 (decimal) = 11111111 (binary)');
    assert.equal((await t.kv())['Bits in the value'], '8');
    await t.setValue('[data-input]', '2');
    await t.run();
    assert.equal(await t.text(), '2 (decimal) = 10 (binary)');
  } },
  { id: 'decimal-to-hex', async run(t) {
    await t.setValue('[data-input]', '48879');
    await t.run();
    assert.equal(await t.text(), '48879 (decimal) = beef (hexadecimal)');
    assert.equal((await t.kv()).Hexadecimal, 'beef');
  } },
  { id: 'hex-to-decimal', async run(t) {
    await t.setValue('[data-input]', 'deadbeef');
    await t.run();
    assert.equal(await t.text(), 'deadbeef (hexadecimal) = 3735928559 (decimal)');
    assert.equal((await t.kv())['Bits in the value'], '32');
    await t.setValue('[data-input]', 'ffffffffffffffff');
    await t.run();
    assert.equal(await t.text(), 'ffffffffffffffff (hexadecimal) = 18446744073709551615 (decimal)');
  } },
  { id: 'decimal-to-octal', async run(t) {
    await t.setValue('[data-input]', '255');
    await t.run();
    assert.equal(await t.text(), '255 (decimal) = 377 (octal)');
    assert.equal((await t.kv()).Octal, '377');
  } },
  { id: 'octal-to-decimal', async run(t) {
    await t.setValue('[data-input]', '777');
    await t.run();
    assert.equal(await t.text(), '777 (octal) = 511 (decimal)');
    assert.equal((await t.kv()).Decimal, '511');
  } },
  { id: 'binary-to-hex', async run(t) {
    await t.setValue('[data-input]', '1111111111111111');
    await t.run();
    assert.equal(await t.text(), '1111111111111111 (binary) = ffff (hexadecimal)');
    assert.equal((await t.kv()).Decimal, '65535');
    await t.setValue('[data-input]', '102');
    await assert.rejects(() => t.run(), /tool error/);
  } },
  { id: 'hex-to-binary', async run(t) {
    await t.setValue('[data-input]', '0xff');
    await t.run();
    assert.equal(await t.text(), 'ff (hexadecimal) = 11111111 (binary)');
    assert.equal((await t.kv()).Octal, '377');
  } },
];
