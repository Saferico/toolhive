/* tests/specs/random2.mjs — random generators.
 * A random tool cannot be asserted against a fixed value, so each spec pins
 * the properties that make the output correct: exact length, allowed
 * characters, the range, uniqueness, that a shuffle keeps every item, and that
 * two runs differ. The password estimate is checked against arithmetic worked
 * out here: 8 lowercase letters is 8 * log2(26) = 37.6 bits. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'uuid-validate', async run(t) {
    await t.setValue('[data-input]', '550e8400-e29b-41d4-a716-446655440000');
    await t.run();
    assert.equal(await t.text(), 'Valid UUID version 4');
    const kv = await t.kv();
    assert.equal(kv.Variant, 'RFC 4122');
    assert.equal(kv.Valid, 'yes');
    await t.setValue('[data-input]', '550e8400-e29b-11d4-a716-44665544000');
    await t.run();
    assert.equal(await t.text(), 'Not a valid UUID');
    assert.equal((await t.kv()).Valid, 'no');
  } },
  { id: 'nanoid-generate', async run(t) {
    await t.setOpt('length', '21');
    await t.setOpt('count', '5');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 5);
    for (const l of lines) assert.match(l, /^[A-Za-z0-9_-]{21}$/);
    assert.notEqual(lines[0], lines[1]);
    await t.setOpt('length', '8');
    await t.run();
    for (const l of (await t.text()).split('\n')) assert.equal(l.length, 8);
  } },
  { id: 'random-string', async run(t) {
    await t.setOpt('length', '16');
    await t.setOpt('count', '5');
    await t.setOpt('charset', 'digits');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 5);
    for (const l of lines) assert.match(l, /^[0-9]{16}$/);
    await t.setOpt('charset', 'hex');
    await t.run();
    for (const l of (await t.text()).split('\n')) assert.match(l, /^[0-9a-f]{16}$/);
  } },
  { id: 'random-hex-colour', async run(t) {
    await t.setOpt('count', '10');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 10);
    for (const l of lines) assert.match(l, /^#[0-9a-f]{6}$/);
    assert.equal(new Set(lines).size, 10);
  } },
  { id: 'random-date', async run(t) {
    await t.setValue('[data-input]', '2020-01-01\n2020-12-31');
    await t.setOpt('count', '5');
    await t.run();
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 5);
    for (const l of lines) {
      assert.match(l, /^2020-\d{2}-\d{2}$/);
      assert.ok(l >= '2020-01-01' && l <= '2020-12-31');
    }
  } },
  { id: 'shuffle-list', async run(t) {
    await t.setValue('[data-input]', 'Alice\nBob\nCarol\nDave\nErin');
    await t.run();
    const out = (await t.text()).split('\n');
    assert.equal(out.length, 5);
    assert.deepEqual(out.slice().sort(), ['Alice', 'Bob', 'Carol', 'Dave', 'Erin']);
    assert.equal((await t.kv()).Items, '5');
  } },
  { id: 'coin-flip', async run(t) {
    await t.setOpt('count', '10');
    await t.run();
    const flips = (await t.text()).trim().split(/\s+/);
    assert.equal(flips.length, 10);
    for (const f of flips) assert.ok(f === 'heads' || f === 'tails');
    const kv = await t.kv();
    assert.equal(Number(kv.Heads) + Number(kv.Tails), 10);
  } },
  { id: 'lottery-numbers', async run(t) {
    await t.setOpt('picks', '6');
    await t.setOpt('high', '49');
    await t.setOpt('count', '5');
    await t.run();
    const draws = (await t.text()).split('\n');
    assert.equal(draws.length, 5);
    for (const d of draws) {
      const nums = d.trim().split(/\s+/).map(Number);
      assert.equal(nums.length, 6);
      assert.equal(new Set(nums).size, 6);
      for (const n of nums) assert.ok(n >= 1 && n <= 49);
      assert.deepEqual(nums, nums.slice().sort((a, b) => a - b));
    }
  } },
  { id: 'random-bytes', async run(t) {
    await t.setOpt('length', '16');
    await t.setOpt('format', 'hex');
    await t.run();
    assert.match(await t.text(), /^[0-9a-f]{32}$/);
    assert.equal((await t.kv()).Bytes, '16');
    await t.setOpt('length', '8');
    await t.setOpt('format', 'base64');
    await t.run();
    assert.match(await t.text(), /^[A-Za-z0-9+/]{10,12}={0,2}$/);
  } },
  { id: 'passphrase-generate', async run(t) {
    await t.setOpt('words', '4');
    await t.setOpt('sep', '-');
    await t.run();
    const phrase = (await t.text()).trim();
    assert.match(phrase, /^([A-Z][a-z]+-){3}[A-Z][a-z]+[0-9]{2}$/);
    const kv = await t.kv();
    assert.equal(kv.Words, '4');
    assert.ok(Number(kv['Word list']) > 100);
  } },
  { id: 'password-strength', async run(t) {
    await t.setValue('[data-input]', 'abcdefgh');
    await t.run();
    // 8 characters from a 26-letter pool: 8 * log2(26) = 37.6 bits
    assert.equal(await t.text(), '37.6 bits');
    assert.equal((await t.kv())['Character pool'], '26 characters');
    await t.setValue('[data-input]', 'Tr0ub4dor&3');
    await t.run();
    // 11 characters from a 95-character pool: 11 * log2(95) = 72.3 bits
    assert.equal(await t.text(), '72.3 bits');
    assert.equal((await t.kv()).Verdict, 'very strong');
  } },
];
