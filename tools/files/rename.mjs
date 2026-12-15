/* tools/files/rename.mjs — rename a batch of files to one pattern, in a zip. */
import { mountFileTool, readBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const S = {
  drop: F('Choose the files to rename', 'اختر الملفات المراد تسميتها'),
  dropHint: F('{n} becomes a number, {name} keeps the old name', '{n} يصبح رقماً و{name} يحتفظ بالاسم القديم'),
  noFile: F('Choose at least one file', 'اختر ملفاً واحداً على الأقل'),
};

export const tools = {
  'batch-rename': {
    strings: {
      ...S,
      run: F('Rename them', 'أعد تسميتها'),
      done: F('{n} files renamed', 'أُعيدت تسمية {n} ملفاً'),
      pattern: F('Name pattern', 'نمط الاسم'),
      start: F('Start numbering at', 'ابدأ الترقيم من'),
      lower: F('Lowercase names', 'أحرف صغيرة'),
      files: F('Files', 'الملفات'),
      first: F('First new name', 'أول اسم جديد'),
      size: F('Zip size', 'حجم الملف المضغوط'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        multiple: true,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          { name: 'pattern', type: 'text', value: 'file-{n}', label: ctx.s('pattern') },
          { name: 'start', type: 'number', value: 1, min: 0, max: 100000, label: ctx.s('start') },
          { name: 'lower', type: 'checkbox', value: true, label: ctx.s('lower') },
        ],
        async run(files, o) {
          const pattern = String(o.pattern || 'file-{n}');
          const start = Number(o.start) || 1;
          const sorted = [...files].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
          const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
          const entries = {};
          const rows = [];
          for (let i = 0; i < sorted.length; i++) {
            const f = sorted[i];
            const dot = f.name.lastIndexOf('.');
            const ext = dot > 0 ? f.name.slice(dot) : '';
            const stem = dot > 0 ? f.name.slice(0, dot) : f.name;
            let name = pattern.replace(/\{n\}/g, String(start + i)).replace(/\{name\}/g, stem) + ext;
            if (o.lower !== false) name = name.toLowerCase();
            entries[name] = new Uint8Array(await readBytes(f));
            rows.push([f.name, name]);
          }
          const zipped = zipSync(entries, { level: 0 });
          const names = Object.keys(entries);
          return {
            note: ctx.s('done', { n: names.length }),
            downloads: [{ blob: new Blob([zipped], { type: 'application/zip' }), name: 'renamed.zip' }],
            table: { headers: ['old', 'new'], rows },
            kv: [
              [ctx.s('files'), String(names.length)],
              [ctx.s('first'), names[0]],
              [ctx.s('size'), `${zipped.length} B`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
