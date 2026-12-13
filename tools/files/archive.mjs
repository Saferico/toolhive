/* tools/files/archive.mjs — make a zip from files, and list what is inside one. */
import { mountFileTool, blobFromText, fmtBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const L = (o, ctx) => o[ctx.lang];

export const tools = {
  'zip-create': {
    strings: {
      en: { drop: 'Choose the files to pack', hint: 'Several files at once is fine; folders keep their structure', run: 'Make the zip', noFile: 'Choose at least one file', done: 'Zipped {n} files', name: 'Archive name', nameHelp: 'The .zip ending is added for you', files: 'Files', before: 'Total before', after: 'Zip size', saved: 'Saved' },
      ar: { drop: 'اختر الملفات المراد ضغطها', hint: 'يمكن اختيار عدة ملفات، والمجلدات تحفظ هيكلها', run: 'أنشئ الملف المضغوط', noFile: 'اختر ملفاً واحداً على الأقل', done: 'ضُغطت {n} ملفات', name: 'اسم الملف المضغوط', nameHelp: 'تُضاف .zip تلقائياً', files: 'الملفات', before: 'الحجم قبل', after: 'حجم الملف المضغوط', saved: 'الموفَّر' },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '',
        multiple: true,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('hint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          { name: 'name', type: 'text', value: 'archive', label: ctx.s('name'), help: ctx.s('nameHelp') },
        ],
        async run(files, o) {
          const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
          const entries = {};
          let before = 0;
          for (const f of files) {
            const path = (f.webkitRelativePath || f.name).replace(/^\/+/, '');
            entries[path] = new Uint8Array(await f.arrayBuffer());
            before += f.size;
          }
          const zipped = zipSync(entries, { level: 6 });
          const blob = new Blob([zipped], { type: 'application/zip' });
          const base = String(o.name || 'archive').replace(/\.zip$/i, '').replace(/[^\w.-]+/g, '-') || 'archive';
          const savedPct = before ? Math.round((1 - blob.size / before) * 100) : 0;
          const saved = savedPct > 0 ? `${savedPct}%` : F('none, the files are tiny', 'لا يوجد، الملفات صغيرة')[ctx.lang];
          return {
            note: ctx.s('done', { n: files.length }),
            downloads: [{ blob, name: `${base}.zip` }],
            text: Object.keys(entries).sort().join('\n'),
            kv: [
              [ctx.s('files'), String(files.length)],
              [ctx.s('before'), fmtBytes(before)],
              [ctx.s('after'), fmtBytes(blob.size)],
              [ctx.s('saved'), saved],
            ],
          };
        },
      });
    },
  },

  'zip-list': {
    strings: {
      en: { drop: 'Choose a .zip file', hint: 'Shows every entry with its size, no need to unpack it', run: 'List the contents', noFile: 'Choose a zip first', done: 'Read {n} entries', entries: 'Entries', biggest: 'Biggest entry', total: 'Unpacked total', bad: 'That file is not a readable zip' },
      ar: { drop: 'اختر ملف .zip', hint: 'يعرض كل محتويات الملف وأحجامها دون فك الضغط', run: 'اعرض المحتويات', noFile: 'اختر ملفاً مضغوطاً أولاً', done: 'قُرئت {n} مدخلات', entries: 'المدخلات', biggest: 'أكبر مدخل', total: 'الحجم بعد الفك', bad: 'هذا الملف ليس ملفاً مضغوطاً صالحاً' },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.zip,application/zip',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('hint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          const { unzipSync } = await import('../../assets/vendor/fflate.esm.js');
          let entries;
          try {
            entries = unzipSync(new Uint8Array(await files[0].arrayBuffer()));
          } catch {
            throw new Error(ctx.s('bad'));
          }
          const names = Object.keys(entries).sort();
          let total = 0;
          let biggest = '';
          let biggestSize = -1;
          const rows = names.map((n) => {
            const size = entries[n].length;
            total += size;
            if (size > biggestSize) { biggestSize = size; biggest = n; }
            return `${n}\t${fmtBytes(size)}`;
          });
          return {
            note: ctx.s('done', { n: names.length }),
            text: rows.join('\n'),
            kv: [
              [ctx.s('entries'), String(names.length)],
              [ctx.s('biggest'), biggest ? `${biggest} (${fmtBytes(biggestSize)})` : '—'],
              [ctx.s('total'), fmtBytes(total)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
