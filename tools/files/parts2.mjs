/* tools/files/parts2.mjs — take the head or tail, grep, rotate, split and add a BOM. */
import { mountFileTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const baseName = (n) => String(n || 'file').replace(/\.[^.]+$/, '') || 'file';
const S = {
  drop: F('Choose a text file', 'اختر ملفاً نصياً'),
  dropHint: F('Read in the page, never uploaded', 'يُقرأ داخل الصفحة ولا يُرفع'),
  noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
};

const textFile = (extra) => ({
  strings: { ...S, ...extra.strings },
  mount(root, ctx) {
    return mountFileTool(root, ctx, {
      accept: 'text/*,.txt,.csv,.json,.md,.log,.xml,.yaml,.yml',
      dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
      options: (extra.options || []).map((o) => ({ ...o, label: o.label[ctx.lang] })),
      run: (files, o) => extra.run(files, o, ctx),
    });
  },
});

export const tools = {
  'file-head': textFile({
    strings: {
      run: F('Take the first lines', 'خذ أول الأسطر'),
      lines: F('Lines', 'الأسطر'),
      kept: F('Lines kept', 'الأسطر المحفوظة'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [{ name: 'lines', type: 'number', value: 10, min: 1, max: 100000, label: F('Lines', 'الأسطر') }],
    async run(files, o, ctx) {
      const text = await files[0].text();
      if (!text) throw new Error(ctx.s('empty'));
      const n = Math.max(1, Number(o.lines) || 10);
      const picked = text.split(/\r?\n/).slice(0, n);
      const body = picked.join('\n');
      return { text: body, note: ctx.s('kept') + ': ' + picked.length, kv: [[ctx.s('kept'), String(picked.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-head.txt` }] };
    },
  }),

  'file-tail': textFile({
    strings: {
      run: F('Take the last lines', 'خذ آخر الأسطر'),
      lines: F('Lines', 'الأسطر'),
      kept: F('Lines kept', 'الأسطر المحفوظة'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [{ name: 'lines', type: 'number', value: 10, min: 1, max: 100000, label: F('Lines', 'الأسطر') }],
    async run(files, o, ctx) {
      const text = await files[0].text();
      if (!text) throw new Error(ctx.s('empty'));
      const n = Math.max(1, Number(o.lines) || 10);
      const all = text.replace(/\n$/, '').split(/\r?\n/);
      const picked = all.slice(Math.max(0, all.length - n));
      const body = picked.join('\n');
      return { text: body, note: ctx.s('kept') + ': ' + picked.length, kv: [[ctx.s('kept'), String(picked.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-tail.txt` }] };
    },
  }),

  'file-grep': textFile({
    strings: {
      run: F('Keep the matching lines', 'احتفظ بالأسطر المطابقة'),
      pattern: F('Pattern (regular expression)', 'النمط (تعبير نمطي)'),
      ignoreCase: F('Ignore case', 'تجاهل حالة الأحرف'),
      invert: F('Drop the matching lines instead', 'احذف الأسطر المطابقة بدلاً من ذلك'),
      kept: F('Lines kept', 'الأسطر المحفوظة'),
      read: F('Lines read', 'الأسطر المقروءة'),
      none: F('No lines matched', 'لا أسطر مطابقة'),
      badRe: F('That pattern is not a valid expression', 'هذا النمط غير صالح'),
    },
    options: [
      { name: 'pattern', type: 'text', value: 'error', label: F('Pattern (regular expression)', 'النمط') },
      { name: 'ignoreCase', type: 'checkbox', value: true, label: F('Ignore case', 'تجاهل حالة الأحرف') },
      { name: 'invert', type: 'checkbox', value: false, label: F('Drop the matching lines instead', 'احذف المطابق') },
    ],
    async run(files, o, ctx) {
      let re;
      try { re = new RegExp(String(o.pattern || ''), o.ignoreCase ? 'i' : ''); } catch { throw new Error(ctx.s('badRe')); }
      const all = (await files[0].text()).split(/\r?\n/).filter((l, i, arr) => !(i === arr.length - 1 && l === ''));
      const kept = all.filter((l) => (o.invert ? !re.test(l) : re.test(l)));
      if (!kept.length) throw new Error(ctx.s('none'));
      const body = kept.join('\n');
      return { text: body, note: ctx.s('kept') + ': ' + kept.length, kv: [[ctx.s('read'), String(all.length)], [ctx.s('kept'), String(kept.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-grep.txt` }] };
    },
  }),

  'file-rotate-lines': textFile({
    strings: {
      run: F('Rotate', 'دوّر'),
      by: F('Shift by lines (negative goes up)', 'أزح بعدد أسطر (السالب لأعلى)'),
      lines: F('Lines', 'الأسطر'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [{ name: 'by', type: 'number', value: 1, min: -100000, max: 100000, label: F('Shift by lines', 'أزح بعدد أسطر') }],
    async run(files, o, ctx) {
      const all = (await files[0].text()).replace(/\n$/, '').split(/\r?\n/);
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const n = Number(o.by) || 0;
      const k = ((n % all.length) + all.length) % all.length;
      const rotated = [...all.slice(all.length - k), ...all.slice(0, all.length - k)];
      const body = rotated.join('\n');
      return { text: body, note: ctx.s('lines') + ': ' + all.length, kv: [[ctx.s('lines'), String(all.length)]], downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-rotated.txt` }] };
    },
  }),

  'file-add-bom': textFile({
    strings: {
      run: F('Add a UTF-8 BOM', 'أضف BOM بترميز UTF-8'),
      bytes: F('Bytes', 'البايتات'),
      written: F('BOM added', 'أُضيف BOM'),
    },
    async run(files, o, ctx) {
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      const has = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
      const body = has ? bytes : new Uint8Array([0xef, 0xbb, 0xbf, ...bytes]);
      return {
        text: ctx.s('written'),
        note: ctx.s('written'),
        kv: [[ctx.s('bytes'), String(body.length)]],
        downloads: [{ blob: new Blob([body], { type: 'text/plain;charset=utf-8' }), name: `${baseName(files[0].name)}-bom.txt` }],
      };
    },
  }),

  'file-split-by-lines': textFile({
    strings: {
      run: F('Split the file', 'قسّم الملف'),
      per: F('Lines per part', 'أسطر في كل جزء'),
      parts: F('Parts', 'الأجزاء'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [{ name: 'per', type: 'number', value: 100, min: 1, max: 100000, label: F('Lines per part', 'أسطر في كل جزء') }],
    async run(files, o, ctx) {
      const all = (await files[0].text()).replace(/\n$/, '').split(/\r?\n/);
      if (!all.length || (all.length === 1 && all[0] === '')) throw new Error(ctx.s('empty'));
      const per = Math.max(1, Number(o.per) || 100);
      const base = baseName(files[0].name);
      const downloads = [];
      for (let i = 0; i * per < all.length; i++) {
        const chunk = all.slice(i * per, (i + 1) * per).join('\n') + '\n';
        downloads.push({ blob: blobFromText(chunk), name: `${base}-part${i + 1}.txt` });
      }
      return { text: `${ctx.s('parts')}: ${downloads.length}\n` + downloads.map((d) => d.name).join('\n'), note: ctx.s('parts') + ': ' + downloads.length, kv: [[ctx.s('parts'), String(downloads.length)]], downloads };
    },
  }),
};
