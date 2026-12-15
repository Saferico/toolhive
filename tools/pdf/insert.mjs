/* tools/pdf/insert.mjs — add blank pages anywhere in a PDF. */
import { mountFileTool, readBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'pdf-insert-blank-pages': {
    strings: {
      drop: F('Choose a PDF', 'اختر ملف PDF'),
      dropHint: F('Blank pages match the size of their neighbour', 'تأخذ الصفحات الفارغة مقاس جارتها'),
      noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
      run: F('Insert them', 'أدرجها'),
      done: F('{n} blank pages added', 'أُضيفت {n} صفحة فارغة'),
      bad: F('That is not a readable PDF', 'هذا ليس ملف PDF مقروءاً'),
      badCount: F('Ask for between 1 and 100 pages', 'اطلب بين 1 و100 صفحة'),
      after: F('Insert after page (0 for the end)', 'أدرج بعد الصفحة (0 للنهاية)'),
      count: F('How many blank pages', 'كم صفحة فارغة'),
      pages: F('Pages before', 'الصفحات قبل'),
      afterOut: F('Pages after', 'الصفحات بعد'),
      inserted: F('Inserted', 'المُدرج'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          { name: 'after', type: 'number', value: 0, min: 0, max: 5000, label: ctx.s('after') },
          { name: 'count', type: 'number', value: 1, min: 1, max: 100, label: ctx.s('count') },
        ],
        async run(files, o) {
          const bytes = await readBytes(files[0]);
          const { PDFDocument } = await import('../../assets/vendor/pdf-lib.esm.js');
          let doc;
          try { doc = await PDFDocument.load(bytes, { ignoreEncryption: true }); }
          catch { throw new Error(ctx.s('bad')); }
          const n = Number(o.count) || 1;
          if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('badCount'));
          const before = doc.getPageCount();
          const after = Math.max(0, Math.min(before, Number(o.after) || 0));
          const ref = doc.getPage(Math.min(before - 1, Math.max(0, after - 1)));
          const size = ref ? ref.getSize() : { width: 595.28, height: 841.89 };
          for (let i = 0; i < n; i++) doc.insertPage(after + i, [size.width, size.height]);
          const out = await doc.save();
          const name = String(files[0].name || 'document.pdf').replace(/\.pdf$/i, '') + '-with-blanks.pdf';
          return {
            downloads: [{ blob: new Blob([out], { type: 'application/pdf' }), name }],
            note: ctx.s('done', { n }),
            kv: [
              [ctx.s('pages'), String(before)],
              [ctx.s('afterOut'), String(doc.getPageCount())],
              [ctx.s('inserted'), String(n)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
