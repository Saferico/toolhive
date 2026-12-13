/* tests/specs/stats.mjs — text statistics.
 * Inputs are short enough to count by hand in the test itself, so each number
 * is checked against the text rather than against the tool's own output. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'sentence-count', async run(t) {
    await t.setValue('[data-input]', 'Hello there. How are you? Fine!');
    await t.run();
    assert.equal(await t.text(), '3 sentences');
    const kv = await t.kv();
    assert.equal(kv.Sentences, '3');
    assert.equal(kv.Words, '6');
    assert.equal(kv['Words per sentence'], '2.00');
    await t.setValue('[data-input]', 'One sentence only');
    await t.run();
    assert.equal(await t.text(), '1 sentence');
  } },
  { id: 'paragraph-count', async run(t) {
    await t.setValue('[data-input]', 'First paragraph.\n\nSecond paragraph.');
    await t.run();
    assert.equal(await t.text(), '2 paragraphs');
    assert.equal((await t.kv()).Words, '4');
  } },
  { id: 'line-count', async run(t) {
    await t.setValue('[data-input]', 'one\ntwo\n\nfour');
    await t.run();
    assert.equal(await t.text(), '4 lines');
    const kv = await t.kv();
    assert.equal(kv['Blank lines'], '1');
    assert.equal(kv.Characters, '13');
  } },
  { id: 'reading-time', async run(t) {
    await t.setValue('[data-input]', 'word '.repeat(400));
    await t.run();
    assert.equal(await t.text(), '2 min 0 s');
    assert.equal((await t.kv()).Words, '400');
    await t.setValue('[data-input]', 'word '.repeat(200));
    await t.run();
    assert.equal(await t.text(), '1 min 0 s');
  } },
  { id: 'unique-word-count', async run(t) {
    await t.setValue('[data-input]', 'one two two three three three');
    await t.run();
    assert.equal(await t.text(), '3 unique words');
    const kv = await t.kv();
    assert.equal(kv.Words, '6');
    assert.equal(kv['Unique ratio'], '0.50');
  } },
  { id: 'average-word-length', async run(t) {
    await t.setValue('[data-input]', 'The quick brown fox');
    await t.run();
    assert.equal(await t.text(), '4.00 letters');
    assert.equal((await t.kv()).Characters, '16');
  } },
  { id: 'longest-word', async run(t) {
    await t.setValue('[data-input]', 'I saw a magnificent elephant today');
    await t.run();
    assert.equal(await t.text(), 'magnificent');
    assert.equal((await t.kv())['Its length'], '11');
    await t.setValue('[data-input]', 'aa bb cc');
    await t.run();
    assert.equal((await t.kv())['All words of that length'], 'aa, bb, cc');
  } },
  { id: 'syllable-count', async run(t) {
    await t.setValue('[data-input]', 'The cat sat on the mat');
    await t.run();
    assert.equal(await t.text(), '6 syllables');
    assert.equal((await t.kv()).Syllables, '6');
    await t.setValue('[data-input]', 'beautiful');
    await t.run();
    assert.equal(await t.text(), '3 syllables');
  } },
  { id: 'readability-score', async run(t) {
    await t.setValue('[data-input]', 'The cat sat on the mat.');
    await t.run();
    // 206.835 - 1.015 * 6 words / 1 sentence - 84.6 * 6 syllables / 6 words
    assert.equal(await t.text(), '116.1');
    const kv = await t.kv();
    assert.equal(kv.Words, '6');
    assert.equal(kv.Sentences, '1');
    assert.equal(kv.Syllables, '6');
  } },
  { id: 'case-count', async run(t) {
    await t.setValue('[data-input]', 'AbC 123!');
    await t.run();
    assert.equal(await t.text(), '2 upper, 1 lower, 3 digits, 1 spaces, 1 punctuation, 0 other');
    assert.equal((await t.kv())['Uppercase letters'], '2');
  } },
  { id: 'digit-count', async run(t) {
    await t.setValue('[data-input]', 'a1b22c333');
    await t.run();
    assert.equal(await t.text(), '6 digits');
    const kv = await t.kv();
    assert.equal(kv.Digits, '6');
    assert.equal(kv['Sum of the digits'], '14');
  } },
  { id: 'punctuation-count', async run(t) {
    await t.setValue('[data-input]', 'Hi, there! How are you?');
    await t.run();
    assert.equal(await t.text(), '3 marks');
    assert.equal((await t.kv())['Punctuation marks'], '3');
  } },
  { id: 'emoji-count', async run(t) {
    await t.setValue('[data-input]', 'hi 😀🎉 there');
    await t.run();
    assert.equal(await t.text(), '2 emoji');
    assert.equal((await t.kv())['Emoji found'], '2');
    await t.setValue('[data-input]', 'no emoji here');
    await t.run();
    assert.equal(await t.text(), '0 emoji');
  } },
];
