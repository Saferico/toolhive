/* tools/pdf/pages3.mjs — reorder, swap, border, split, margins, metadata and page text counts. */
import { PDFDocument, rgb } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool } from '../../assets/js/kit.js';
import { loadPdf, baseName, pdfBytes } from './util.mjs';

const F = (en, ar) => ({ en, ar });

async function pdfjs() {
  const lib = await import('../../assets/vendor/pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('../../assets/vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return lib;
}

async function pageTexts(file) {
  const lib = await pdfjs();
  const buf = await file.arrayBuffer();
  const doc = await lib.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim());
  }
  return pages;
}

const S = {
  drop: F('Choose a PDF', 'اختر ملف PDF'),
  dropHint: F('Rebuilt in the page, nothing uploaded', 'يُعاد بناؤه داخل الصفحة ولا يُرسل'),
  noFile: F('Choose a PDF first', 'اختر ملف PDF أولاً'),
  pages: F('Pages', 'الصفحات'),
};

const pdfTool = (spec) => ({
  strings: { ...S, ...spec.strings },
  mount(root, ctx) {
    return mountFileTool(root, ctx, {
      accept: 'application/pdf,.pdf',
      dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
      options: (spec.options || []).map((o) => ({ ...o, label: o.label[ctx.lang], options: o.options && o.options.map((x) => ({ ...x, label: x.label[ctx.lang] })) })),
      run: (files, o) => spec.run(files, o, ctx),
    });
  },
});

export const tools = {
  'pdf-reverse-pages': pdfTool({
    strings: { run: F('Reverse the pages', 'اعكس ترتيب الصفحات'), done: F('{n} pages, last first', '{n} صفحة، الأخيرة أولاً'), bad: F('That is not a PDF', 'هذا ليس ملف PDF') },
    async run(files, o, ctx) {
      let src;
      try { src = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      const total = src.getPageCount();
      const order = Array.from({ length: total }, (_, i) => total - 1 - i);
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, order);
      pages.forEach((p) => out.addPage(p));
      const bytes = await pdfBytes(out);
      return { note: ctx.s('done', { n: total }), kv: [[ctx.s('pages'), String(total)]], downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-reversed.pdf` }] };
    },
  }),

  'pdf-swap-pages': pdfTool({
    strings: { run: F('Swap the two pages', 'بدّل الصفحتين'), first: F('First page', 'الصفحة الأولى'), second: F('Second page', 'الصفحة الثانية'), done: F('Swapped {a} and {b}', 'بُدّلت {a} و{b}'), bad: F('That is not a PDF', 'هذا ليس ملف PDF'), range: F('Both page numbers must be inside the document', 'رقمَا الصفحة يجب أن يكونا داخل الملف') },
    options: [
      { name: 'first', type: 'number', value: 1, min: 1, max: 9999, label: F('First page', 'الصفحة الأولى') },
      { name: 'second', type: 'number', value: 2, min: 1, max: 9999, label: F('Second page', 'الصفحة الثانية') },
    ],
    async run(files, o, ctx) {
      let src;
      try { src = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      const total = src.getPageCount();
      const a = Number(o.first) || 1, b = Number(o.second) || 2;
      if (a > total || b > total) throw new Error(ctx.s('range'));
      const order = Array.from({ length: total }, (_, i) => i);
      order[a - 1] = b - 1;
      order[b - 1] = a - 1;
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, order);
      pages.forEach((p) => out.addPage(p));
      const bytes = await pdfBytes(out);
      return { note: ctx.s('done', { a, b }), kv: [[ctx.s('pages'), String(total)]], downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-swapped.pdf` }] };
    },
  }),

  'pdf-page-border': pdfTool({
    strings: { run: F('Draw a border', 'ارسم إطاراً'), width: F('Line width', 'سُمك الخط'), inset: F('Inset (pt)', 'الإزاحة (نقطة)'), done: F('Bordered {n} pages', 'أُطّرت {n} صفحة'), bad: F('That is not a PDF', 'هذا ليس ملف PDF') },
    options: [
      { name: 'width', type: 'number', value: 2, min: 0.5, max: 20, label: F('Line width', 'سُمك الخط') },
      { name: 'inset', type: 'number', value: 12, min: 0, max: 100, label: F('Inset (pt)', 'الإزاحة (نقطة)') },
    ],
    async run(files, o, ctx) {
      let doc;
      try { doc = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      const lw = Number(o.width) || 2;
      const inset = Math.max(0, Number(o.inset) || 12);
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        page.drawRectangle({
          x: inset, y: inset,
          width: Math.max(1, width - inset * 2), height: Math.max(1, height - inset * 2),
          borderColor: rgb(0.1, 0.1, 0.1), borderWidth: lw,
        });
      }
      const bytes = await pdfBytes(doc);
      return { note: ctx.s('done', { n: doc.getPageCount() }), kv: [[ctx.s('pages'), String(doc.getPageCount())]], downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-bordered.pdf` }] };
    },
  }),

  'pdf-split-odd-even': pdfTool({
    strings: { run: F('Split odd and even', 'افصل الفردي والزوجي'), odd: F('Odd pages', 'الصفحات الفردية'), even: F('Even pages', 'الصفحات الزوجية'), done: F('{n} odd and {m} even', '{n} فردية و{m} زوجية') },
    async run(files, o, ctx) {
      let src;
      try { src = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      const total = src.getPageCount();
      const odd = [], even = [];
      for (let i = 0; i < total; i++) (i % 2 === 0 ? odd : even).push(i);
      const downloads = [];
      for (const [label, list] of [[ctx.s('odd'), odd], [ctx.s('even'), even]]) {
        if (!list.length) continue;
        const doc = await PDFDocument.create();
        const pages = await doc.copyPages(src, list);
        pages.forEach((p) => doc.addPage(p));
        const bytes = await pdfBytes(doc);
        downloads.push({ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-${label.toLowerCase().replace(/\s+/g, '-')}.pdf` });
      }
      return { note: ctx.s('done', { n: odd.length, m: even.length }), kv: [[ctx.s('odd'), String(odd.length)], [ctx.s('even'), String(even.length)]], downloads };
    },
  }),

  'pdf-page-margins': pdfTool({
    strings: { run: F('Add margins', 'أضف هوامش'), top: F('Top (pt)', 'أعلى (نقطة)'), bottom: F('Bottom (pt)', 'أسفل (نقطة)'), left: F('Left (pt)', 'يسار (نقطة)'), right: F('Right (pt)', 'يمين (نقطة)'), done: F('Margins on {n} pages', 'هوامش على {n} صفحة') },
    options: [
      { name: 'top', type: 'number', value: 24, min: 0, max: 300, label: F('Top (pt)', 'أعلى (نقطة)') },
      { name: 'bottom', type: 'number', value: 24, min: 0, max: 300, label: F('Bottom (pt)', 'أسفل (نقطة)') },
      { name: 'left', type: 'number', value: 24, min: 0, max: 300, label: F('Left (pt)', 'يسار (نقطة)') },
      { name: 'right', type: 'number', value: 24, min: 0, max: 300, label: F('Right (pt)', 'يمين (نقطة)') },
    ],
    async run(files, o, ctx) {
      let src;
      try { src = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      const t = Number(o.top) || 0, b = Number(o.bottom) || 0, l = Number(o.left) || 0, r = Number(o.right) || 0;
      const out = await PDFDocument.create();
      for (const page of src.getPages()) {
        const { width, height } = page.getSize();
        const np = out.addPage([width + l + r, height + t + b]);
        const emb = await out.embedPage(page);
        np.drawPage(emb, { x: l, y: b, width, height });
      }
      const bytes = await pdfBytes(out);
      return { note: ctx.s('done', { n: out.getPageCount() }), kv: [[ctx.s('pages'), String(out.getPageCount())]], downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-margins.pdf` }] };
    },
  }),

  'pdf-set-metadata': pdfTool({
    strings: { run: F('Set the details', 'اضبط البيانات'), title: F('Title', 'العنوان'), author: F('Author', 'المؤلف'), subject: F('Subject', 'الموضوع'), keywords: F('Keywords', 'الكلمات المفتاحية'), done: F('Details saved', 'حُفظت البيانات'), bad: F('That is not a PDF', 'هذا ليس ملف PDF') },
    options: [
      { name: 'title', type: 'text', value: '', label: F('Title', 'العنوان') },
      { name: 'author', type: 'text', value: '', label: F('Author', 'المؤلف') },
      { name: 'subject', type: 'text', value: '', label: F('Subject', 'الموضوع') },
      { name: 'keywords', type: 'text', value: '', label: F('Keywords', 'الكلمات المفتاحية') },
    ],
    async run(files, o, ctx) {
      let doc;
      try { doc = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      if (o.title) doc.setTitle(String(o.title));
      if (o.author) doc.setAuthor(String(o.author));
      if (o.subject) doc.setSubject(String(o.subject));
      if (o.keywords) doc.setKeywords(String(o.keywords).split(',').map((k) => k.trim()).filter(Boolean));
      const bytes = await pdfBytes(doc);
      return { note: ctx.s('done'), kv: [[ctx.s('title'), String(o.title || '')], [ctx.s('author'), String(o.author || '')]], downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-meta.pdf` }] };
    },
  }),

  'pdf-word-count': pdfTool({
    strings: { run: F('Count the words', 'عُدّ الكلمات'), words: F('Words', 'الكلمات'), characters: F('Characters', 'الأحرف'), done: F('{n} words in {p} pages', '{n} كلمة في {p} صفحة'), empty: F('This PDF has no selectable text. It is probably a scan.', 'لا نص قابل للتحديد في هذا الملف، وغالباً هو صورة ممسوحة.') },
    async run(files, o, ctx) {
      const pages = await pageTexts(files[0]);
      const all = pages.join(' ').trim();
      const words = all ? all.split(/\s+/).filter(Boolean) : [];
      if (!words.length) throw new Error(ctx.s('empty'));
      return { text: String(words.length), note: ctx.s('done', { n: words.length, p: pages.length }), kv: [[ctx.s('words'), String(words.length)], [ctx.s('characters'), String(all.length)], [ctx.s('pages'), String(pages.length)]] };
    },
  }),

  'pdf-to-markdown': pdfTool({
    strings: { run: F('Convert to Markdown', 'حوّل إلى Markdown'), done: F('{n} pages of text', '{n} صفحة من النص'), empty: F('This PDF has no selectable text. It is probably a scan.', 'لا نص قابل للتحديد في هذا الملف، وغالباً هو صورة ممسوحة.'), download: F('Download .md', 'تنزيل md') },
    async run(files, o, ctx) {
      const pages = await pageTexts(files[0]);
      if (!pages.some((p) => p)) throw new Error(ctx.s('empty'));
      const body = pages.map((p, i) => (p ? `<!-- page ${i + 1} -->\n\n${p}` : `<!-- page ${i + 1} -->`)).join('\n\n---\n\n');
      return { text: body, note: ctx.s('done', { n: pages.length }), kv: [[ctx.s('pages'), String(pages.length)]], downloads: [{ blob: new Blob([body + '\n'], { type: 'text/markdown;charset=utf-8' }), name: `${baseName(files[0].name)}.md` }] };
    },
  }),

  'pdf-page-stats': pdfTool({
    strings: { run: F('Measure the pages', 'قِس الصفحات'), words: F('Words', 'الكلمات'), per: F('Words per page', 'كلمات لكل صفحة'), pages: F('Pages', 'الصفحات'), empty: F('This PDF has no selectable text. It is probably a scan.', 'لا نص قابل للتحديد في هذا الملف، وغالباً هو صورة ممسوحة.') },
    async run(files, o, ctx) {
      const pages = await pageTexts(files[0]);
      const counts = pages.map((p) => (p ? p.split(/\s+/).filter(Boolean).length : 0));
      const total = counts.reduce((a, b) => a + b, 0);
      if (!total) throw new Error(ctx.s('empty'));
      const body = counts.map((n, i) => `${String(i + 1).padStart(3)} ${n}`).join('\n');
      return { text: body, note: ctx.s('pages') + ': ' + pages.length, kv: [[ctx.s('pages'), String(pages.length)], [ctx.s('words'), String(total)], [ctx.s('per'), String(Math.round((total / pages.length) * 10) / 10)]] };
    },
  }),

  'pdf-remove-blank-pages': pdfTool({
    strings: { run: F('Drop the blank pages', 'احذف الصفحات الفارغة'), removed: F('Pages removed', 'الصفحات المحذوفة'), kept: F('Pages kept', 'الصفحات الباقية'), done: F('{n} pages left', 'بقيت {n} صفحة'), all: F('Every page looks blank, so there is nothing to keep', 'كل الصفحات تبدو فارغة، فلا شيء ليبقى') },
    async run(files, o, ctx) {
      const texts = await pageTexts(files[0]);
      let src;
      try { src = await loadPdf(await files[0].arrayBuffer()); } catch { throw new Error(ctx.s('bad')); }
      const keep = texts.map((t, i) => (t ? i : -1)).filter((i) => i >= 0);
      if (!keep.length) throw new Error(ctx.s('all'));
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, keep);
      pages.forEach((p) => out.addPage(p));
      const bytes = await pdfBytes(out);
      return {
        note: ctx.s('done', { n: keep.length }),
        kv: [[ctx.s('kept'), String(keep.length)], [ctx.s('removed'), String(texts.length - keep.length)]],
        downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-no-blanks.pdf` }],
      };
    },
  }),
};
