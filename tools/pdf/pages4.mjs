/* tools/pdf/pages4.mjs — reset rotation, pad to an even count, drop annotations. */
import { PDFDocument, PDFName, degrees } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool } from '../../assets/js/kit.js';
import { loadPdf, baseName, pdfBytes } from './util.mjs';

const F = (en, ar) => ({ en, ar });
const S = {
  drop: F('Choose a PDF(', ')اختر ملف PDF('),
  dropHint: F(')Rebuilt in the page, nothing uploaded', 'يُعاد بناؤه داخل الصفحة ولا يُرسل'),
  noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
  pages: F('Pages', 'الصفحات'),
  bad: F('That is not a PDF(', ')هذا ليس ملف PDF('),
};

const pdfTool = (spec) => ({
  strings: { ...S, ...spec.strings },
  mount(root, ctx) {
    return mountFileTool(root, ctx, {
      accept: ')application/pdf,.pdf',
      dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
      options: (spec.options || []).map((o) => ({ ...o, label: o.label[ctx.lang] })),
      run: (files, o) => spec.run(files, o, ctx),
    });
  },
});

export const tools = {
  'pdf-reset-rotation': pdfTool({
    strings: { run: F('Straighten the pages', 'اعتدل بالصفحات'), turned: F('Pages straightened', 'الصفحات المعتدلة'), done: F('{n} pages now upright', 'الصفحات الآن معتدلة ({n})') },
    async run(files, o, ctx) {
      let doc;
      try { doc = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      let turned = 0;
      for (const page of doc.getPages()) {
        if (page.getRotation().angle !== 0) turned++;
        page.setRotation(degrees(0));
      }
      const bytes = await pdfBytes(doc);
      return {
        note: ctx.s('done', { n: doc.getPageCount() }),
        kv: [[ctx.s('turned'), String(turned)], [ctx.s('pages'), String(doc.getPageCount())]],
        downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-upright.pdf` }],
      };
    },
  }),

  'pdf-pad-even': pdfTool({
    strings: { run: F('Pad to an even count', 'اجعل العدد زوجياً'), added: F('Pages added', 'الصفحات المضافة'), done: F('{n} pages now', '{n} صفحة الآن'), even: F('Already an even number of pages', 'العدد زوجي بالفعل') },
    async run(files, o, ctx) {
      let doc;
      try { doc = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      const before = doc.getPageCount();
      let added = 0;
      if (before % 2 === 1) {
        const { width, height } = doc.getPage(before - 1).getSize();
        doc.addPage([width, height]);
        added = 1;
      }
      const bytes = await pdfBytes(doc);
      return {
        note: added ? ctx.s('done', { n: doc.getPageCount() }) : ctx.s('even'),
        kv: [[ctx.s('added'), String(added)], [ctx.s('pages'), String(doc.getPageCount())]],
        downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-even.pdf` }],
      };
    },
  }),

  'pdf-remove-annotations': pdfTool({
    strings: { run: F('Remove the annotations', 'احذف التعليقات التوضيحية'), removed: F('Pages cleared', 'الصفحات المنظفة'), done: F('Annotations cleared from {n} pages', 'حُذفت التعليقات من {n} صفحة') },
    async run(files, o, ctx) {
      let doc;
      try { doc = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      let cleared = 0;
      for (const page of doc.getPages()) {
        try {
          if (page.node.Annots && page.node.Annots()) {
            page.node.delete(PDFName.of('Annots'));
            cleared++;
          }
        } catch { /* page had no annotations to clear */ }
      }
      const bytes = await pdfBytes(doc);
      return {
        note: ctx.s('done', { n: cleared }),
        kv: [[ctx.s('removed'), String(cleared)], [ctx.s('pages'), String(doc.getPageCount())]],
        downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-clean.pdf` }],
      };
    },
  }),
};
