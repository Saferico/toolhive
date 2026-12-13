/* tools/pdf/stamp.mjs — watermark, page numbers and metadata. */
import { PDFDocument, StandardFonts, degrees, rgb } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool } from '../../assets/js/kit.js';
import { loadPdf, baseName, pdfBytes } from './util.mjs';

const F = (en, ar) => ({ en, ar });
const L = (o, k) => { const v = o[k]; return v && typeof v === 'object' ? v[langOf(o)] : v; };
const langOf = () => (typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'ar' : 'en');
const hexToRgb = (hex) => {
  const m = String(hex).replace('#', '').match(/^([0-9a-f]{6})$/i);
  const v = m ? m[1] : '888888';
  return rgb(parseInt(v.slice(0, 2), 16) / 255, parseInt(v.slice(2, 4), 16) / 255, parseInt(v.slice(4, 6), 16) / 255);
};

function tool(spec) {
  return {
    strings: spec.strings,
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf',
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: spec.options.map((o) => ({
          ...o, label: L(o, 'label'), help: o.help ? L(o, 'help') : undefined,
          options: o.options ? o.options.map((x) => ({ value: x.value, label: L(x, 'label') })) : undefined,
        })),
        run: (files, opts, env) => spec.run(files, opts, { ...env, ctx }),
      });
    },
  };
}

const watermark = tool({
  strings: {
    en: { drop: 'Choose a PDF', dropHint: 'Your file stays on this device', run: 'Add watermark', noFile: 'Choose a PDF first', text: 'Watermark text', size: 'Font size', opacity: 'Opacity', color: 'Colour', angle: 'Angle', done: 'Stamped {n} pages' },
    ar: { drop: 'اختر ملف PDF', dropHint: 'ملفك يبقى على هذا الجهاز', run: 'إضافة العلامة', noFile: 'اختر ملف PDF أولاً', text: 'نص العلامة', size: 'حجم الخط', opacity: 'الشفافية', color: 'اللون', angle: 'الزاوية', done: 'تم الختم على {n} صفحة' },
  },
  options: [
    { name: 'text', type: 'text', value: 'DRAFT', label: F('Watermark text', 'نص العلامة المائية') },
    { name: 'size', type: 'number', value: 48, min: 6, max: 200, label: F('Font size', 'حجم الخط') },
    { name: 'opacity', type: 'number', value: 0.25, min: 0.05, max: 1, step: 0.05, label: F('Opacity', 'الشفافية') },
    { name: 'color', type: 'color', value: '#888888', label: F('Colour', 'اللون') },
    { name: 'angle', type: 'number', value: 45, min: -90, max: 90, label: F('Angle', 'الزاوية') },
  ],
  async run(files, o, { ctx }) {
    const doc = await loadPdf(await files[0].arrayBuffer());
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const text = String(o.text || '').slice(0, 120) || 'DRAFT';
    const size = Number(o.size) || 48;
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      const tw = font.widthOfTextAtSize(text, size);
      page.drawText(text, {
        x: width / 2 - (tw / 2) * Math.cos((Number(o.angle) || 0) * Math.PI / 180),
        y: height / 2 - size / 2,
        size, font, color: hexToRgb(o.color), opacity: Number(o.opacity) || 0.25,
        rotate: degrees(Number(o.angle) || 0),
      });
    }
    const bytes = await pdfBytes(doc);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-watermarked.pdf` }],
      note: ctx.s('done', { n: doc.getPageCount() }),
    };
  },
});

const pageNumbers = tool({
  strings: {
    en: { drop: 'Choose a PDF', dropHint: '', run: 'Add page numbers', noFile: 'Choose a PDF first', pos: 'Position', start: 'Start at', fmt: 'Format', size: 'Font size', done: 'Numbered {n} pages' },
    ar: { drop: 'اختر ملف PDF', dropHint: '', run: 'إضافة الترقيم', noFile: 'اختر ملف PDF أولاً', pos: 'الموضع', start: 'يبدأ من', fmt: 'الصيغة', size: 'حجم الخط', done: 'تم ترقيم {n} صفحة' },
  },
  options: [
    { name: 'pos', type: 'select', value: 'bc', label: F('Position', 'الموضع'), options: [
      { value: 'bc', label: F('Bottom centre', 'أسفل الوسط') }, { value: 'br', label: F('Bottom right', 'أسفل اليمين') },
      { value: 'bl', label: F('Bottom left', 'أسفل اليسار') }, { value: 'tc', label: F('Top centre', 'أعلى الوسط') }] },
    { name: 'start', type: 'number', value: 1, min: 0, max: 9999, label: F('Start at', 'يبدأ من') },
    { name: 'fmt', type: 'select', value: 'n', label: F('Format', 'الصيغة'), options: [
      { value: 'n', label: F('1', '1') }, { value: 'n_of', label: F('1 of N', '1 من N') }, { value: 'dash', label: F('- 1 -', '- 1 -') }] },
    { name: 'size', type: 'number', value: 11, min: 6, max: 40, label: F('Font size', 'حجم الخط') },
  ],
  async run(files, o, { ctx }) {
    const doc = await loadPdf(await files[0].arrayBuffer());
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    const start = Number(o.start) || 1;
    pages.forEach((page, i) => {
      const n = start + i;
      let label = String(n);
      if (o.fmt === 'n_of') label = `${n} of ${pages.length}`;
      if (o.fmt === 'dash') label = `- ${n} -`;
      const { width, height } = page.getSize();
      const size = Number(o.size) || 11;
      const tw = font.widthOfTextAtSize(label, size);
      const x = o.pos.endsWith('r') ? width - tw - 36 : o.pos.endsWith('l') ? 36 : (width - tw) / 2;
      const y = o.pos.startsWith('t') ? height - 30 : 24;
      page.drawText(label, { x, y, size, font, color: rgb(0.25, 0.25, 0.25) });
    });
    const bytes = await pdfBytes(doc);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-numbered.pdf` }],
      note: ctx.s('done', { n: pages.length }),
    };
  },
});

const metadata = tool({
  strings: {
    en: { drop: 'Choose a PDF', dropHint: '', run: 'Save metadata', noFile: 'Choose a PDF first', title: 'Title', author: 'Author', subject: 'Subject', keywords: 'Keywords', done: 'Metadata saved' },
    ar: { drop: 'اختر ملف PDF', dropHint: '', run: 'حفظ البيانات', noFile: 'اختر ملف PDF أولاً', title: 'العنوان', author: 'المؤلف', subject: 'الموضوع', keywords: 'الكلمات المفتاحية', done: 'تم حفظ البيانات' },
  },
  options: [
    { name: 'title', type: 'text', value: '', label: F('Title', 'العنوان') },
    { name: 'author', type: 'text', value: '', label: F('Author', 'المؤلف') },
    { name: 'subject', type: 'text', value: '', label: F('Subject', 'الموضوع') },
    { name: 'keywords', type: 'text', value: '', label: F('Keywords', 'الكلمات المفتاحية') },
  ],
  async run(files, o, { ctx }) {
    const doc = await loadPdf(await files[0].arrayBuffer());
    if (o.title) doc.setTitle(String(o.title));
    if (o.author) doc.setAuthor(String(o.author));
    if (o.subject) doc.setSubject(String(o.subject));
    if (o.keywords) doc.setKeywords(String(o.keywords).split(',').map((s) => s.trim()).filter(Boolean));
    doc.setModificationDate(new Date());
    const bytes = await pdfBytes(doc);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-metadata.pdf` }],
      note: ctx.s('done'),
      kv: [[ctx.s('title'), doc.getTitle() || '—'], [ctx.s('author'), doc.getAuthor() || '—'], [ctx.s('subject'), doc.getSubject() || '—']],
    };
  },
});

export const tools = {
  'pdf-watermark': watermark,
  'pdf-page-numbers': pageNumbers,
  'pdf-metadata': metadata,
};
