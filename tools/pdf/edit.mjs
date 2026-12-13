/* tools/pdf/edit.mjs — page-level PDF editing, all in the browser with pdf-lib. */
import { PDFDocument, degrees } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool, h } from '../../assets/js/kit.js';
import { loadPdf, parseRanges, pageListOrAll, baseName, pdfBytes, PAGE_SIZES } from './util.mjs';

const F = (en, ar) => ({ en, ar });
const L = (o, k) => { const v = o[k]; return v && typeof v === 'object' ? v[langOf(o)] : v; };
const langOf = () => (typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'ar' : 'en');

function tool(spec) {
  return {
    strings: spec.strings,
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: spec.accept || 'application/pdf,.pdf',
        multiple: spec.multiple,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        options: (spec.options || []).map((o) => ({
          ...o,
          label: L(o, 'label'),
          help: o.help ? L(o, 'help') : undefined,
          options: o.options ? o.options.map((x) => ({ value: x.value, label: L(x, 'label') })) : undefined,
        })),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        run: (files, opts, env) => spec.run(files, opts, { ...env, ctx }),
      });
    },
  };
}

/* ------------------------------------------------------------------ merge */
const merge = tool({
  multiple: true,
  strings: {
    en: { drop: 'Choose two or more PDFs', dropHint: 'They are merged in the order listed', run: 'Merge', noFile: 'Choose at least two PDF files' },
    ar: { drop: 'اختر ملفَي PDF أو أكثر', dropHint: 'تُدمج بالترتيب المعروض', run: 'دمج', noFile: 'اختر ملفَي PDF على الأقل' },
  },
  async run(files, o, { ctx }) {
    if (files.length < 2) throw new Error(ctx.s('needTwo'));
    const out = await PDFDocument.create();
    let pages = 0;
    for (const f of files) {
      const src = await loadPdf(await f.arrayBuffer());
      const copied = await out.copyPages(src, src.getPageIndices());
      copied.forEach((p) => out.addPage(p));
      pages += copied.length;
    }
    const bytes = await pdfBytes(out);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-merged.pdf` }],
      kv: [[ctx.s('files'), String(files.length)], [ctx.s('pages'), String(pages)], [ctx.s('size'), `${Math.round(bytes.length / 1024)} KB`]],
      note: ctx.s('done', { pages }),
    };
  },
});
merge.strings.en.needTwo = 'Choose at least two PDF files';
merge.strings.ar.needTwo = 'اختر ملفَي PDF على الأقل';
merge.strings.en.files = 'Files';
merge.strings.ar.files = 'الملفات';
merge.strings.en.pages = 'Pages';
merge.strings.ar.pages = 'الصفحات';
merge.strings.en.size = 'Result size';
merge.strings.ar.size = 'حجم الناتج';
merge.strings.en.done = 'Merged {pages} pages';
merge.strings.ar.done = 'تم دمج {pages} صفحة';

/* ------------------------------------------------------------------ split */
const split = tool({
  strings: {
    en: { drop: 'Choose a PDF', dropHint: 'Nothing leaves your device', run: 'Split', noFile: 'Choose a PDF first', pages: 'Page ranges', pagesHelp: 'One file per range, e.g. 1-3, 4-6. Leave empty to split every page.', one: 'One file per page', byRange: 'By ranges', done: 'Split into {n} files' },
    ar: { drop: 'اختر ملف PDF', dropHint: 'لا شيء يغادر جهازك', run: 'تقسيم', noFile: 'اختر ملف PDF أولاً', pages: 'نطاقات الصفحات', pagesHelp: 'ملف لكل نطاق مثل 1-3, 4-6. اتركه فارغاً لتقسيم كل صفحة.', one: 'ملف لكل صفحة', byRange: 'بنطاقات', done: 'تم التقسيم إلى {n} ملف' },
  },
  options: [
    { name: 'mode', type: 'select', value: 'each', label: F('Split by', 'طريقة التقسيم'), options: [{ value: 'each', label: F('One file per page', 'ملف لكل صفحة') }, { value: 'ranges', label: F('By page ranges', 'بنطاقات الصفحات') }] },
    { name: 'ranges', type: 'text', value: '', label: F('Ranges (1-3, 4-6)', 'النطاقات (1-3, 4-6)'), help: F('Used when splitting by ranges', 'يُستخدم عند التقسيم بالنطاقات') },
  ],
  async run(files, o, { ctx }) {
    const bytes = await files[0].arrayBuffer();
    const src = await loadPdf(bytes);
    const count = src.getPageCount();
    const base = baseName(files[0].name);
    const groups = [];
    if (o.mode === 'ranges' && String(o.ranges || '').trim()) {
      for (const part of String(o.ranges).split(/[,\s]+/).filter(Boolean)) {
        groups.push({ label: part.replace(/[^\w-]/g, ''), pages: parseRanges(part, count) });
      }
    } else {
      for (let i = 0; i < count; i++) groups.push({ label: `p${i + 1}`, pages: [i] });
    }
    const made = [];
    for (const g of groups) {
      const doc = await PDFDocument.create();
      const copied = await doc.copyPages(src, g.pages);
      copied.forEach((p) => doc.addPage(p));
      made.push({ name: `${base}-${g.label}.pdf`, bytes: await pdfBytes(doc) });
    }
    if (made.length === 1) {
      return { downloads: [{ blob: new Blob([made[0].bytes], { type: 'application/pdf' }), name: made[0].name }], note: ctx.s('done', { n: 1 }) };
    }
    const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
    const entries = {};
    for (const m of made) entries[m.name] = new Uint8Array(m.bytes);
    const zip = zipSync(entries, { level: 6 });
    return {
      downloads: [{ blob: new Blob([zip], { type: 'application/zip' }), name: `${base}-split.zip` }],
      kv: [[ctx.s('files'), String(made.length)], [ctx.s('size'), `${Math.round(zip.length / 1024)} KB`]],
      note: ctx.s('done', { n: made.length }),
    };
  },
});

/* ----------------------------------------------------------------- rotate */
const rotate = tool({
  strings: {
    en: { drop: 'Choose a PDF', dropHint: '', run: 'Rotate', noFile: 'Choose a PDF first', pages: 'Pages', pagesHelp: 'Empty rotates every page', angle: 'Angle', done: 'Rotated {n} pages' },
    ar: { drop: 'اختر ملف PDF', dropHint: '', run: 'تدوير', noFile: 'اختر ملف PDF أولاً', pages: 'الصفحات', pagesHelp: 'اتركه فارغاً لتدوير كل الصفحات', angle: 'الزاوية', done: 'تم تدوير {n} صفحة' },
  },
  options: [
    { name: 'pages', type: 'text', value: '', label: F('Pages', 'الصفحات'), help: F('Empty rotates every page', 'اتركه فارغاً لتدوير كل الصفحات') },
    { name: 'angle', type: 'select', value: '90', label: F('Angle', 'الزاوية'), options: [{ value: '90', label: F('90° clockwise', '90° مع عقارب الساعة') }, { value: '180', label: F('180°', '180°') }, { value: '270', label: F('270° clockwise', '270° مع عقارب الساعة') }] },
  ],
  async run(files, o, { ctx }) {
    const doc = await loadPdf(await files[0].arrayBuffer());
    const pages = pageListOrAll(o.pages, doc.getPageCount());
    for (const i of pages) {
      const p = doc.getPage(i);
      p.setRotation(degrees((p.getRotation().angle + Number(o.angle)) % 360));
    }
    const bytes = await pdfBytes(doc);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-rotated.pdf` }],
      note: ctx.s('done', { n: pages.length }),
      kv: [[ctx.s('pages'), `${pages.length} / ${doc.getPageCount()}`]],
    };
  },
});

/* ------------------------------------------------------------ delete pages */
const del = tool({
  strings: {
    en: { drop: 'Choose a PDF', run: 'Delete pages', noFile: 'Choose a PDF first', pages: 'Pages to delete', done: 'Deleted {n} pages' },
    ar: { drop: 'اختر ملف PDF', run: 'حذف الصفحات', noFile: 'اختر ملف PDF أولاً', pages: 'الصفحات المراد حذفها', done: 'تم حذف {n} صفحة' },
  },
  options: [{ name: 'pages', type: 'text', value: '1', label: F('Pages to delete', 'الصفحات المراد حذفها'), help: F('e.g. 2, 5-7', 'مثل 2, 5-7') }],
  async run(files, o, { ctx }) {
    const doc = await loadPdf(await files[0].arrayBuffer());
    const kill = parseRanges(o.pages, doc.getPageCount());
    if (kill.length >= doc.getPageCount()) throw new Error(ctx.s('allPages'));
    [...new Set(kill)].sort((a, b) => b - a).forEach((i) => doc.removePage(i));
    const bytes = await pdfBytes(doc);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-pages-removed.pdf` }],
      note: ctx.s('done', { n: kill.length }),
      kv: [[ctx.s('left'), String(doc.getPageCount())]],
    };
  },
});
del.strings.en.allPages = 'That would delete every page';
del.strings.ar.allPages = 'هذا سيحذف كل الصفحات';
del.strings.en.left = 'Pages left';
del.strings.ar.left = 'الصفحات المتبقية';

/* ----------------------------------------------------------- extract pages */
const extract = tool({
  strings: {
    en: { drop: 'Choose a PDF', run: 'Extract', noFile: 'Choose a PDF first', pages: 'Pages to keep', done: 'Kept {n} pages' },
    ar: { drop: 'اختر ملف PDF', run: 'استخراج', noFile: 'اختر ملف PDF أولاً', pages: 'الصفحات المراد الاحتفاظ بها', done: 'تم الاحتفاظ بـ {n} صفحة' },
  },
  options: [{ name: 'pages', type: 'text', value: '1', label: F('Pages to keep', 'الصفحات المراد الاحتفاظ بها'), help: F('e.g. 1-3, 7', 'مثل 1-3, 7') }],
  async run(files, o, { ctx }) {
    const src = await loadPdf(await files[0].arrayBuffer());
    const pages = parseRanges(o.pages, src.getPageCount());
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, pages);
    copied.forEach((p) => out.addPage(p));
    const bytes = await pdfBytes(out);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-extracted.pdf` }],
      note: ctx.s('done', { n: pages.length }),
    };
  },
});

/* ----------------------------------------------------------- reorder pages */
const reorder = tool({
  strings: {
    en: { drop: 'Choose a PDF', run: 'Reorder', noFile: 'Choose a PDF first', order: 'New page order', done: 'Rebuilt {n} pages' },
    ar: { drop: 'اختر ملف PDF', run: 'ترتيب', noFile: 'اختر ملف PDF أولاً', order: 'الترتيب الجديد', done: 'أُعيد بناء {n} صفحة' },
  },
  options: [{ name: 'order', type: 'text', value: '2,1', label: F('New page order', 'الترتيب الجديد'), help: F('Every page exactly once, e.g. 3,1,2', 'كل صفحة مرة واحدة مثل 3,1,2') }],
  async run(files, o, { ctx }) {
    const src = await loadPdf(await files[0].arrayBuffer());
    const pages = parseRanges(o.order, src.getPageCount());
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, pages);
    copied.forEach((p) => out.addPage(p));
    const bytes = await pdfBytes(out);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-reordered.pdf` }],
      note: ctx.s('done', { n: pages.length }),
    };
  },
});

/* -------------------------------------------------------------------- crop */
const crop = tool({
  strings: {
    en: { drop: 'Choose a PDF', run: 'Crop', noFile: 'Choose a PDF first', margin: 'Margin to trim (pt)', done: 'Cropped {n} pages' },
    ar: { drop: 'اختر ملف PDF', run: 'قص', noFile: 'اختر ملف PDF أولاً', margin: 'الهامش المقتطع (نقطة)', done: 'تم قص {n} صفحة' },
  },
  options: [{ name: 'margin', type: 'number', value: 20, min: 0, max: 300, label: F('Margin to trim (pt)', 'الهامش المقتطع (نقطة)'), help: F('1 pt = 1/72 inch. 20 pt ≈ 7 mm', 'النقطة = 1/72 بوصة، و20 نقطة ≈ 7 مم') }],
  async run(files, o, { ctx }) {
    const doc = await loadPdf(await files[0].arrayBuffer());
    const m = Number(o.margin) || 0;
    let n = 0;
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      if (width - 2 * m < 20 || height - 2 * m < 20) continue;
      page.setCropBox(m, m, width - 2 * m, height - 2 * m);
      n++;
    }
    const bytes = await pdfBytes(doc);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-cropped.pdf` }],
      note: ctx.s('done', { n }),
    };
  },
});

/* --------------------------------------------------------------------- nup */
const nup = tool({
  strings: {
    en: { drop: 'Choose a PDF', run: 'Build sheet', noFile: 'Choose a PDF first', per: 'Pages per sheet', done: 'Built {n} sheets' },
    ar: { drop: 'اختر ملف PDF', run: 'تجهيز الورق', noFile: 'اختر ملف PDF أولاً', per: 'صفحات في الورقة', done: 'تم إنتاج {n} ورقة' },
  },
  options: [{ name: 'per', type: 'select', value: '2', label: F('Pages per sheet', 'صفحات في الورقة'), options: [{ value: '2', label: '2' }, { value: '4', label: '4' }] }],
  async run(files, o, { ctx }) {
    const src = await loadPdf(await files[0].arrayBuffer());
    const per = Number(o.per) === 4 ? 4 : 2;
    const [pw, ph] = PAGE_SIZES.a4;
    const out = await PDFDocument.create();
    const pages = src.getPages();
    const cols = per === 4 ? 2 : 2;
    const rows = per === 4 ? 2 : 1;
    const cellW = pw / cols, cellH = ph / rows;
    for (let i = 0; i < pages.length; i += per) {
      const sheet = out.addPage([pw, ph]);
      for (let k = 0; k < per && i + k < pages.length; k++) {
        const emb = await out.embedPage(pages[i + k]);
        const scale = Math.min(cellW / emb.width, cellH / emb.height);
        const w = emb.width * scale, hh = emb.height * scale;
        const col = k % cols, row = Math.floor(k / cols);
        sheet.drawPage(emb, {
          x: col * cellW + (cellW - w) / 2,
          y: ph - (row + 1) * cellH + (cellH - hh) / 2,
          width: w, height: hh,
        });
      }
    }
    const bytes = await pdfBytes(out);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-${per}up.pdf` }],
      note: ctx.s('done', { n: out.getPageCount() }),
    };
  },
});

/* --------------------------------------------------------------- page size */
const pageSize = tool({
  strings: {
    en: { drop: 'Choose a PDF', run: 'Resize pages', noFile: 'Choose a PDF first', size: 'Page size', orient: 'Orientation', done: 'Resized {n} pages' },
    ar: { drop: 'اختر ملف PDF', run: 'تغيير المقاس', noFile: 'اختر ملف PDF أولاً', size: 'مقاس الصفحة', orient: 'الاتجاه', done: 'تم تغيير مقاس {n} صفحة' },
  },
  options: [
    { name: 'size', type: 'select', value: 'a4', label: F('Page size', 'مقاس الصفحة'), options: [{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }, { value: 'a3', label: 'A3' }, { value: 'a5', label: 'A5' }] },
    { name: 'orient', type: 'select', value: 'auto', label: F('Orientation', 'الاتجاه'), options: [{ value: 'auto', label: F('Keep each page', 'حسب الصفحة') }, { value: 'portrait', label: F('Portrait', 'طولي') }, { value: 'landscape', label: F('Landscape', 'عرضي') }] },
  ],
  async run(files, o, { ctx }) {
    const src = await loadPdf(await files[0].arrayBuffer());
    const [baseW, baseH] = PAGE_SIZES[o.size] || PAGE_SIZES.a4;
    const out = await PDFDocument.create();
    for (const page of src.getPages()) {
      const emb = await out.embedPage(page);
      const landscape = o.orient === 'landscape' || (o.orient === 'auto' && page.getWidth() > page.getHeight());
      const [pw, ph] = landscape ? [baseH, baseW] : [baseW, baseH];
      const sheet = out.addPage([pw, ph]);
      const scale = Math.min(pw / emb.width, ph / emb.height);
      const w = emb.width * scale, hh = emb.height * scale;
      sheet.drawPage(emb, { x: (pw - w) / 2, y: (ph - hh) / 2, width: w, height: hh });
    }
    const bytes = await pdfBytes(out);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-${o.size}.pdf` }],
      note: ctx.s('done', { n: out.getPageCount() }),
    };
  },
});

/* ---------------------------------------------------------------- flatten */
const flatten = tool({
  strings: {
    en: { drop: 'Choose a PDF with a form', run: 'Flatten', noFile: 'Choose a PDF first', done: 'Form fields are now part of the page' },
    ar: { drop: 'اختر ملف PDF يحتوي نموذجاً', run: 'تسطيح', noFile: 'اختر ملف PDF أولاً', done: 'أصبحت حقول النموذج جزءاً من الصفحة' },
  },
  async run(files, o, { ctx }) {
    const doc = await loadPdf(await files[0].arrayBuffer());
    const form = doc.getForm();
    const fields = form.getFields().length;
    form.flatten();
    const bytes = await pdfBytes(doc);
    return {
      downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-flattened.pdf` }],
      note: ctx.s('done'),
      kv: [[ctx.s('fields'), String(fields)]],
    };
  },
});
flatten.strings.en.fields = 'Form fields';
flatten.strings.ar.fields = 'حقول النموذج';

export const tools = {
  'pdf-merge': merge,
  'pdf-split': split,
  'pdf-rotate': rotate,
  'pdf-delete-pages': del,
  'pdf-extract-pages': extract,
  'pdf-reorder-pages': reorder,
  'pdf-crop': crop,
  'pdf-nup': nup,
  'pdf-page-size': pageSize,
  'pdf-flatten': flatten,
};
