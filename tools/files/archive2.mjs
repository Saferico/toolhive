/* tools/files/archive2.mjs — list a zip and pull one file out of it. */
import { mountFileTool, readBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'zip-extract': {
    strings: {
      drop: F('Choose a .zip file', 'اختر ملف .zip'),
      dropHint: F('Listed and unpacked in the page', 'يُعرض ويُفك داخل الصفحة'),
      noFile: F('Choose a zip first', 'اختر ملف zip أولاً'),
      run: F('Open it', 'افتحه'),
      done: F('{n} files in the archive', '{n} ملفاً في الأرشيف'),
      bad: F('That is not a zip file', 'هذا ليس ملف zip'),
      notFound: F('There is no file with that name in the archive', 'لا يوجد ملف بهذا الاسم في الأرشيف'),
      entry: F('File to extract (exact name, or leave empty to list only)', 'الملف المراد استخراجه (الاسم الدقيق، أو اتركه فارغاً للعرض فقط)'),
      files: F('Files', 'الملفات'),
      size: F('Unpacked size', 'الحجم بعد الفك'),
      largest: F('Largest file', 'أكبر ملف'),
      listed: F('Listed only', 'عرض فقط'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.zip,application/zip',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [{ name: 'entry', type: 'text', value: '', label: ctx.s('entry') }],
        async run(files, o) {
          const bytes = await readBytes(files[0]);
          const { unzipSync } = await import('../../assets/vendor/fflate.esm.js');
          let entries;
          try { entries = unzipSync(bytes); } catch { throw new Error(ctx.s('bad')); }
          const names = Object.keys(entries).filter((n) => !n.endsWith('/'));
          const rows = names.map((n) => [n, `${entries[n].length} B`]).sort((a, b) => a[0] < b[0] ? -1 : 1);
          const total = names.reduce((n, k) => n + entries[k].length, 0);
          const largest = rows.reduce((a, b) => (entries[b[0]].length > (entries[a] ? entries[a].length : -1) ? b[0] : a), rows[0] ? rows[0][0] : '');
          const want = String(o.entry || '').trim();
          const downloads = [];
          let note = ctx.s('done', { n: names.length });
          if (want) {
            if (!entries[want]) throw new Error(ctx.s('notFound'));
            downloads.push({ blob: new Blob([entries[want]], { type: 'application/octet-stream' }), name: want.split('/').pop() });
            note = want;
          }
          return {
            note,
            downloads,
            table: { headers: ['file', 'size'], rows },
            kv: [
              [ctx.s('files'), String(names.length)],
              [ctx.s('size'), `${total} B`],
              [ctx.s('largest'), largest || '—'],
              [ctx.s('listed'), String(rows.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
