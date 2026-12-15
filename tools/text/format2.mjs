/* tools/text/format2.mjs — shape text: justify, indent, strip markdown, comment, align, restyle. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);

export const tools = {
  'text-justify': textTool({
    input: { rows: 8, placeholder: 'Paste a paragraph and it will be filled to the width you pick.' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      width: F('Width in characters', 'العرض بالأحرف'),
      lines: F('Lines', 'الأسطر'),
      bad: F('Use a width between 20 and 200', 'استخدم عرضاً بين 20 و200'),
      empty: F('Nothing to fill', 'لا شيء لتنسيقه'),
    },
    options: [{ name: 'width', type: 'number', value: '72', label: F('Width in characters', 'العرض بالأحرف') }],
    run(text, o, ctx) {
      const width = Number(o.width || 72);
      if (width < 20 || width > 200) throw new Error(ctx.s('bad'));
      const src = String(text).trim();
      if (!src) throw new Error(ctx.s('empty'));
      const filled = [];
      for (const para of src.split(/\n\s*\n/)) {
        const words = para.split(/\s+/).filter(Boolean);
        if (!words.length) continue;
        const paraLines = [];
        let line = [];
        for (const w of words) {
          if (line.length && (line.join(' ') + ' ' + w).length > width) { paraLines.push(line); line = [w]; }
          else line.push(w);
        }
        if (line.length) paraLines.push(line);
        paraLines.forEach((words2, i) => {
          const isLast = i === paraLines.length - 1;
          const plain = words2.join(' ');
          if (isLast || words2.length === 1) { filled.push(plain); return; }
          const gaps = words2.length - 1;
          const spaces = width - words2.reduce((n, w) => n + w.length, 0);
          const base = Math.floor(spaces / gaps), extra = spaces % gaps;
          filled.push(words2.map((w, j) => (j === gaps ? w : w + ' '.repeat(base + (j < extra ? 1 : 0)))).join(''));
        });
      }
      const body = filled.join('\n');
      return out(body, ctx.s('lines', { n: filled.length }), { name: 'justified.txt', kv: [[ctx.s('lines'), String(filled.length)], [ctx.s('width'), String(width)]] });
    },
  }),

  'tabs-to-spaces': textTool({
    input: { rows: 8, placeholder: 'one\ttwo\n\tindented' },
    strings: {
      label: F('Paste text with tabs', 'الصق نصاً يحتوي علامات جدولة'),
      width: F('Spaces per tab', 'مسافات لكل جدولة'),
      count: F('Tabs replaced', 'جدولات مستبدلة'),
      bad: F('Use 1 to 8 spaces per tab', 'استخدم من 1 إلى 8 مسافات لكل جدولة'),
    },
    options: [{ name: 'width', type: 'number', value: '4', label: F('Spaces per tab', 'مسافات لكل جدولة') }],
    run(text, o, ctx) {
      const width = Number(o.width || 4);
      if (width < 1 || width > 8) throw new Error(ctx.s('bad'));
      let tabs = 0;
      const body = linesOf(text).map((line) => {
        let col = 0, res = '';
        for (const ch of line) {
          if (ch === '\t') { const n = width - (col % width); res += ' '.repeat(n); col += n; tabs++; }
          else { res += ch; col++; }
        }
        return res;
      }).join('\n');
      return out(body, ctx.s('count', { n: tabs }), { name: 'spaces.txt', kv: [[ctx.s('count'), String(tabs)]] });
    },
  }),

  'spaces-to-tabs': textTool({
    input: { rows: 8, placeholder: '    indented with spaces' },
    strings: {
      label: F('Paste text with space indents', 'الصق نصاً بمسافات بادئة'),
      width: F('Spaces per tab', 'مسافات لكل جدولة'),
      count: F('Indents converted', 'بادئات محوّلة'),
      bad: F('Use 1 to 8 spaces per tab', 'استخدم من 1 إلى 8 مسافات لكل جدولة'),
    },
    options: [{ name: 'width', type: 'number', value: '4', label: F('Spaces per tab', 'مسافات لكل جدولة') }],
    run(text, o, ctx) {
      const width = Number(o.width || 4);
      if (width < 1 || width > 8) throw new Error(ctx.s('bad'));
      let n = 0;
      const body = linesOf(text).map((line) => {
        const m = line.match(/^ +/);
        if (!m) return line;
        const count = Math.floor(m[0].length / width);
        if (!count) return line;
        n++;
        return '\t'.repeat(count) + line.slice(count * width);
      }).join('\n');
      return out(body, ctx.s('count', { n }), { name: 'tabs.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'strip-markdown': textTool({
    input: { rows: 10, placeholder: '# Title\nSome **bold** and [a link](https://example.com)' },
    strings: {
      label: F('Paste markdown', 'الصق نص Markdown'),
      words: F('Words', 'الكلمات'),
      empty: F('Nothing to strip', 'لا شيء لإزالته'),
    },
    run(text, o, ctx) {
      const src = String(text);
      if (!src.trim()) throw new Error(ctx.s('empty'));
      const body = src
        .replace(/```[\s\S]*?```/g, (m) => m.replace(/^```[^\n]*\n?|```$/g, ''))
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^>\s?/gm, '')
        .replace(/^\s*[-*+]\s+/gm, '')
        .replace(/^\s*\d+\.\s+/gm, '')
        .replace(/^\s*([-*_]\s*){3,}$/gm, '')
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/(\*\*|__)(.*?)\1/g, '$2')
        .replace(/(\*|_)(.*?)\1/g, '$2')
        .replace(/~~(.*?)~~/g, '$1')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      const words = body.split(/\s+/).filter(Boolean).length;
      return out(body, ctx.s('words', { n: words }), { name: 'plain.txt', kv: [[ctx.s('words'), String(words)]] });
    },
  }),

  'comment-lines': textTool({
    input: { rows: 8, placeholder: 'line one\nline two' },
    strings: {
      label: F('Paste the code or text', 'الصق الكود أو النص'),
      style: F('Comment style', 'نمط التعليق'),
      blank: F('Comment blank lines too', 'علّق الأسطر الفارغة أيضاً'),
      count: F('Lines commented', 'أسطر معلّقة'),
      empty: F('Nothing to comment', 'لا شيء لتعليقه'),
    },
    options: [
      {
        name: 'style', type: 'select', value: '# ', label: F('Comment style', 'نمط التعليق'),
        options: [
          { value: '# ', label: F('# hash', '# مربع') },
          { value: '// ', label: F('// slash', '// شرطة') },
          { value: '-- ', label: F('-- SQL', '-- SQL') },
          { value: '; ', label: F('; ini', '; ini') },
          { value: '% ', label: F('% LaTeX', '% لاتيك') },
          { value: '<!-- ', label: F('<!-- html', '<!-- html') },
        ],
      },
      { name: 'blank', type: 'checkbox', value: false, label: F('Comment blank lines too', 'علّق الأسطر الفارغة أيضاً') },
    ],
    run(text, o, ctx) {
      const src = String(text);
      if (!src.length) throw new Error(ctx.s('empty'));
      const prefix = o.style || '# ';
      const close = prefix.startsWith('<!--') ? ' -->' : '';
      let n = 0;
      const body = linesOf(src).map((line) => {
        if (!line.trim() && !o.blank) return line;
        n++;
        return `${prefix}${line}${close}`;
      }).join('\n');
      return out(body, ctx.s('count', { n }), { name: 'commented.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'uncomment-lines': textTool({
    input: { rows: 8, placeholder: '# line one\n# line two' },
    strings: {
      label: F('Paste the commented lines', 'الصق الأسطر المعلّقة'),
      count: F('Lines uncommented', 'أسطر أُزيل تعليقها'),
      none: F('No comment marks found at the start of the lines', 'لم أجد علامات تعليق في بداية الأسطر'),
    },
    run(text, o, ctx) {
      const rows = linesOf(String(text));
      const marks = ['<!--', '//', '#', '--', ';', '%', '/*', '*'];
      let found = null, n = 0;
      const body = rows.map((line) => {
        const trimmed = line.trimStart();
        const indent = line.slice(0, line.length - trimmed.length);
        for (const m of marks) {
          if (trimmed.startsWith(m)) {
            found = m;
            n++;
            let rest = trimmed.slice(m.length).replace(/^\s?/, '');
            if (m === '<!--') rest = rest.replace(/-->$/, '').trimEnd();
            if (m === '/*' || m === '*') rest = rest.replace(/\*\/$/, '').trimEnd();
            return indent + rest;
          }
        }
        return line;
      });
      if (!found) throw new Error(ctx.s('none'));
      return out(body.join('\n'), ctx.s('count', { n }), { name: 'uncommented.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'align-columns': textTool({
    input: { rows: 10, placeholder: 'name,age,city\nali,30,alexandria\nsara,7,cairo' },
    strings: {
      label: F('Paste rows of columns', 'الصق صفوفاً من الأعمدة'),
      delimiter: F('Split on', 'الفصل بـ'),
      whitespace: F('Spaces', 'المسافات'),
      comma: F('Comma', 'فاصلة'),
      tab: F('Tab', 'جدولة'),
      pipe: F('Pipe', 'خط عمودي'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      empty: F('No rows found', 'لم أجد صفوفاً'),
    },
    options: [{
      name: 'delimiter', type: 'select', value: 'comma', label: F('Split on', 'الفصل بـ'),
      options: [
        { value: 'comma', label: F('Comma', 'فاصلة') },
        { value: 'whitespace', label: F('Spaces', 'المسافات') },
        { value: 'tab', label: F('Tab', 'جدولة') },
        { value: 'pipe', label: F('Pipe', 'خط عمودي') },
      ],
    }],
    run(text, o, ctx) {
      const sep = o.delimiter === 'comma' ? /\s*,\s*/ : o.delimiter === 'tab' ? /\t+/ : o.delimiter === 'pipe' ? /\s*\|\s*/ : /\s+/;
      const rows = linesOf(text).filter((l) => l.trim()).map((l) => l.split(sep).map((c) => c.trim()));
      if (!rows.length) throw new Error(ctx.s('empty'));
      const width = Math.max(...rows.map((r) => r.length));
      const sizes = new Array(width).fill(0);
      for (const r of rows) for (let i = 0; i < r.length; i++) sizes[i] = Math.max(sizes[i], r[i].length);
      const body = rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(sizes[i]))).join('  ')).join('\n');
      return out(body, ctx.s('rows', { n: rows.length }), {
        name: 'aligned.txt', kv: [[ctx.s('rows'), String(rows.length)], [ctx.s('columns'), String(width)]],
      });
    },
  }),

  'unicode-style': textTool({
    input: { rows: 4, placeholder: 'Make this bold' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      style: F('Style', 'النمط'),
      bold: F('Bold', 'عريض'),
      italic: F('Italic', 'مائل'),
      sans: F('Sans bold', 'عريض بلا زخرفة'),
      mono: F('Monospace', 'ثابت العرض'),
      strike: F('Strikethrough', 'مشطوب'),
      underline: F('Underline', 'تحته خط'),
      empty: F('Type something to restyle', 'اكتب شيئاً لتحويله'),
    },
    options: [{
      name: 'style', type: 'select', value: 'bold', label: F('Style', 'النمط'),
      options: [
        { value: 'bold', label: F('Bold', 'عريض') },
        { value: 'italic', label: F('Italic', 'مائل') },
        { value: 'sans', label: F('Sans bold', 'عريض بلا زخرفة') },
        { value: 'mono', label: F('Monospace', 'ثابت العرض') },
        { value: 'strike', label: F('Strikethrough', 'مشطوب') },
        { value: 'underline', label: F('Underline', 'تحته خط') },
      ],
    }],
    run(text, o, ctx) {
      const src = String(text);
      if (!src) throw new Error(ctx.s('empty'));
      const style = o.style || 'bold';
      const maps = {
        bold: { upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce },
        italic: { upper: 0x1d434, lower: 0x1d44e, digit: null },
        sans: { upper: 0x1d5a0, lower: 0x1d5ba, digit: 0x1d7e2 },
        mono: { upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 },
      };
      let body;
      if (maps[style]) {
        const m = maps[style];
        body = [...src].map((ch) => {
          const c = ch.codePointAt(0);
          if (c >= 65 && c <= 90) return String.fromCodePoint(m.upper + (c - 65));
          if (c >= 97 && c <= 122) {
            if (style === 'italic' && ch === 'h') return '\u210e';
            return String.fromCodePoint(m.lower + (c - 97));
          }
          if (m.digit && c >= 48 && c <= 57) return String.fromCodePoint(m.digit + (c - 48));
          return ch;
        }).join('');
      } else {
        const mark = style === 'strike' ? '\u0336' : '\u0332';
        body = [...src].map((ch) => (ch === '\n' || ch === ' ' ? ch : ch + mark)).join('');
      }
      return out(body, ctx.s('style'), { name: 'styled.txt' });
    },
  }),
};

export default tools;
