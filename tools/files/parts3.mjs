/* tools/files/parts3.mjs — insert, remove, number, append, dedupe and sort the lines of a file. */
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
const parseRange = (spec, count) => {
  const picked = [];
  for (const part of String(spec || '').split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) continue;
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= count) picked.push(i - 1);
  }
  return picked;
};

export const tools = {
  'file-insert-lines': textFile({
    strings: {
      run: F('Insert the text', 'أدرج النص'),
      at: F('Before line', 'قبل السطر'),
      text: F('Text to insert', 'النص المدرج'),
      lines: F('Lines now', 'الأسطر الآن'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
      notext: F('Write the text to insert', 'اكتب النص المطلوب إدراجه'),
    },
    options: [
      { name: 'at', type: 'number', value: 1, min: 1, max: 100000, label: F('Before line', 'قبل السطر') },
      { name: 'text', type: 'text', value: '# inserted', label: F('Text to insert', 'النص المدرج') },
    ],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const add = String(o.text ?? '');
      if (!add) throw new Error(ctx.s('notext'));
      const at = Math.min(Math.max(1, Number(o.at) || 1), all.length + 1);
      const outLines = [...all.slice(0, at - 1), ...add.split(/\r?\n/), ...all.slice(at - 1)];
      const body = outLines.join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + outLines.length, kv: [[ctx.s('lines'), String(outLines.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-inserted.txt` }] };
    },
  }),

  'file-remove-lines': textFile({
    strings: {
      run: F('Remove the lines', 'احذف الأسطر'),
      range: F('Lines to remove, like 2-4,7', 'الأسطر المطلوب حذفها، مثل 2-4,7'),
      removed: F('Lines removed', 'الأسطر المحذوفة'),
      kept: F('Lines kept', 'الأسطر الباقية'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
      none: F('No line numbers matched', 'لا أرقام أسطر مطابقة'),
      all: F('That would remove every line', 'هذا سيحذف كل الأسطر'),
    },
    options: [{ name: 'range', type: 'text', value: '1', label: F('Lines to remove', 'الأسطر المطلوب حذفها') }],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const drop = new Set(parseRange(o.range, all.length));
      if (!drop.size) throw new Error(ctx.s('none'));
      const kept = all.filter((_, i) => !drop.has(i));
      if (!kept.length) throw new Error(ctx.s('all'));
      const body = kept.join('\n');
      return { text: body, note: ctx.s('removed') + ': ' + drop.size, kv: [[ctx.s('removed'), String(drop.size)], [ctx.s('kept'), String(kept.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-trimmed.txt` }] };
    },
  }),

  'file-number-lines': textFile({
    strings: {
      run: F('Number the lines', 'رقّم الأسطر'),
      start: F('Start at', 'ابدأ من'),
      pad: F('Pad the numbers', 'حاذِ الأرقام'),
      lines: F('Lines', 'الأسطر'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [
      { name: 'start', type: 'number', value: 1, min: 0, max: 1000000, label: F('Start at', 'ابدأ من') },
      { name: 'pad', type: 'checkbox', value: true, label: F('Pad the numbers', 'حاذِ الأرقام') },
    ],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const start = Number(o.start) || 0;
      const width = String(start + all.length - 1).length;
      const body = all.map((l, i) => {
        const n = String(start + i);
        return `${o.pad ? n.padStart(width, ' ') : n}  ${l}`;
      }).join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + all.length, kv: [[ctx.s('lines'), String(all.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-numbered.txt` }] };
    },
  }),

  'file-append-text': textFile({
    strings: {
      run: F('Append the text', 'أضف النص في النهاية'),
      text: F('Text to append', 'النص المضاف'),
      lines: F('Lines now', 'الأسطر الآن'),
      notext: F('Write the text to append', 'اكتب النص المطلوب إضافته'),
    },
    options: [{ name: 'text', type: 'text', value: '', label: F('Text to append', 'النص المضاف') }],
    async run(files, o, ctx) {
      const original = await files[0].text();
      const add = String(o.text ?? '');
      if (!add) throw new Error(ctx.s('notext'));
      const body = `${original.replace(/\n*$/, '\n')}${add}\n`;
      const count = body.replace(/\n$/, '').split(/\r?\n/).length;
      return { text: body, note: ctx.s('lines') + ': ' + count, kv: [[ctx.s('lines'), String(count)]], downloads: [{ blob: blobFromText(body), name: `${baseName(files[0].name)}-appended.txt` }] };
    },
  }),

  'file-dedupe-lines': textFile({
    strings: {
      run: F('Drop duplicate lines', 'احذف الأسطر المكررة'),
      before: F('Lines before', 'الأسطر قبل'),
      after: F('Lines after', 'الأسطر بعد'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
      case: F('Ignore case', 'تجاهل حالة الأحرف'),
    },
    options: [{ name: 'case', type: 'checkbox', value: false, label: F('Ignore case', 'تجاهل حالة الأحرف') }],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text());
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const seen = new Set();
      const kept = [];
      for (const l of all) {
        const key = o.case ? l.toLowerCase() : l;
        if (!seen.has(key)) { seen.add(key); kept.push(l); }
      }
      const body = kept.join('\n');
      return { text: body, note: ctx.s('after') + ': ' + kept.length, kv: [[ctx.s('before'), String(all.length)], [ctx.s('after'), String(kept.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-deduped.txt` }] };
    },
  }),

  'file-sort-lines-file': textFile({
    strings: {
      run: F('Sort the lines', 'رتّب الأسطر'),
      order: F('Order', 'الترتيب'),
      asc: F('A to Z', 'من الألف إلى الياء'),
      desc: F('Z to A', 'من الياء إلى الألف'),
      numeric: F('Sort as numbers', 'رتّب كأرقام'),
      lines: F('Lines', 'الأسطر'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [
      { name: 'order', type: 'select', value: 'asc', label: F('Order', 'الترتيب'), options: [{ value: 'asc', label: F('A to Z', 'من الألف إلى الياء') }, { value: 'desc', label: F('Z to A', 'من الياء إلى الألف') }] },
      { name: 'numeric', type: 'checkbox', value: false, label: F('Sort as numbers', 'رتّب كأرقام') },
    ],
    async run(files, o, ctx) {
      const all = linesOf(await files[0].text()).filter((l) => l !== '');
      if (!all.length) throw new Error(ctx.s('empty'));
      const sorted = [...all].sort((a, b) => (o.numeric ? Number(a) - Number(b) || a.localeCompare(b) : a.localeCompare(b, undefined, { sensitivity: 'base' })));
      if (o.order === 'desc') sorted.reverse();
      const body = sorted.join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + sorted.length, kv: [[ctx.s('lines'), String(sorted.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-sorted.txt` }] };
    },
  }),
};
