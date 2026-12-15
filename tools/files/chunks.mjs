/* tools/files/chunks.mjs — cut a file into parts, or put the parts back together. */
import { mountFileTool, readBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const S = {
  drop: F('Choose a file', 'اختر ملفاً'),
  dropHint: F('Split by part size, or join parts in name order', 'قسّم بحسب حجم الجزء أو اجمع الأجزاء بترتيب الاسم'),
  noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
};

const baseName = (name) => String(name || 'file').replace(/\.[^.]+$/, '');

export const tools = {
  'file-split': {
    strings: {
      ...S,
      run: F('Split it', 'قسّمه'),
      done: F('{n} parts, {s} each', '{n} جزءاً بحجم {s} لكل جزء'),
      size: F('Part size (KB)', 'حجم الجزء (كيلوبايت)'),
      parts: F('Parts', 'الأجزاء'),
      each: F('Each part', 'حجم كل جزء'),
      total: F('Total', 'الإجمالي'),
      one: F('The file is smaller than one part, so nothing was split', 'الملف أصغر من جزء واحد فلم يُقسَّم'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [{ name: 'size', type: 'number', value: 64, min: 1, max: 102400, label: ctx.s('size') }],
        async run(files, o) {
          const bytes = await readBytes(files[0]);
          const size = Math.max(1, Number(o.size) || 64) * 1024;
          const count = Math.max(1, Math.ceil(bytes.length / size));
          if (count === 1) {
            return { note: ctx.s('one'), downloads: [{ blob: new Blob([bytes], { type: 'application/octet-stream' }), name: files[0].name }] };
          }
          const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
          const entries = {};
          const base = baseName(files[0].name);
          const ext = (String(files[0].name).match(/\.[^.]+$/) || [''])[0];
          for (let i = 0; i < count; i++) {
            const slice = bytes.subarray(i * size, Math.min(bytes.length, (i + 1) * size));
            entries[`${base}.part${String(i + 1).padStart(3, '0')}${ext}`] = new Uint8Array(slice);
          }
          const zipped = zipSync(entries, { level: 0 });
          return {
            note: ctx.s('done', { n: count, s: `${Math.round(size / 1024)} KB` }),
            downloads: [{ blob: new Blob([zipped], { type: 'application/zip' }), name: `${base}-parts.zip` }],
            kv: [
              [ctx.s('parts'), String(count)],
              [ctx.s('each'), `${Math.round(size / 1024)} KB`],
              [ctx.s('total'), `${bytes.length} B`],
            ],
          };
        },
      });
    },
  },
  'file-join': {
    strings: {
      ...S,
      run: F('Join them', 'اجمعها'),
      done: F('Joined {n} files into one', 'جُمع {n} ملفاً في ملف واحد'),
      parts: F('Files joined', 'ملفات مجموعة'),
      size: F('Joined size', 'الحجم الناتج'),
      first: F('First file', 'أول ملف'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        multiple: true,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          const sorted = [...files].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
          const chunks = [];
          let total = 0;
          for (const f of sorted) {
            const b = await readBytes(f);
            chunks.push(b);
            total += b.length;
          }
          const out = new Uint8Array(total);
          let at = 0;
          for (const c of chunks) { out.set(c, at); at += c.length; }
          const name = baseName(sorted[0].name).replace(/\.part\d+$/, '') + '-joined';
          return {
            note: ctx.s('done', { n: sorted.length }),
            downloads: [{ blob: new Blob([out], { type: 'application/octet-stream' }), name }],
            kv: [
              [ctx.s('parts'), String(sorted.length)],
              [ctx.s('size'), `${total} B`],
              [ctx.s('first'), sorted[0].name],
            ],
          };
        },
      });
    },
  },
};

export default tools;
