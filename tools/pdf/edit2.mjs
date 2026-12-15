/* tools/pdf/edit2.mjs — page surgery: duplicate, insert blanks, strip metadata, scale. */
import { PDFDocument, StandardFonts, rgb } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool } from '../../assets/js/kit.js';
import { baseName } from './util.mjs';

const F = (en, ar) => ({ en, ar });

async function loadPdf(files) {
  const bytes = new Uint8Array(await files[0].arrayBuffer());
  try { return await PDFDocument.load(bytes, { ignoreEncryption: true }); } catch { throw new Error('bad'); }
}

export const tools = {
  'pdf-duplicate-pages': {
    strings: {
      drop: F('Choose a PDF', 'اختر ملف PDF'),
      dropHint: F('Edited in the page, nothing uploaded', 'يُعدّل داخل الصفحة ولا يُرسل'),
      noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
      run: F('Duplicate', 'كرّر'),
      pages: F('Pages to duplicate (1,3 or 2-4, blank for all)', 'الصفحات المطلوب تكرارها (1,3 أو 2-4، فارغ للكل)'),
      times: F('How many copies', 'كم نسخة'),
      done: F('{n} pages now', '{n} صفحة الآن'),
      bad: F('That is not a PDF', 'هذا ليس ملف PDF'),
      none: F('No pages matched that list', 'لا صفحات تطابق هذه القائمة'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf',
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: [
          { name: 'pages', type: 'text', value: '', label: ctx.s('pages') },
          { name: 'times', type: 'number', value: '1', min: '1', max: '20', label: ctx.s('times') },
        ],
        async run(files, o) {
          let doc;
          try { doc = await loadPdf(files); } catch { throw new Error(ctx.s('bad')); }
          const total = doc.getPageCount();
          const pick = [];
          const spec = String(o.pages || '').trim();
          if (!spec) for (let i = 1; i <= total; i++) pick.push(i);
          else {
            for (const part of spec.split(',')) {
              const m = part.trim().match(/^(\d+)\s*-\s*(\d+)$/);
              if (m) { for (let i = Number(m[1]); i <= Number(m[2]); i++) pick.push(i); }
              else if (/^\d+$/.test(part.trim())) pick.push(Number(part.trim()));
            }
          }
          const valid = pick.filter((p) => p >= 1 && p <= total);
          if (!valid.length) throw new Error(ctx.s('none'));
          const times = Math.min(20, Math.max(1, Number(o.times || 1)));
          for (const n of valid) {
            for (let k = 0; k < times; k++) {
              const [copy] = await doc.copyPages(doc, [n - 1]);
              doc.insertPage(n + k, copy);
            }
          }
          const out = await doc.save();
          const name = `${baseName(files[0].name)}-duplicated.pdf`;
          return { note: ctx.s('done', { n: doc.getPageCount() }), downloads: [{ blob: new Blob([out], { type: 'application/pdf' }), name }], kv: [[ctx.s('pages'), String(doc.getPageCount())]] };
        },
      });
    },
  },

  'pdf-blank-page': {
    strings: {
      drop: F('Choose a PDF', 'اختر ملف PDF'),
      dropHint: F('Edited in the page, nothing uploaded', 'يُعدّل داخل الصفحة ولا يُرسل'),
      noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
      run: F('Add blank pages', 'أضف صفحات فارغة'),
      after: F('Insert after page (0 for the front)', 'أدخل بعد الصفحة (0 للأمام)'),
      count: F('How many blank pages', 'كم صفحة فارغة'),
      done: F('{n} pages now', '{n} صفحة الآن'),
      bad: F('That is not a PDF', 'هذا ليس ملف PDF'),
      range: F('Use a page number inside the document', 'استخدم رقم صفحة داخل المستند'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf',
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: [
          { name: 'after', type: 'number', value: '0', min: '0', max: '5000', label: ctx.s('after') },
          { name: 'count', type: 'number', value: '1', min: '1', max: '50', label: ctx.s('count') },
        ],
        async run(files, o) {
          let doc;
          try { doc = await loadPdf(files); } catch { throw new Error(ctx.s('bad')); }
          const total = doc.getPageCount();
          const after = Number(o.after ?? 0);
          if (after < 0 || after > total) throw new Error(ctx.s('range'));
          const count = Math.min(50, Math.max(1, Number(o.count || 1)));
          const { width, height } = doc.getPage(Math.max(0, after - 1) || 0).getSize();
          for (let i = 0; i < count; i++) doc.insertPage(after + i, [width, height]);
          const out = await doc.save();
          const name = `${baseName(files[0].name)}-blanks.pdf`;
          return { note: ctx.s('done', { n: doc.getPageCount() }), downloads: [{ blob: new Blob([out], { type: 'application/pdf' }), name }], kv: [[ctx.s('count'), String(count)]] };
        },
      });
    },
  },

  'pdf-remove-metadata': {
    strings: {
      drop: F('Choose a PDF', 'اختر ملف PDF'),
      dropHint: F('Title, author, subject and keywords cleared', 'تُمسح العناوين والكاتب والموضوع والكلمات'),
      noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
      run: F('Clear the metadata', 'امسح البيانات الوصفية'),
      done: F('Metadata cleared', 'تم مسح البيانات الوصفية'),
      bad: F('That is not a PDF', 'هذا ليس ملف PDF'),
      had: F('Fields cleared', 'حقول ممسوحة'),
      keep: F('Keep the creation date', 'احتفظ بتاريخ الإنشاء'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf',
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: [{ name: 'keep', type: 'checkbox', value: false, label: ctx.s('keep') }],
        async run(files, o) {
          let doc;
          try { doc = await loadPdf(files); } catch { throw new Error(ctx.s('bad')); }
          const before = doc.getTitle() || doc.getAuthor() || doc.getSubject() || doc.getKeywords() || doc.getProducer() || '';
          doc.setTitle('');
          doc.setAuthor('');
          doc.setSubject('');
          doc.setKeywords([]);
          doc.setProducer('');
          doc.setCreator('');
          if (o.keep !== true) doc.setCreationDate(new Date(0));
          const out = await doc.save();
          const name = `${baseName(files[0].name)}-clean.pdf`;
          return {
            note: ctx.s('done'),
            downloads: [{ blob: new Blob([out], { type: 'application/pdf' }), name }],
            kv: [[ctx.s('had'), before ? 'title, author, subject, keywords' : 'none found']],
          };
        },
      });
    },
  },

  'pdf-scale-pages': {
    strings: {
      drop: F('Choose a PDF', 'اختر ملف PDF'),
      dropHint: F('Every page scaled by the same factor', 'تُقاس كل الصفحات بالمعامل نفسه'),
      noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
      run: F('Scale', 'غيّر المقياس'),
      factor: F('Scale factor (1 keeps the size)', 'معامل المقياس (1 يحفظ الحجم)'),
      done: F('{n} pages scaled', '{n} صفحة بمقياس جديد'),
      bad: F('That is not a PDF', 'هذا ليس ملف PDF'),
      range: F('Use a factor between 0.1 and 4', 'استخدم معاملاً بين 0.1 و4'),
      size: F('First page size', 'مقاس الصفحة الأولى'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf',
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: [{ name: 'factor', type: 'number', value: '1.5', min: '0.1', max: '4', step: '0.05', label: ctx.s('factor') }],
        async run(files, o) {
          let doc;
          try { doc = await loadPdf(files); } catch { throw new Error(ctx.s('bad')); }
          const f = Number(o.factor || 1);
          if (!(f >= 0.1 && f <= 4)) throw new Error(ctx.s('range'));
          for (const page of doc.getPages()) page.scale(f, f);
          const out = await doc.save();
          const first = doc.getPage(0).getSize();
          const name = `${baseName(files[0].name)}-scaled.pdf`;
          return {
            note: ctx.s('done', { n: doc.getPageCount() }),
            downloads: [{ blob: new Blob([out], { type: 'application/pdf' }), name }],
            kv: [[ctx.s('factor'), String(f)], [ctx.s('size'), `${Math.round(first.width)} x ${Math.round(first.height)} pt`]],
          };
        },
      });
    },
  },
};

export default tools;
