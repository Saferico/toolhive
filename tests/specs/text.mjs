/* tests/specs/text.mjs — text in, text out, checked against expected strings. */
import assert from 'node:assert/strict';

const CASES = [
  ['case-upper', 'Hello World', {}, 'HELLO WORLD'],
  ['case-lower', 'Hello World', {}, 'hello world'],
  ['case-title', 'hello world again', {}, 'Hello World Again'],
  ['case-sentence', 'hello world. bye now', {}, 'Hello world. Bye now'],
  ['case-camel', 'hello big world', {}, 'helloBigWorld'],
  ['case-pascal', 'hello big world', {}, 'HelloBigWorld'],
  ['case-snake', 'Hello Big World', {}, 'hello_big_world'],
  ['case-kebab', 'Hello Big World', {}, 'hello-big-world'],
  ['case-constant', 'hello big world', {}, 'HELLO_BIG_WORLD'],
  ['case-dot', 'Hello Big World', {}, 'hello.big.world'],
  ['case-alternating', 'abcdef', {}, 'AbCdEf'],
  ['case-inverse', 'aBcD', {}, 'AbCd'],
  ['text-reverse', 'abc', {}, 'cba'],
  ['text-reverse-words', 'one two three', {}, 'three two one'],
  ['sort-lines', 'banana\napple\ncherry', { by: 'text' }, 'apple\nbanana\ncherry'],
  ['remove-duplicates', 'a\nb\na\nc\nb', { trim: true }, 'a\nb\nc'],
  ['remove-blank-lines', 'a\n\nb\n  \nc', {}, 'a\nb\nc'],
  ['remove-line-breaks', 'one\ntwo\nthree', { sep: ' ' }, 'one two three'],
  ['remove-extra-spaces', '  a   b  \n c  ', {}, 'a b\nc'],
  ['trim-lines', '  a  \n  b  ', {}, 'a\nb'],
  ['add-line-numbers', 'a\nb', { start: 1, sep: '. ' }, '1. a\n2. b'],
  ['add-prefix-suffix', 'a\nb', { prefix: '> ', suffix: '' }, '> a\n> b'],
  ['find-replace', 'Hello world hello', { find: 'hello', with: 'bye', ci: true }, 'bye world bye'],
  ['extract-emails', 'write to ada@example.com or grace@navy.mil', {}, 'ada@example.com\ngrace@navy.mil'],
  ['extract-urls', 'see https://example.com/a and http://x.test', {}, 'https://example.com/a\nhttp://x.test'],
  ['extract-numbers', 'a 12 b 3.5 c -7', { decimals: true }, '12\n3.5\n-7'],
  ['text-to-slug', 'Hello, World! 2026', { sep: '-' }, 'hello-world-2026'],
  ['remove-punctuation', 'Hi, there! (yes)', {}, 'Hi there yes'],
  ['text-to-char-codes', 'ABC', { base: '10' }, '65 66 67'],
  ['char-codes-to-text', '65 66 67', { base: '10' }, 'ABC'],
  ['text-truncate', 'abcdefghij', { max: 5, ellipsis: true }, 'abcde…'],
  ['wrap-text', 'one two three four five', { width: 9 }, 'one two\nthree\nfour five'],
  ['text-split', 'a, b, c', { delim: ',' }, 'a\nb\nc'],
  ['text-join', 'a\nb\nc', { delim: ', ' }, 'a, b, c'],
  ['lines-to-html-list', 'one\ntwo', { ordered: false }, '<ul>\n  <li>one</li>\n  <li>two</li>\n</ul>'],
];

const specs = CASES.map(([id, input, opts, expect]) => ({
  id,
  async run(t) {
    await t.setValue('[data-input]', input);
    for (const [k, v] of Object.entries(opts)) await t.setOpt(k, v);
    await t.run();
    const out = await t.text();
    assert.equal(out.trimEnd(), expect);
  },
}));

specs.push({
  id: 'word-count',
  async run(t) {
    await t.setValue('[data-input]', 'One two three. Four five!\n\nSecond paragraph here.');
    await t.page.waitForFunction(() => {
      const rows = [...document.querySelectorAll('.kv .kv-row')];
      const w = rows.find((r) => r.querySelector('dt')?.textContent === 'Words');
      return w && w.querySelector('dd')?.textContent !== '0';
    }, { timeout: 5000 });
    const kv = await t.kv();
    const input = 'One two three. Four five!\n\nSecond paragraph here.';
    assert.equal(kv.Words, '8');
    assert.equal(kv.Characters, String(input.length), 'characters must equal the plain length of the input');
    assert.equal(kv['Characters (no spaces)'], String(input.replace(/\s/g, '').length));
    assert.equal(kv.Lines, String(input.split('\n').length));
    assert.equal(kv.Sentences, '3');
    assert.equal(kv.Paragraphs, '2');
    assert.match(kv['Reading time'], /^(\d+ s|\d+ min)$/);
  },
});

specs.push({
  id: 'character-count',
  async run(t) {
    await t.setValue('[data-input]', 'abc def');
    await t.page.waitForFunction(() => {
      const rows = [...document.querySelectorAll('.kv .kv-row')];
      const w = rows.find((r) => r.querySelector('dt')?.textContent === 'Characters');
      return w && w.querySelector('dd')?.textContent === '7';
    }, { timeout: 5000 });
    const kv = await t.kv();
    assert.equal(kv.Characters, '7');
    assert.equal(kv['Without spaces'], '6');
    assert.equal(kv['Bytes (UTF-8)'], '7');
  },
});

specs.push({
  id: 'word-frequency',
  async run(t) {
    await t.setValue('[data-input]', 'apple pear apple apple pear plum');
    await t.setOpt('count', '3');
    await t.run();
    const out = await t.text();
    const lines = out.trim().split('\n');
    assert.match(lines[0], /^apple\s+3$/);
    assert.match(lines[1], /^pear\s+2$/);
    assert.match(lines[2], /^plum\s+1$/);
  },
});

specs.push({
  id: 'letter-frequency',
  async run(t) {
    await t.setValue('[data-input]', 'aaabbc');
    await t.run();
    assert.match((await t.text()).trim().split('\n')[0], /^a\s+3$/);
  },
});

specs.push({
  id: 'text-palindrome',
  async run(t) {
    await t.setValue('[data-input]', 'A man, a plan, a canal: Panama');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Palindrome, 'yes');
  },
});

export const specs2 = specs;
export default specs;
