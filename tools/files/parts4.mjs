/* tools/files/parts4.mjs — reverse, count, wrap, swap columns, strip a BOM. */
import { mountFileTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const baseName = (n) => String(n || 'file').replace(/\.[^.]+$/, '') || 'file';
const S = {
  drop: F('Choose a text file', 'اختر ملفاً نصياً'),
  dropHint: F('Read in the page, never uploaded', 'يُقرأ داخل الصفحة ولا يُرفع'),
  noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
};

const textFile = (spec) => ({
  strings: { ...S, ...spec.strings },
  mount(root, ctx) {
    return mountFileTool(root, ctx, {
      accept: 'text/*,.txt,.csv,.json,.md,.log,.xml,.yaml,.yml',
      dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
      options: (spec.options || []).map((o) => ({ ...o, label: o.label[ctx.lang] })),
      run: (files, o) => spec.run(files, o, ctx),
    });
  },
});

const linesOf = (text) => String(text).replace(/\n$/, '').split(/\r?\n/);

export const tools = {
  'file-reverse-lines': textFile({
    strings: { run: F('Reverse the order', 'اعكس الترتيب'), lines: F('Lines', 'الأسطر'), empty: F('That file is empty', 'هذا الملف فارغ') },
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const body = [...all].reverse().join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + all.length, kv: [[ctx.s('lines'), String(all.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-reversed.txt` }] };
    },
  }),

  'file-line-count': textFile({
    strings: {
      run: F('Count the lines', 'عُدّ الأسطر'),
      lines: F('Lines', 'الأسطر'),
      words: F('Words', 'الكلمات'),
      bytes: F('Bytes', 'البايتات'),
      longest: F('Longest line', 'أطول سطر'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    async run(files, o, ctx) {
      const text = await files[0].text();
      if (!text.length) throw new Error(ctx.s('empty'));
      const all = linesOf(text);
      const words = text.split(/\s+/).filter(Boolean).length;
      const bytes = new TextEncoder().encode(text).length;
      const longest = Math.max(...all.map((l) => l.length));
      const body = [`${ctx.s('lines')}: ${all.length}`, `${ctx.s('words')}: ${words}`, `${ctx.s('bytes')}: ${bytes}`, `${ctx.s('longest')}: ${longest}`].join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + all.length, kv: [[ctx.s('lines'), String(all.length)], [ctx.s('words'), String(words)], [ctx.s('bytes'), String(bytes)], [ctx.s('longest'), String(longest)]] };
    },
  }),

  'file-wrap-columns': textFile({
    strings: {
      run: F('Wrap the lines', 'لُف الأسطر'),
      width: F('Width (characters)', 'العرض (أحرف)'),
      lines: F('Lines now', 'الأسطر الآن'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [{ name: 'width', type: 'number', value: 80, min: 10, max: 500, label: F('Width (characters)', 'العرض (أحرف)') }],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const width = Math.max(10, Number(o.width) || 80);
      const wrapped = [];
      for (const line of all) {
        let rest = line;
        if (!rest) { wrapped.push(''); continue; }
        while (rest.length > width) {
          let cut = rest.lastIndexOf(' ', width);
          if (cut <= 0) cut = width;
          wrapped.push(rest.slice(0, cut).trimEnd());
          rest = rest.slice(cut).trimStart();
        }
        wrapped.push(rest);
      }
      const body = wrapped.join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + wrapped.length, kv: [[ctx.s('lines'), String(wrapped.length)]] , downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-wrapped.txt` }] };
    },
  }),

  'file-swap-columns': textFile({
    strings: {
      run: F('Swap the two columns', 'بدّل العمودين'),
      first: F('First column (1 = leftmost)', 'العمود الأول (1 = الأيسر)'),
      second: F('Second column', 'العمود الثاني'),
      sep: F('Column separator', 'فاصل الأعمدة'),
      lines: F('Lines', 'الأسطر'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
      bad: F('Those column numbers are not in the file', 'أرقام الأعمدة ليست في الملف'),
    },
    options: [
      { name: 'first', type: 'number', value: 1, min: 1, max: 100, label: F('First column', 'العمود الأول') },
      { name: 'second', type: 'number', value: 2, min: 1, max: 100, label: F('Second column', 'العمود الثاني') },
      { name: 'sep', type: 'text', value: ',', label: F('Column separator', 'فاصل الأعمدة') },
    ],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const a = Number(o.first) || 1, b = Number(o.second) || 2;
      const sep = String(o.sep ?? ',');
      const width = Math.max(...all.map((l) => l.split(sep).length));
      if (a > width || b > width) throw new Error(ctx.s('bad'));
      const body = all.map((l) => {
        const cells = l.split(sep);
        if (cells.length < Math.max(a, b)) return l;
        [cells[a - 1], cells[b - 1]] = [cells[b - 1], cells[a - 1]];
        return cells.join(sep);
      }).join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + all.length, kv: [[ctx.s('lines'), String(all.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-swapped.txt` }] };
    },
  }),

  'file-column-extract': textFile({
    strings: {
      run: F('Take the column', 'خذ العمود'),
      col: F('Column (1 = leftmost)', 'العمود (1 = الأيسر)'),
      sep: F('Column separator', 'فاصل الأعمدة'),
      lines: F('Lines', 'الأسطر'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
      bad: F('That column is not in the file', 'هذا العمود ليس في الملف'),
    },
    options: [
      { name: 'col', type: 'number', value: 1, min: 1, max: 200, label: F('Column', 'العمود') },
      { name: 'sep', type: 'text', value: ',', label: F('Column separator', 'فاصل الأعمدة') },
    ],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const n = Math.max(1, Number(o.col) || 1);
      const sep = String(o.sep ?? ',');
      const width = Math.max(...all.map((l) => l.split(sep).length));
      if (n > width) throw new Error(ctx.s('bad'));
      const body = all.map((l) => (l.split(sep)[n - 1] ?? '').trim()).join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + all.length, kv: [[ctx.s('lines'), String(all.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-column.txt` }] };
    },
  }),

  'file-strip-bom': textFile({
    strings: {
      run: F('Remove the BOM', 'احذف BOM'),
      bytes: F('Bytes', 'البايتات'),
      none: F('There was no BOM to remove', 'لا يوجد BOM لحذفه'),
      done: F('BOM removed', 'حُذف BOM'),
    },
    async run(files, o, ctx) {
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      const has = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
      const body = has ? bytes.slice(3) : bytes;
      return {
        text: has ? ctx.s('done') : ctx.s('none'),
        note: has ? ctx.s('done') : ctx.s('none'),
        kv: [[ctx.s('bytes'), String(body.length)]],
        downloads: [{ blob: new Blob([body], { type: 'text/plain;charset=utf-8' }), name: `${baseName(files[0].name)}-nobom.txt` }],
      };
    },
  }),
};
