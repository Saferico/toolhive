/* tools/pdf/render.mjs — rasterise PDF pages with pdf.js, then rebuild with pdf-lib. */
import { PDFDocument } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool, makeCanvas, fmtBytes } from '../../assets/js/kit.js';
import { baseName } from './util.mjs';

const F = (en, ar) => ({ en, ar });
const L = (o, k) => { const v = o[k]; return v && typeof v === 'object' ? v[langOf(o)] : v; };
const langOf = () => (typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'ar' : 'en');

async function pdfjs() {
  const lib = await import('../../assets/vendor/pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('../../assets/vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return lib;
}

async function renderPages(buf, scale, onProgress) {
  const lib = await pdfjs();
  const doc = await lib.getDocument({ data: new Uint8Array(buf) }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = makeCanvas(viewport.width, viewport.height);
    const c2d = canvas.getContext('2d');
    c2d.fillStyle = '#ffffff';
    c2d.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: c2d, viewport, background: '#ffffff' }).promise;
    out.push({ canvas, width: viewport.width, height: viewport.height });
    if (onProgress) onProgress(i, doc.numPages);
  }
  return out;
}

export const tools = {
  'pdf-to-images': {
    strings: {
      en: { drop: 'Choose a PDF', dropHint: 'Pages are rendered on your device', run: 'Render pages', noFile: 'Choose a PDF first', format: 'Image format', scale: 'Resolution', quality: 'JPEG quality', done: 'Rendered {n} pages', preview: 'First page preview' },
      ar: { drop: 'اختر ملف PDF', dropHint: 'تُرسم الصفحات على جهازك', run: 'تحويل إلى صور', noFile: 'اختر ملف PDF أولاً', format: 'صيغة الصورة', scale: 'الدقة', quality: 'جودة JPEG', done: 'تم تحويل {n} صفحة', preview: 'معاينة الصفحة الأولى' },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf', dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: [
          { name: 'format', type: 'select', value: 'png', label: ctx.s('format'), options: [{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }] },
          { name: 'scale', type: 'select', value: '2', label: ctx.s('scale'), options: [
            { value: '1', label: F('1× (72 dpi)', '1× (72 نقطة)') }, { value: '2', label: F('2× (144 dpi)', '2× (144 نقطة)') }, { value: '3', label: F('3× (216 dpi)', '3× (216 نقطة)') }] },
          { name: 'quality', type: 'number', value: 0.85, min: 0.3, max: 1, step: 0.05, label: ctx.s('quality') },
        ].map((o) => ({ ...o, label: L(o, 'label'), options: o.options ? o.options.map((x) => ({ value: x.value, label: L(x, 'label') })) : undefined })),
        async run(files, o, { result }) {
          const pages = await renderPages(await files[0].arrayBuffer(), Number(o.scale) || 2);
          const type = o.format === 'jpeg' ? 'image/jpeg' : 'image/png';
          const ext = o.format === 'jpeg' ? 'jpg' : 'png';
          const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
          const entries = {};
          let total = 0;
          for (let i = 0; i < pages.length; i++) {
            const blob = await new Promise((res) => pages[i].canvas.toBlob(res, type, Number(o.quality) || 0.85));
            const bytes = new Uint8Array(await blob.arrayBuffer());
            total += bytes.length;
            entries[`page-${String(i + 1).padStart(3, '0')}.${ext}`] = bytes;
            if (i === 0) result.image(new Blob([bytes], { type }), ctx.s('preview'));
          }
          const zip = zipSync(entries, { level: 0 });
          const base = baseName(files[0].name);
          return {
            downloads: [{ blob: new Blob([zip], { type: 'application/zip' }), name: `${base}-images.zip` }],
            kv: [[ctx.s('pages'), String(pages.length)], [ctx.s('size'), fmtBytes(total)]],
            note: ctx.s('done', { n: pages.length }),
          };
        },
      });
    },
  },

  'pdf-grayscale': {
    strings: {
      en: { drop: 'Choose a PDF', dropHint: 'Pages are re-rendered in grey', run: 'Convert to grayscale', noFile: 'Choose a PDF first', dpi: 'Resolution', done: 'Converted {n} pages', note: 'Pages are rebuilt as images, so the text is no longer selectable.' },
      ar: { drop: 'اختر ملف PDF', dropHint: 'تُعاد الصفحات بتدرج رمادي', run: 'تحويل إلى رمادي', noFile: 'اختر ملف PDF أولاً', dpi: 'الدقة', done: 'تم تحويل {n} صفحة', note: 'تُعاد بناء الصفحات كصور، لذلك لن يبقى النص قابلاً للتحديد.' },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf', dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: [{ name: 'scale', type: 'select', value: '2', label: ctx.s('dpi'), options: [
          { value: '1.5', label: F('1.5×', '1.5×') }, { value: '2', label: F('2×', '2×') }, { value: '3', label: F('3×', '3×') }] }].map((o) => ({ ...o, label: L(o, 'label'), options: o.options.map((x) => ({ value: x.value, label: L(x, 'label') })) })),
        async run(files, o) {
          const pages = await renderPages(await files[0].arrayBuffer(), Number(o.scale) || 2);
          const out = await PDFDocument.create();
          for (const p of pages) {
            const grey = makeCanvas(p.width, p.height);
            const g = grey.getContext('2d');
            g.filter = 'grayscale(1)';
            g.drawImage(p.canvas, 0, 0);
            const blob = await new Promise((res) => grey.toBlob(res, 'image/jpeg', 0.82));
            const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
            const page = out.addPage([p.width * 0.75, p.height * 0.75]);
            page.drawImage(img, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
          }
          const bytes = await out.save();
          return {
            downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-grayscale.pdf` }],
            note: `${ctx.s('done', { n: pages.length })} · ${ctx.s('note')}`,
          };
        },
      });
    },
  },
};
