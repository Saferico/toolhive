/* tools/files/hash.mjs — the SHA digest of a file, computed in the page. */
import { mountFileTool, fmtBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'file-hash': {
    strings: {
      en: { drop: 'Choose a file', hint: 'Read locally; the file never leaves the page', run: 'Hash it', noFile: 'Choose a file first', algo: 'Algorithm', size: 'Size', done: 'Hashed with {a}', files: 'Files' },
      ar: { drop: 'اختر ملفاً', hint: 'يُقرأ محلياً ولا يغادر الصفحة', run: 'احسب البصمة', noFile: 'اختر ملفاً أولاً', algo: 'الخوارزمية', size: 'الحجم', done: 'حُسبت بـ {a}', files: 'الملفات' },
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
          { name: 'algo', type: 'select', value: 'SHA-256', label: ctx.s('algo'), options: [
            { value: 'SHA-256', label: 'SHA-256' },
            { value: 'SHA-1', label: 'SHA-1' },
            { value: 'SHA-512', label: 'SHA-512' },
          ] },
        ],
        async run(files, o) {
          const algo = ['SHA-256', 'SHA-1', 'SHA-512'].includes(o.algo) ? o.algo : 'SHA-256';
          const lines = [];
          for (const f of files) {
            const buf = await crypto.subtle.digest(algo, await f.arrayBuffer());
            const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
            lines.push(`${hex}  ${f.name}`);
          }
          return {
            note: ctx.s('done', { a: algo }),
            text: lines.join('\n'),
            kv: [
              [ctx.s('files'), String(files.length)],
              [ctx.s('size'), files.map((f) => fmtBytes(f.size)).join(', ')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
