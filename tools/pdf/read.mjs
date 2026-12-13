/* tools/pdf/read.mjs — PDF information and text extraction (pdf.js, on device). */
import { mountFileTool, h } from '../../assets/js/kit.js';
import { loadPdf, pageSizeLabel } from './util.mjs';

const F = (en, ar) => ({ en, ar });

async function pdfjs() {
  const lib = await import('../../assets/vendor/pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('../../assets/vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return lib;
}

export const tools = {
  'pdf-info': {
    strings: {
      en: { drop: 'Choose a PDF', dropHint: 'Read locally, never uploaded', run: 'Read the file', noFile: 'Choose a PDF first', pages: 'Pages', size: 'File size', pageSize: 'Page size', rotation: 'Rotation', title: 'Title', author: 'Author', producer: 'Producer', created: 'Created', encrypted: 'Encrypted', yes: 'yes', no: 'no', done: 'Read {n} pages' },
      ar: { drop: 'اختر ملف PDF', dropHint: 'يُقرأ محلياً ولا يُرفع', run: 'قراءة الملف', noFile: 'اختر ملف PDF أولاً', pages: 'الصفحات', size: 'حجم الملف', pageSize: 'مقاس الصفحة', rotation: 'الدوران', title: 'العنوان', author: 'المؤلف', producer: 'المنتج', created: 'تاريخ الإنشاء', encrypted: 'مشفّر', yes: 'نعم', no: 'لا', done: 'تمت قراءة {n} صفحة' },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf', dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        async run(files) {
          const buf = await files[0].arrayBuffer();
          const doc = await loadPdf(buf);
          const pages = doc.getPages();
          const first = pages[0];
          const { width, height } = first.getSize();
          const created = doc.getCreationDate();
          const kv = [
            [ctx.s('pages'), String(doc.getPageCount())],
            [ctx.s('size'), `${(buf.byteLength / 1024).toFixed(0)} KB`],
            [ctx.s('pageSize'), `${pageSizeLabel(width, height)} · ${Math.round(width)} × ${Math.round(height)} pt`],
            [ctx.s('rotation'), `${first.getRotation().angle}°`],
            [ctx.s('title'), doc.getTitle() || '—'],
            [ctx.s('author'), doc.getAuthor() || '—'],
            [ctx.s('producer'), doc.getProducer() || '—'],
            [ctx.s('created'), created ? created.toISOString().slice(0, 19).replace('T', ' ') : '—'],
          ];
          return { kv, note: ctx.s('done', { n: doc.getPageCount() }) };
        },
      });
    },
  },

  'pdf-to-text': {
    strings: {
      en: { drop: 'Choose a PDF', dropHint: 'Text is pulled out on your device', run: 'Extract text', noFile: 'Choose a PDF first', done: 'Extracted text from {n} pages', empty: 'This PDF has no selectable text. It is probably a scan.', download: 'Download .txt' },
      ar: { drop: 'اختر ملف PDF', dropHint: 'يُستخرج النص على جهازك', run: 'استخراج النص', noFile: 'اختر ملف PDF أولاً', done: 'تم استخراج النص من {n} صفحة', empty: 'لا يحتوي هذا الملف على نص قابل للتحديد، وغالباً هو صورة ممسوحة.', download: 'تنزيل txt' },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf', dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        async run(files) {
          const lib = await pdfjs();
          const buf = await files[0].arrayBuffer();
          const doc = await lib.getDocument({ data: new Uint8Array(buf) }).promise;
          const parts = [];
          for (let i = 1; i <= doc.numPages; i++) {
            const page = await doc.getPage(i);
            const content = await page.getTextContent();
            let line = '';
            let lastY = null;
            const lines = [];
            for (const item of content.items) {
              const y = item.transform[5];
              if (lastY !== null && Math.abs(y - lastY) > 2) { lines.push(line.trimEnd()); line = ''; }
              line += item.str + (item.hasEOL ? '\n' : '');
              lastY = y;
            }
            if (line.trim()) lines.push(line.trimEnd());
            parts.push(`--- page ${i} ---\n${lines.join('\n')}`);
          }
          const text = parts.join('\n\n');
          const base = String(files[0].name).replace(/\.[^.]+$/, '');
          const has = text.replace(/--- page \d+ ---/g, '').trim().length > 0;
          return {
            text: has ? text : ctx.s('empty'),
            ok: has,
            downloads: has ? [{ blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), name: `${base}.txt` }] : [],
            note: has ? ctx.s('done', { n: doc.numPages }) : ctx.s('empty'),
          };
        },
      });
    },
  },
};
