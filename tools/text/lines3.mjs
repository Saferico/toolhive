/* tools/text/lines3.mjs — titles, sentences, padding, substrings and identifier splitting. */
import { textTool, out, F } from '../_kit.mjs';

const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'per', 'so', 'the', 'to', 'up', 'via', 'with', 'yet']);
const cap = (w) => w.replace(/^([^A-Za-z\u0600-\u06FF]*)([a-z])/, (m, pre, c) => pre + c.toUpperCase());
const linesOf = (t) => String(t).split(/\r?\n/);
const nonEmpty = (t) => linesOf(t).filter((l) => l.trim() !== '');

export const tools = {
  'title-case-smart': textTool({
    input: { rows: 6, placeholder: 'the lord of the rings' },
    strings: {
      label: F('Paste a title or a heading', 'الصق عنواناً أو ترويسة'),
      words: F('Words', 'الكلمات'),
      empty: F('Nothing to capitalise', 'لا شيء لتكبيره'),
    },
    run(text, o, ctx) {
      const lines = nonEmpty(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      let count = 0;
      const done = lines.map((line) => line.split(/\s+/).map((w, i, all) => {
        count++;
        const bare = w.replace(/[^A-Za-z\u0600-\u06FF]/g, '').toLowerCase();
        if (i !== 0 && i !== all.length - 1 && SMALL.has(bare)) return w;
        return cap(w);
      }).join(' '));
      return out(done.join('\n'), ctx.s('words') + ': ' + count, { name: 'title.txt', kv: [[ctx.s('words'), String(count)]] });
    },
  }),

  'sentence-split': textTool({
    input: { rows: 8, placeholder: 'One thing. Another thing! A third?' },
    strings: {
      label: F('Paste a paragraph', 'الصق فقرة'),
      count: F('Sentences', 'الجمل'),
      empty: F('No sentences found', 'لم أجد جملاً'),
    },
    run(text, o, ctx) {
      const flat = String(text).replace(/\s+/g, ' ').trim();
      if (!flat) throw new Error(ctx.s('empty'));
      const list = flat.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
      return out(list.join('\n'), ctx.s('count') + ': ' + list.length, { name: 'sentences.txt', kv: [[ctx.s('count'), String(list.length)]] });
    },
  }),

  'paragraph-split': textTool({
    input: { rows: 10, placeholder: 'First paragraph.\n\nSecond paragraph.' },
    strings: {
      label: F('Paste text with blank lines between paragraphs', 'الصق نصاً بين فقراته أسطر فارغة'),
      count: F('Paragraphs', 'الفقرات'),
      empty: F('No paragraphs found', 'لم أجد فقرات'),
    },
    run(text, o, ctx) {
      const list = String(text).split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (!list.length) throw new Error(ctx.s('empty'));
      return out(list.join('\n'), ctx.s('count') + ': ' + list.length, { name: 'paragraphs.txt', kv: [[ctx.s('count'), String(list.length)]] });
    },
  }),

  'dedupe-words': textTool({
    input: { rows: 8, placeholder: 'apple Pear apple' },
    strings: {
      label: F('Paste words or a paragraph', 'الصق كلمات أو فقرة'),
      ignoreCase: F('Ignore case', 'تجاهل حالة الأحرف'),
      before: F('Words before', 'الكلمات قبل'),
      after: F('Words after', 'الكلمات بعد'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    options: [{ name: 'ignoreCase', type: 'checkbox', value: true, label: F('Ignore case', 'تجاهل حالة الأحرف') }],
    run(text, o, ctx) {
      const words = String(text).split(/\s+/).filter(Boolean);
      if (!words.length) throw new Error(ctx.s('empty'));
      const seen = new Set(), kept = [];
      for (const w of words) {
        const key = o.ignoreCase ? w.toLowerCase() : w;
        if (!seen.has(key)) { seen.add(key); kept.push(w); }
      }
      return out(kept.join('\n'), ctx.s('after') + ': ' + kept.length, {
        name: 'words.txt',
        kv: [[ctx.s('before'), String(words.length)], [ctx.s('after'), String(kept.length)]],
      });
    },
  }),

  'sort-paragraphs': textTool({
    input: { rows: 10, placeholder: 'Beta paragraph.\n\nAlpha paragraph.' },
    strings: {
      label: F('Paste text with blank lines between paragraphs', 'الصق نصاً بين فقراته أسطر فارغة'),
      order: F('Order', 'الترتيب'),
      asc: F('A to Z', 'من الألف إلى الياء'),
      desc: F('Z to A', 'من الياء إلى الألف'),
      count: F('Paragraphs', 'الفقرات'),
      empty: F('No paragraphs found', 'لم أجد فقرات'),
    },
    options: [{
      name: 'order', type: 'select', value: 'asc', label: F('Order', 'الترتيب'),
      options: [{ value: 'asc', label: F('A to Z', 'من الألف إلى الياء') }, { value: 'desc', label: F('Z to A', 'من الياء إلى الألف') }],
    }],
    run(text, o, ctx) {
      const list = String(text).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      if (!list.length) throw new Error(ctx.s('empty'));
      const sorted = [...list].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
      if (o.order === 'desc') sorted.reverse();
      return out(sorted.join('\n\n'), ctx.s('count') + ': ' + sorted.length, { name: 'paragraphs.txt', kv: [[ctx.s('count'), String(sorted.length)]] });
    },
  }),

  'text-to-one-line': textTool({
    input: { rows: 8, placeholder: 'one\ntwo   three' },
    strings: {
      label: F('Paste text with line breaks', 'الصق نصاً بأسطر متعددة'),
      chars: F('Characters', 'الأحرف'),
      empty: F('Nothing to join', 'لا شيء لضمّه'),
    },
    run(text, o, ctx) {
      const flat = String(text).replace(/\s+/g, ' ').trim();
      if (!flat) throw new Error(ctx.s('empty'));
      return out(flat, ctx.s('chars') + ': ' + flat.length, { name: 'line.txt', kv: [[ctx.s('chars'), String(flat.length)]] });
    },
  }),

  'text-pad-lines': textTool({
    input: { rows: 8, placeholder: 'a\nbbb' },
    strings: {
      label: F('Paste the lines to pad', 'الصق الأسطر المطلوب حشوها'),
      width: F('Width (0 = longest line)', 'العرض (0 = أطول سطر)'),
      char: F('Pad with', 'الحشو بـ'),
      side: F('Pad on', 'الحشو من'),
      right: F('The right', 'اليمين'),
      left: F('The left', 'اليسار'),
      lines: F('Lines', 'الأسطر'),
      widthOut: F('Width', 'العرض'),
      empty: F('Nothing to pad', 'لا شيء للحشو'),
    },
    options: [
      { name: 'width', type: 'number', value: 0, min: 0, max: 400, label: F('Width (0 = longest line)', 'العرض (0 = أطول سطر)') },
      { name: 'char', type: 'text', value: ' ', label: F('Pad with', 'الحشو بـ') },
      { name: 'side', type: 'select', value: 'right', label: F('Pad on', 'الحشو من'), options: [{ value: 'right', label: F('The right', 'اليمين') }, { value: 'left', label: F('The left', 'اليسار') }] },
    ],
    run(text, o, ctx) {
      const lines = linesOf(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const ch = String(o.char || ' ').slice(0, 1) || ' ';
      const w = Math.max(1, Number(o.width) || Math.max(...lines.map((l) => l.length)));
      const padded = lines.map((l) => {
        const pad = ch.repeat(Math.max(0, w - l.length));
        return o.side === 'left' ? pad + l : l + pad;
      });
      return out(padded.join('\n'), ctx.s('widthOut') + ': ' + w, { name: 'padded.txt', kv: [[ctx.s('widthOut'), String(w)], [ctx.s('lines'), String(lines.length)]] });
    },
  }),

  'text-substring': textTool({
    input: { rows: 8, placeholder: 'The quick brown fox' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      start: F('From character (1 = first)', 'من الحرف (1 = الأول)'),
      end: F('To character (inclusive)', 'إلى الحرف (شاملاً)'),
      chars: F('Characters kept', 'الأحرف المحفوظة'),
      empty: F('Nothing to cut from', 'لا شيء للاقتطاع'),
      range: F('That range is outside the text', 'هذا النطاق خارج النص'),
    },
    options: [
      { name: 'start', type: 'number', value: 1, min: 1, label: F('From character', 'من الحرف') },
      { name: 'end', type: 'number', value: 10, min: 1, label: F('To character', 'إلى الحرف') },
    ],
    run(text, o, ctx) {
      const s = String(text);
      if (!s.length) throw new Error(ctx.s('empty'));
      const from = Math.max(1, Number(o.start) || 1);
      const to = Math.max(from, Number(o.end) || s.length);
      if (from > s.length) throw new Error(ctx.s('range'));
      const part = s.slice(from - 1, to);
      return out(part, ctx.s('chars') + ': ' + part.length, { name: 'substring.txt', kv: [[ctx.s('chars'), String(part.length)]] });
    },
  }),

  'split-identifier': textTool({
    input: { rows: 6, placeholder: 'camelCaseName\nHTTPServer' },
    strings: {
      label: F('One identifier per line', 'معرّف في كل سطر'),
      style: F('Join words with', 'ضم الكلمات بـ'),
      space: F('Spaces', 'مسافات'),
      kebab: F('Hyphens', 'شرطات'),
      snake: F('Underscores', 'شرطات سفلية'),
      lower: F('Lowercase the words', 'أحرف صغيرة'),
      words: F('Words', 'الكلمات'),
      empty: F('No identifiers found', 'لم أجد معرّفات'),
    },
    options: [
      { name: 'style', type: 'select', value: 'space', label: F('Join words with', 'ضم الكلمات بـ'), options: [{ value: 'space', label: F('Spaces', 'مسافات') }, { value: 'kebab', label: F('Hyphens', 'شرطات') }, { value: 'snake', label: F('Underscores', 'شرطات سفلية') }] },
      { name: 'lower', type: 'checkbox', value: true, label: F('Lowercase the words', 'أحرف صغيرة') },
    ],
    run(text, o, ctx) {
      const list = nonEmpty(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const joiner = o.style === 'kebab' ? '-' : o.style === 'snake' ? '_' : ' ';
      let words = 0;
      const done = list.map((id) => {
        const parts = id
          .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
          .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
          .replace(/[_\-.\s]+/g, ' ')
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        words += parts.length;
        const w = o.lower ? parts.map((p) => p.toLowerCase()) : parts;
        return w.join(joiner);
      });
      return out(done.join('\n'), ctx.s('words') + ': ' + words, { name: 'words.txt', kv: [[ctx.s('words'), String(words)]] });
    },
  }),

  'line-length-stats': textTool({
    input: { rows: 10, placeholder: 'ab\nabcd' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      lines: F('Lines', 'الأسطر'),
      longest: F('Longest line', 'أطول سطر'),
      shortest: F('Shortest line', 'أقصر سطر'),
      average: F('Average length', 'متوسط الطول'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    run(text, o, ctx) {
      const lines = linesOf(text).filter((l, i, all) => !(i === all.length - 1 && l === ''));
      if (!lines.length) throw new Error(ctx.s('empty'));
      const lens = lines.map((l) => l.length);
      const total = lens.reduce((a, b) => a + b, 0);
      const avg = Math.round((total / lens.length) * 10) / 10;
      return out([
        `${ctx.s('lines')}: ${lines.length}`,
        `${ctx.s('longest')}: ${Math.max(...lens)}`,
        `${ctx.s('shortest')}: ${Math.min(...lens)}`,
        `${ctx.s('average')}: ${avg}`,
      ].join('\n'), `${ctx.s('lines')}: ${lines.length}`, {
        name: 'line-lengths.txt',
        kv: [[ctx.s('lines'), String(lines.length)], [ctx.s('longest'), String(Math.max(...lens))], [ctx.s('shortest'), String(Math.min(...lens))], [ctx.s('average'), String(avg)]],
      });
    },
  }),

  'text-histogram': textTool({
    input: { rows: 8, placeholder: 'a bb ccc ccc' },
    strings: {
      label: F('Paste words', 'الصق كلمات'),
      length: F('Length', 'الطول'),
      count: F('Words', 'الكلمات'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    run(text, o, ctx) {
      const words = String(text).split(/\s+/).filter(Boolean);
      if (!words.length) throw new Error(ctx.s('empty'));
      const counts = new Map();
      for (const w of words) counts.set(w.length, (counts.get(w.length) || 0) + 1);
      const rows = [...counts.entries()].sort((a, b) => a[0] - b[0]);
      const body = rows.map(([len, n]) => `${String(len).padStart(2)} ${'#'.repeat(Math.min(n, 60))} ${n}`).join('\n');
      return out(body, ctx.s('count') + ': ' + words.length, { name: 'histogram.txt', kv: [[ctx.s('count'), String(words.length)], [ctx.s('length'), String(rows.length)]] });
    },
  }),

  'shell-quote': textTool({
    input: { rows: 8, placeholder: "hello world\nit's" },
    strings: {
      label: F('One argument per line', 'وسيط في كل سطر'),
      items: F('Arguments', 'الوسطاء'),
      empty: F('No arguments found', 'لم أجد وسطاء'),
    },
    run(text, o, ctx) {
      const list = nonEmpty(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const quoted = list.map((a) => `'${a.replace(/'/g, "'\\''")}'`);
      return out(quoted.join(' '), ctx.s('items') + ': ' + quoted.length, { name: 'args.txt', kv: [[ctx.s('items'), String(quoted.length)]] });
    },
  }),

  'text-center-lines': textTool({
    input: { rows: 8, placeholder: 'a\nbbb' },
    strings: {
      label: F('Paste the lines to centre', 'الصق الأسطر المطلوب توسيطها'),
      width: F('Width (0 = longest line)', 'العرض (0 = أطول سطر)'),
      lines: F('Lines', 'الأسطر'),
      widthOut: F('Width', 'العرض'),
      empty: F('Nothing to centre', 'لا شيء للتوسيط'),
    },
    options: [{ name: 'width', type: 'number', value: 0, min: 0, max: 400, label: F('Width (0 = longest line)', 'العرض (0 = أطول سطر)') }],
    run(text, o, ctx) {
      const lines = linesOf(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const w = Math.max(1, Number(o.width) || Math.max(...lines.map((l) => l.length)));
      const done = lines.map((l) => {
        const gap = Math.max(0, w - l.length);
        const left = Math.floor(gap / 2);
        return ' '.repeat(left) + l + ' '.repeat(gap - left);
      });
      return out(done.join('\n'), ctx.s('widthOut') + ': ' + w, { name: 'centred.txt', kv: [[ctx.s('widthOut'), String(w)], [ctx.s('lines'), String(lines.length)]] });
    },
  }),

  'text-frame': textTool({
    input: { rows: 8, placeholder: 'hello\nworld' },
    strings: {
      label: F('Paste the text to frame', 'الصق النص المطلوب تأطيره'),
      lines: F('Lines', 'الأسطر'),
      empty: F('Nothing to frame', 'لا شيء للتأطير'),
    },
    run(text, o, ctx) {
      const lines = linesOf(text);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const w = Math.max(...lines.map((l) => l.length));
      const bar = `+${'-'.repeat(w + 2)}+`;
      const body = lines.map((l) => `| ${l.padEnd(w)} |`);
      return out([bar, ...body, bar].join('\n'), ctx.s('lines') + ': ' + lines.length, { name: 'framed.txt', kv: [[ctx.s('lines'), String(lines.length)]] });
    },
  }),
};
