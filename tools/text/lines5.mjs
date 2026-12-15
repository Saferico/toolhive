/* tools/text/lines5.mjs — shortest lines, tabs, CSV quoting, unwrapping and checkboxes. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);
const nonEmpty = (t) => linesOf(t).filter((l) => l.trim() !== '');
const csvCell = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export const tools = {
  'text-shortest-line': textTool({
    input: { rows: 8, placeholder: 'long line here\nshort\nmedium line' },
    strings: {
      label: F('Paste the lines', 'الصق الأسطر'),
      shortest: F('Shortest line', 'أقصر سطر'),
      length: F('Its length', 'طوله'),
      lines: F('Lines', 'الأسطر'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    run(text, o, ctx) {
      const list = nonEmpty(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const shortest = list.reduce((a, b) => (b.trim().length < a.trim().length ? b : a));
      return out(shortest.trim(), ctx.s('length') + ': ' + shortest.trim().length, {
        name: 'shortest.txt',
        kv: [[ctx.s('shortest'), shortest.trim()], [ctx.s('length'), String(shortest.trim().length)], [ctx.s('lines'), String(list.length)]],
      });
    },
  }),

  'text-replace-tabs': textTool({
    input: { rows: 8, placeholder: 'a\tb\tc' },
    strings: {
      label: F('Paste text with tabs', 'الصق نصاً بعلامات جدولة'),
      width: F('Spaces per tab', 'مسافات لكل جدولة'),
      count: F('Tabs replaced', 'علامات الجدولة المستبدلة'),
      empty: F('No tabs in that text', 'لا علامات جدولة في هذا النص'),
    },
    options: [{ name: 'width', type: 'number', value: 4, min: 1, max: 16, label: F('Spaces per tab', 'مسافات لكل جدولة') }],
    run(text, o, ctx) {
      const body = String(text);
      const tabs = (body.match(/\t/g) || []).length;
      if (!tabs) throw new Error(ctx.s('empty'));
      const width = Math.max(1, Number(o.width) || 4);
      return out(body.replace(/\t/g, ' '.repeat(width)), ctx.s('count') + ': ' + tabs, { name: 'spaces.txt', kv: [[ctx.s('count'), String(tabs)]] });
    },
  }),

  'text-quote-csv': textTool({
    input: { rows: 8, placeholder: 'one item\nan item, with comma' },
    strings: {
      label: F('One field per line', 'حقل في كل سطر'),
      sep: F('Separator', 'الفاصل'),
      fields: F('Fields', 'الحقول'),
      empty: F('No fields found', 'لم أجد حقولاً'),
    },
    options: [{ name: 'sep', type: 'text', value: ', ', label: F('Separator', 'الفاصل') }],
    run(text, o, ctx) {
      const list = nonEmpty(text).map((l) => l.trim());
      if (!list.length) throw new Error(ctx.s('empty'));
      const body = list.map(csvCell).join(String(o.sep ?? ', '));
      return out(body, ctx.s('fields') + ': ' + list.length, { name: 'row.csv', kv: [[ctx.s('fields'), String(list.length)]] });
    },
  }),

  'text-unwrap-paragraphs': textTool({
    input: { rows: 10, placeholder: 'A paragraph that was\nwrapped by hand\n\nAnother one' },
    strings: {
      label: F('Paste the wrapped text', 'الصق النص الملفوف'),
      paragraphs: F('Paragraphs', 'الفقرات'),
      empty: F('No paragraphs found', 'لم أجد فقرات'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
      if (!parts.length) throw new Error(ctx.s('empty'));
      return out(parts.join('\n\n'), ctx.s('paragraphs') + ': ' + parts.length, { name: 'unwrapped.txt', kv: [[ctx.s('paragraphs'), String(parts.length)]] });
    },
  }),

  'text-split-csv-row': textTool({
    input: { rows: 4, placeholder: 'Ali,"Cairo, EG",30' },
    strings: {
      label: F('Paste one CSV row', 'الصق صف CSV واحداً'),
      fields: F('Fields', 'الحقول'),
      empty: F('Nothing to split', 'لا شيء للقسمة'),
    },
    run(text, o, ctx) {
      const src = String(text).trim();
      if (!src) throw new Error(ctx.s('empty'));
      const cells = [];
      let cur = '', q = false;
      for (let i = 0; i < src.length; i++) {
        const c = src[i];
        if (q) {
          if (c === '"' && src[i + 1] === '"') { cur += '"'; i++; }
          else if (c === '"') q = false;
          else cur += c;
        } else if (c === '"') q = true;
        else if (c === ',') { cells.push(cur); cur = ''; }
        else cur += c;
      }
      cells.push(cur);
      return out(cells.join('\n'), ctx.s('fields') + ': ' + cells.length, { name: 'fields.txt', kv: [[ctx.s('fields'), String(cells.length)]] });
    },
  }),

  'text-remove-links': textTool({
    input: { rows: 8, placeholder: 'Read more at https://example.com/page today.' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      keep: F('Keep the link text', 'أبقِ نص الرابط'),
      removed: F('Links removed', 'الروابط المحذوفة'),
      empty: F('No links in that text', 'لا روابط في هذا النص'),
    },
    options: [{ name: 'keep', type: 'checkbox', value: false, label: F('Keep the link text', 'أبقِ نص الرابط') }],
    run(text, o, ctx) {
      const src = String(text);
      let removed = 0;
      const body = src
        .replace(/\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g, (m, label) => { removed++; return o.keep ? label : ''; })
        .replace(/https?:\/\/[^\s<>"']+/g, () => { removed++; return ''; })
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
      if (!removed) throw new Error(ctx.s('empty'));
      return out(body, ctx.s('removed') + ': ' + removed, { name: 'no-links.txt', kv: [[ctx.s('removed'), String(removed)]] });
    },
  }),

  'text-markdown-checkboxes': textTool({
    input: { rows: 8, placeholder: '- milk\n- [x] bread' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      style: F('Mark items as', 'علّم العناصر كـ'),
      todo: F('Not done', 'غير منجز'),
      done: F('Done', 'منجز'),
      items: F('Items', 'العناصر'),
      empty: F('No items found', 'لم أجد عناصر'),
    },
    options: [{
      name: 'style', type: 'select', value: 'todo', label: F('Mark items as', 'علّم العناصر كـ'),
      options: [{ value: 'todo', label: F('Not done', 'غير منجز') }, { value: 'done', label: F('Done', 'منجز') }],
    }],
    run(text, o, ctx) {
      const items = nonEmpty(text).map((l) => l.replace(/^\s*[-*]\s*(\[[ xX]\]\s*)?/, '').trim()).filter(Boolean);
      if (!items.length) throw new Error(ctx.s('empty'));
      const box = o.style === 'done' ? '[x]' : '[ ]';
      return out(items.map((i) => `- ${box} ${i}`).join('\n'), ctx.s('items') + ': ' + items.length, { name: 'checklist.md', kv: [[ctx.s('items'), String(items.length)]] });
    },
  }),

  'text-line-ending-count': textTool({
    input: { rows: 8, placeholder: 'one\ntwo\r\nthree' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      lf: F('Line feeds (LF)', 'أسطر LF'),
      crlf: F('Windows breaks (CRLF)', 'أسطر CRLF'),
      mixed: F('Mixed', 'مختلط'),
      yes: F('Yes, the file mixes both', 'نعم، الملف يخلط الاثنين'),
      no: F('No, one style only', 'لا، نمط واحد فقط'),
      empty: F('No line breaks at all', 'لا فواصل أسطر على الإطلاق'),
    },
    run(text, o, ctx) {
      const src = String(text);
      const crlf = (src.match(/\r\n/g) || []).length;
      const lf = (src.match(/\n/g) || []).length - crlf;
      const cr = (src.match(/\r(?!\n)/g) || []).length;
      if (!crlf && !lf && !cr) throw new Error(ctx.s('empty'));
      const mixed = crlf > 0 && lf > 0 ? ctx.s('yes') : ctx.s('no');
      return out(mixed, ctx.s('lf') + ': ' + lf, {
        name: 'line-endings.txt',
        kv: [[ctx.s('lf'), String(lf)], [ctx.s('crlf'), String(crlf)], [ctx.s('mixed'), mixed]],
      });
    },
  }),
};
