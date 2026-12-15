/* tools/files/parts5.mjs — split by bytes, join lines, tabs to spaces. */
import { mountFileTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const baseName = (n) => String(n || 'file').replace(/\.[^.]+$/, '') || 'file';
const S = {
  drop: F('Choose a file', 'اختر ملفاً'),
  dropHint: F('Handled in the page, never uploaded', 'يُعالج داخل الصفحة ولا يُرفع'),
  noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
};

const fileTool = (spec) => ({
  strings: { ...S, ...spec.strings },
  mount(root, ctx) {
    return mountFileTool(root, ctx, {
      accept: spec.accept,
      dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
      options: (spec.options || []).map((o) => ({ ...o, label: o.label[ctx.lang] })),
      run: (files, o) => spec.run(files, o, ctx),
    });
  },
});

export const tools = {
  'file-split-every-n-bytes': fileTool({
    accept: '*/*',
    strings: {
      run: F('Split the file', 'قسّم الملف'),
      bytes: F('Bytes per part', 'بايتات لكل جزء'),
      parts: F('Parts', 'الأجزاء'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [{ name: 'bytes', type: 'number', value: 100000, min: 1, max: 10000000, label: F('Bytes per part', 'بايتات لكل جزء') }],
    async run(files, o, ctx) {
      const bytes = new Uint8Array(await files[0].arrayBuffer());
      if (!bytes.length) throw new Error(ctx.s('empty'));
      const size = Math.max(1, Number(o.bytes) || 100000);
      const ext = (String(files[0].name).match(/\.([^.]+)$/) || [, 'bin'])[1];
      const base = baseName(files[0].name);
      const downloads = [];
      for (let i = 0, part = 1; i < bytes.length; i += size, part++) {
        downloads.push({ blob: new Blob([bytes.slice(i, i + size)]), name: `${base}-part${part}.${ext}` });
      }
      return {
        text: `${ctx.s('parts')}: ${downloads.length}\n` + downloads.map((d) => d.name).join('\n'),
        note: ctx.s('parts') + ': ' + downloads.length,
        kv: [[ctx.s('parts'), String(downloads.length)]],
        downloads,
      };
    },
  }),

  'file-join-lines': fileTool({
    accept: 'text/*,.txt,.csv,.json,.md,.log',
    strings: {
      run: F('Join the lines', 'اضم الأسطر'),
      sep: F('Join with', 'اضم بـ'),
      skip: F('Skip empty lines', 'تجاهل الأسطر الفارغة'),
      lines: F('Lines', 'الأسطر'),
      empty: F('That file is empty', 'هذا الملف فارغ'),
    },
    options: [
      { name: 'sep', type: 'text', value: ' ', label: F('Join with', 'اضم بـ') },
      { name: 'skip', type: 'checkbox', value: true, label: F('Skip empty lines', 'تجاهل الأسطر الفارغة') },
    ],
    async run(files, o, ctx) {
      const all = String(await files[0].text()).replace(/\n$/, '').split(/\r?\n/);
      const list = o.skip ? all.filter((l) => l.trim() !== '') : all;
      if (!list.length) throw new Error(ctx.s('empty'));
      const body = list.join(String(o.sep ?? ' '));
      return {
        text: body,
        note: ctx.s('lines') + ': ' + list.length,
        kv: [[ctx.s('lines'), String(list.length)]],
        downloads: [{ blob: blobFromText(body + '\n'), name: `${baseName(files[0].name)}-joined.txt` }],
      };
    },
  }),

  'file-tab-to-space': fileTool({
    accept: 'text/*,.txt,.csv,.json,.md,.log,.tsv',
    strings: {
      run: F('Replace the tabs', 'استبدل علامات الجدولة'),
      width: F('Spaces per tab', 'مسافات لكل جدولة'),
      count: F('Tabs replaced', 'علامات الجدولة المستبدلة'),
      none: F('No tabs in that file', 'لا علامات جدولة في هذا الملف'),
    },
    options: [{ name: 'width', type: 'number', value: 4, min: 1, max: 16, label: F('Spaces per tab', 'مسافات لكل جدولة') }],
    async run(files, o, ctx) {
      const text = await files[0].text();
      const tabs = (text.match(/\t/g) || []).length;
      if (!tabs) throw new Error(ctx.s('none'));
      const width = Math.max(1, Number(o.width) || 4);
      const body = text.replace(/\t/g, ' '.repeat(width));
      return {
        text: body,
        note: ctx.s('count') + ': ' + tabs,
        kv: [[ctx.s('count'), String(tabs)]],
        downloads: [{ blob: blobFromText(body), name: `${baseName(files[0].name)}-spaces.txt` }],
      };
    },
  }),
};
