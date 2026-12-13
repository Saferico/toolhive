/* tests/specs/words.mjs — number words, Roman numerals, Morse, Caesar, wrapping. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'number-to-words', async run(t) {
    await t.open('number-to-words');
    await t.setValue('[data-input]', '1234');
    await t.run();
    assert.equal(await t.text(), 'one thousand two hundred thirty-four');
    assert.equal((await t.kv()).Digits, '1,234');

    await t.setValue('[data-input]', '1000000');
    await t.run();
    assert.equal(await t.text(), 'one million');

    await t.setValue('[data-input]', '-5');
    await t.run();
    assert.equal(await t.text(), 'minus five');

    await t.setValue('[data-input]', '0');
    await t.run();
    assert.equal(await t.text(), 'zero');

    await t.setOpt('lang', 'ar');
    await t.setValue('[data-input]', '1234');
    await t.run();
    assert.equal(await t.text(), 'ألف ومئتان وأربعة وثلاثون');

    for (const [n, want] of [['2000', 'ألفان'], ['3000', 'ثلاثة آلاف'], ['11', 'أحد عشر'], ['250', 'مئتان وخمسون'], ['1000000', 'مليون']]) {
      await t.setValue('[data-input]', n);
      await t.run();
      assert.equal(await t.text(), want, `arabic ${n}`);
    }

    await t.setValue('[data-input]', '12.5');
    await mustFail(t, /whole number/);
    await t.setOpt('lang', 'en');
    await t.setValue('[data-input]', '1234');
    await t.run();
    assert.equal(await t.text(), 'one thousand two hundred thirty-four');
  } },

  { id: 'roman-numerals', async run(t) {
    await t.open('roman-numerals');
    for (const [input, want] of [['1987', 'MCMLXXXVII'], ['4', 'IV'], ['3999', 'MMMCMXCIX'], ['MCMLXXXVII', '1987'], ['XLII', '42'], ['mmxxvi', '2026']]) {
      await t.setValue('[data-input]', input);
      await t.run();
      assert.equal(await t.text(), want, `roman ${input}`);
    }
    await t.setValue('[data-input]', '4000');
    await mustFail(t, /1 to 3999/);
    await t.setValue('[data-input]', 'IIII');
    await mustFail(t, /Roman/);
    await t.setValue('[data-input]', '1987');
    await t.run();
    await t.shot('roman-numerals');
  } },

  { id: 'morse-code', async run(t) {
    await t.open('morse-code');
    await t.setValue('[data-input]', 'SOS');
    await t.run();
    assert.equal(await t.text(), '... --- ...');

    await t.setValue('[data-input]', 'HELLO WORLD');
    await t.run();
    assert.equal(await t.text(), '.... . .-.. .-.. --- / .-- --- .-. .-.. -..');

    await t.setValue('[data-input]', '... --- ...');
    await t.run();
    assert.equal(await t.text(), 'SOS');

    await t.setValue('[data-input]', '-.-. .- -');
    await t.run();
    assert.equal(await t.text(), 'CAT');

    await t.setValue('[data-input]', 'SOS');
    await t.run();
    await t.shot('morse-code');
  } },

  { id: 'caesar-cipher', async run(t) {
    await t.open('caesar-cipher');
    await t.setValue('[data-input]', 'Hello, World!');
    await t.run();
    assert.equal(await t.text(), 'Uryyb, Jbeyq!');

    await t.setValue('[data-input]', 'Uryyb, Jbeyq!');
    await t.setOpt('dir', 'decode');
    await t.run();
    assert.equal(await t.text(), 'Hello, World!');

    await t.setOpt('dir', 'encode');
    await t.setOpt('shift', 3);
    await t.setValue('[data-input]', 'abc XYZ');
    await t.run();
    assert.equal(await t.text(), 'def ABC');

    await t.setOpt('shift', 13);
    await t.setValue('[data-input]', 'The quick brown fox jumps over the lazy dog');
    await t.run();
    assert.equal(await t.text(), 'Gur dhvpx oebja sbk whzcf bire gur ynml qbt');
    await t.shot('caesar-cipher');
  } },

];
