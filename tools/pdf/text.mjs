/* tools/pdf/text.mjs — header and footer text on every page, all local with pdf-lib. */
import { PDFDocument, StandardFonts, rgb } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool } from '../../assets/js/kit.js';
import { loadPdf, baseName, pdfBytes } from './util.mjs';

const F = (en, ar) => ({ en, ar });
const lang = () => (document.documentElement.lang === 'ar' ? 'ar' : 'en');

const headerFooter = {
  strings: {
    en: { drop: 'Choose a PDF', dropHint: 'Text is added to every page you choose', run: 'Add header and footer', noFile: 'Choose a PDF first', done: 'Added to {n} pages', header: 'Header text', footer: 'Footer text', size: 'Text size', skip: 'Skip the first page' },
    ar: { drop: 'اختر ملف PDF', dropHint: 'يُضاف النص إلى كل صفحة تختارها', run: 'أضف الترويسة والتذييل', noFile: 'اختر ملف PDF أولاً', done: 'أُضيف إلى {n} صفحة', header: 'نص الترويسة', footer: 'نص التذييل', size: 'حجم النص', skip: 'تخطَّ الصفحة الأولى' },
  },
  mount(root, ctx) {
    const L = (o) => (typeof o === 'object' ? o[lang()] : o);
    return mountFileTool(root, ctx, {
      accept: 'application/pdf,.pdf',
      dropLabel: ctx.s('drop'),
      dropHint: ctx.s('dropHint'),
      noFile: ctx.s('noFile'),
      action: ctx.s('run'),
      options: [
        { name: 'header', type: 'text', value: 'Confidential', label: L(F('Header text', 'نص الترويسة')) },
        { name: 'footer', type: 'text', value: '', label: L(F('Footer text', 'نص التذييل')), help: L(F('Use {page} and {pages} for numbers', 'استخدم {page} و{pages} للأرقام')) },
        { name: 'size', type: 'number', value: 9, label: L(F('Text size', 'حجم النص')) },
        { name: 'skipFirst', type: 'checkbox', value: false, label: L(F('Skip the first page', 'تخطَّ الصفحة الأولى')) },
      ],
      async run(files, o) {
        const doc = await loadPdf(await files[0].arrayBuffer());
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const size = Math.min(36, Math.max(4, Number(o.size) || 9));
        const pages = doc.getPages();
        let touched = 0;
        pages.forEach((page, i) => {
          if (o.skipFirst && i === 0) return;
          const { width, height } = page.getSize();
          const fill = (tpl) => String(tpl || '').replace(/\{page\}/g, String(i + 1)).replace(/\{pages\}/g, String(pages.length));
          if (o.header) {
            const text = fill(o.header);
            const w = font.widthOfTextAtSize(text, size);
            page.drawText(text, { x: (width - w) / 2, y: height - size - 12, size, font, color: rgb(0.25, 0.25, 0.25) });
          }
          if (o.footer) {
            const text = fill(o.footer);
            const w = font.widthOfTextAtSize(text, size);
            page.drawText(text, { x: (width - w) / 2, y: 14, size, font, color: rgb(0.25, 0.25, 0.25) });
          }
          touched++;
        });
        const bytes = await pdfBytes(doc);
        return {
          downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-header-footer.pdf` }],
          note: ctx.s('done', { n: touched }),
          kv: [[ctx.lang === 'ar' ? 'الصفحات' : 'Pages', `${touched} / ${pages.length}`]],
        };
      },
    });
  },
};

export const tools = { 'pdf-header-footer': headerFooter };
export default tools;
