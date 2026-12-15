/* tools/text/lines4.mjs — trim the middle, filter words, join and list-ify lines. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);
const nonEmpty = (t) => linesOf(t).filter((l) => l.trim() !== '');

export const tools = {
  'text-truncate-middle': textTool({
    input: { rows: 6, placeholder: 'A very long line that should keep its start and its end' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      max: F('Longest line (characters)', 'أطول سطر (أحرف)'),
      cut: F('Lines shortened', 'الأسطر المختصرة'),
      empty: F('Nothing to shorten', 'لا شيء للاختصار'),
    },
    options: [{ name: 'max', type: 'number', value: 40, min: 5, max: 1000, label: F('Longest line', 'أطول سطر') }],
    run(text, o, ctx) {
      const lines = linesOf(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const max = Math.max(5, Number(o.max) || 40);
      let cut = 0;
      const done = lines.map((l) => {
        if (l.length <= max) return l;
        cut++;
        const head = Math.ceil((max - 1) / 2);
        const tail = max - 1 - head;
        return `${l.slice(0, head)}…${tail ? l.slice(-tail) : ''}`;
      });
      return out(done.join('\n'), ctx.s('cut') + ': ' + cut, { name: 'short.txt', kv: [[ctx.s('cut'), String(cut)]] });
    },
  }),

  'remove-non-ascii': textTool({
    input: { rows: 6, placeholder: 'café “quoted” — plain' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      keep: F('Keep line breaks', 'أبقِ فواصل الأسطر'),
      removed: F('Characters removed', 'الأحرف المحذوفة'),
      empty: F('Nothing left after cleaning', 'لم يبق شيء بعد التنظيف'),
    },
    options: [{ name: 'keep', type: 'checkbox', value: true, label: F('Keep line breaks', 'أبقِ فواصل الأسطر') }],
    run(text, o, ctx) {
      const before = String(text);
      const cleaned = o.keep ? before.replace(/[^\x09\x0a\x0d\x20-\x7e]/g, '') : before.replace(/[^\x20-\x7e]/g, '');
      if (!cleaned.trim()) throw new Error(ctx.s('empty'));
      return out(cleaned, ctx.s('removed') + ': ' + (before.length - cleaned.length), { name: 'ascii.txt', kv: [[ctx.s('removed'), String(before.length - cleaned.length)]] });
    },
  }),

  'extract-numbers-only': textTool({
    input: { rows: 6, placeholder: 'Order 3 costs 12.50 on day 7' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      decimals: F('Keep decimals', 'أبقِ الكسور'),
      count: F('Numbers found', 'الأرقام الموجودة'),
      empty: F('No numbers in that text', 'لا أرقام في هذا النص'),
    },
    options: [{ name: 'decimals', type: 'checkbox', value: true, label: F('Keep decimals', 'أبقِ الكسور') }],
    run(text, o, ctx) {
      const re = o.decimals ? /-?\d+(?:\.\d+)?/g : /-?\d+/g;
      const found = String(text).match(re) || [];
      if (!found.length) throw new Error(ctx.s('empty'));
      return out(found.join('\n'), ctx.s('count') + ': ' + found.length, { name: 'numbers.txt', kv: [[ctx.s('count'), String(found.length)]] });
    },
  }),

  'strip-numbers': textTool({
    input: { rows: 6, placeholder: 'Order 3 costs 12.50' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      tidy: F('Tidy the spaces left behind', 'رتّب المسافات المتبقية'),
      removed: F('Digits removed', 'الأرقام المحذوفة'),
      empty: F('Nothing left after removing digits', 'لم يبق شيء بعد حذف الأرقام'),
    },
    options: [{ name: 'tidy', type: 'checkbox', value: true, label: F('Tidy the spaces left behind', 'رتّب المسافات') }],
    run(text, o, ctx) {
      const before = String(text);
      let cleaned = before.replace(/\d/g, '');
      if (o.tidy) cleaned = cleaned.replace(/[ \t]{2,}/g, ' ').replace(/ +$/gm, '');
      if (!cleaned.trim()) throw new Error(ctx.s('empty'));
      return out(cleaned, ctx.s('removed') + ': ' + (before.match(/\d/g) || []).length, { name: 'no-digits.txt', kv: [[ctx.s('removed'), String((before.match(/\d/g) || []).length)]] });
    },
  }),

  'lines-with-word': textTool({
    input: { rows: 8, placeholder: 'keep this line\ndrop that one' },
    strings: {
      label: F('Paste the lines', 'الصق الأسطر'),
      word: F('Keep lines containing', 'أبقِ الأسطر التي تحتوي'),
      case: F('Ignore case', 'تجاهل حالة الأحرف'),
      kept: F('Lines kept', 'الأسطر المحفوظة'),
      empty: F('No line contains that word', 'لا سطر يحتوي هذه الكلمة'),
      noword: F('Write a word to look for', 'اكتب كلمة للبحث'),
    },
    options: [
      { name: 'word', type: 'text', value: '', label: F('Keep lines containing', 'أبقِ الأسطر التي تحتوي') },
      { name: 'case', type: 'checkbox', value: true, label: F('Ignore case', 'تجاهل حالة الأحرف') },
    ],
    run(text, o, ctx) {
      const word = String(o.word || '').trim();
      if (!word) throw new Error(ctx.s('noword'));
      const needle = o.case ? word.toLowerCase() : word;
      const kept = nonEmpty(text).filter((l) => (o.case ? l.toLowerCase() : l).includes(needle));
      if (!kept.length) throw new Error(ctx.s('empty'));
      return out(kept.join('\n'), ctx.s('kept') + ': ' + kept.length, { name: 'lines.txt', kv: [[ctx.s('kept'), String(kept.length)]] });
    },
  }),

  'lines-without-word': textTool({
    input: { rows: 8, placeholder: 'keep this line\ndrop that one' },
    strings: {
      label: F('Paste the lines', 'الصق الأسطر'),
      word: F('Drop lines containing', 'احذف الأسطر التي تحتوي'),
      case: F('Ignore case', 'تجاهل حالة الأحرف'),
      kept: F('Lines kept', 'الأسطر المحفوظة'),
      empty: F('Every line contained that word', 'كل الأسطر تحتوي هذه الكلمة'),
      noword: F('Write a word to drop', 'اكتب كلمة للحذف'),
    },
    options: [
      { name: 'word', type: 'text', value: '', label: F('Drop lines containing', 'احذف الأسطر التي تحتوي') },
      { name: 'case', type: 'checkbox', value: true, label: F('Ignore case', 'تجاهل حالة الأحرف') },
    ],
    run(text, o, ctx) {
      const word = String(o.word || '').trim();
      if (!word) throw new Error(ctx.s('noword'));
      const needle = o.case ? word.toLowerCase() : word;
      const kept = nonEmpty(text).filter((l) => !(o.case ? l.toLowerCase() : l).includes(needle));
      if (!kept.length) throw new Error(ctx.s('empty'));
      return out(kept.join('\n'), ctx.s('kept') + ': ' + kept.length, { name: 'lines.txt', kv: [[ctx.s('kept'), String(kept.length)]] });
    },
  }),

  'text-mirror': textTool({
    input: { rows: 6, placeholder: 'hello\nworld' },
    strings: {
      label: F('Paste the lines', 'الصق الأسطر'),
      lines: F('Lines', 'الأسطر'),
      empty: F('Nothing to mirror', 'لا شيء للعكس'),
    },
    run(text, o, ctx) {
      const lines = linesOf(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const done = lines.map((l) => [...l].reverse().join(''));
      return out(done.join('\n'), ctx.s('lines') + ': ' + lines.length, { name: 'mirrored.txt', kv: [[ctx.s('lines'), String(lines.length)]] });
    },
  }),

  'text-join-with': textTool({
    input: { rows: 8, placeholder: 'Ali\nSara\nOmar' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      sep: F('Join with', 'اضم بـ'),
      count: F('Items', 'العناصر'),
      empty: F('No items found', 'لم أجد عناصر'),
    },
    options: [{ name: 'sep', type: 'text', value: ', ', label: F('Join with', 'اضم بـ') }],
    run(text, o, ctx) {
      const items = nonEmpty(text).map((l) => l.trim());
      if (!items.length) throw new Error(ctx.s('empty'));
      const body = items.join(String(o.sep ?? ', '));
      return out(body, ctx.s('count') + ': ' + items.length, { name: 'joined.txt', kv: [[ctx.s('count'), String(items.length)]] });
    },
  }),

  'text-first-words': textTool({
    input: { rows: 8, placeholder: 'the first three words here' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      n: F('How many words per line', 'كم كلمة في كل سطر'),
      lines: F('Lines', 'الأسطر'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    options: [{ name: 'n', type: 'number', value: 3, min: 1, max: 100, label: F('How many words per line', 'كم كلمة في كل سطر') }],
    run(text, o, ctx) {
      const lines = nonEmpty(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const n = Math.max(1, Number(o.n) || 3);
      const done = lines.map((l) => l.split(/\s+/).slice(0, n).join(' '));
      return out(done.join('\n'), ctx.s('lines') + ': ' + lines.length, { name: 'first-words.txt', kv: [[ctx.s('lines'), String(lines.length)]] });
    },
  }),

  'text-last-words': textTool({
    input: { rows: 8, placeholder: 'the last three words' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      n: F('How many words per line', 'كم كلمة في كل سطر'),
      lines: F('Lines', 'الأسطر'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    options: [{ name: 'n', type: 'number', value: 3, min: 1, max: 100, label: F('How many words per line', 'كم كلمة في كل سطر') }],
    run(text, o, ctx) {
      const lines = nonEmpty(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const n = Math.max(1, Number(o.n) || 3);
      const done = lines.map((l) => {
        const words = l.split(/\s+/);
        return words.slice(Math.max(0, words.length - n)).join(' ');
      });
      return out(done.join('\n'), ctx.s('lines') + ': ' + lines.length, { name: 'last-words.txt', kv: [[ctx.s('lines'), String(lines.length)]] });
    },
  }),

  'text-bullet-list': textTool({
    input: { rows: 8, placeholder: 'milk\nbread' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      marker: F('Bullet', 'العلامة'),
      items: F('Items', 'العناصر'),
      empty: F('No items found', 'لم أجد عناصر'),
    },
    options: [{ name: 'marker', type: 'text', value: '-', label: F('Bullet', 'العلامة') }],
    run(text, o, ctx) {
      const items = nonEmpty(text).map((l) => l.trim());
      if (!items.length) throw new Error(ctx.s('empty'));
      const marker = String(o.marker || '-').trim() || '-';
      return out(items.map((i) => `${marker} ${i}`).join('\n'), ctx.s('items') + ': ' + items.length, { name: 'list.md', kv: [[ctx.s('items'), String(items.length)]] });
    },
  }),

  'text-numbered-list': textTool({
    input: { rows: 8, placeholder: 'first\nsecond' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      style: F('Numbering', 'الترقيم'),
      dot: F('1. Item', '1. عنصر'),
      paren: F('1) Item', '1) عنصر'),
      start: F('Start at', 'ابدأ من'),
      items: F('Items', 'العناصر'),
      empty: F('No items found', 'لم أجد عناصر'),
    },
    options: [
      { name: 'style', type: 'select', value: 'dot', label: F('Numbering', 'الترقيم'), options: [{ value: 'dot', label: F('1. Item', '1. عنصر') }, { value: 'paren', label: F('1) Item', '1) عنصر') }] },
      { name: 'start', type: 'number', value: 1, min: 0, max: 9999, label: F('Start at', 'ابدأ من') },
    ],
    run(text, o, ctx) {
      const items = nonEmpty(text).map((l) => l.trim());
      if (!items.length) throw new Error(ctx.s('empty'));
      const start = Number(o.start) || 1;
      const sep = o.style === 'paren' ? ') ' : '. ';
      return out(items.map((i, k) => `${start + k}${sep}${i}`).join('\n'), ctx.s('items') + ': ' + items.length, { name: 'list.md', kv: [[ctx.s('items'), String(items.length)]] });
    },
  }),

  'text-blockquote': textTool({
    input: { rows: 8, placeholder: 'A quoted line\nand another' },
    strings: {
      label: F('Paste the text to quote', 'الصق النص المطلوب اقتباسه'),
      lines: F('Lines', 'الأسطر'),
      empty: F('Nothing to quote', 'لا شيء للاقتباس'),
    },
    run(text, o, ctx) {
      const lines = nonEmpty(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      return out(lines.map((l) => `> ${l.trim()}`).join('\n'), ctx.s('lines') + ': ' + lines.length, { name: 'quote.md', kv: [[ctx.s('lines'), String(lines.length)]] });
    },
  }),
};
