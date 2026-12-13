/* tools/pdf/compress.mjs — shrink a PDF by re-rendering its pages as JPEGs.
   Honest by design: if the result is not smaller, the original is returned unchanged. */
import { PDFDocument } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool, makeCanvas, fmtBytes } from '../../assets/js/kit.js';
import { baseName } from './util.mjs';

const F = (en, ar) => ({ en, ar });
const lang = () => (document.documentElement.lang === 'ar' ? 'ar' : 'en');

async function pdfjs() {
  const lib = await import('../../assets/vendor/pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('../../assets/vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return lib;
}

export const tools = {
  'pdf-compress': {
    strings: {
      en: {
        drop: 'Choose a PDF', dropHint: 'Pages are re-rendered on your device', run: 'Compress',
        noFile: 'Choose a PDF first', quality: 'Quality', done: 'Compressed', noGain: 'Already smaller than any re-render; original kept',
        before: 'Before', after: 'After', pages: 'Pages', note: 'Pages become images, so text is no longer selectable.',
      },
      ar: {
        drop: 'اختر ملف PDF', dropHint: 'تُعاد الصفحات إلى صور على جهازك', run: 'اضغط',
        noFile: 'اختر ملف PDF أولاً', quality: 'الجودة', done: 'تم الضغط', noGain: 'الملف أصغر من أي إعادة رسم؛ تم الاحتفاظ بالأصل',
        before: 'قبل', after: 'بعد', pages: 'الصفحات', note: 'تتحول الصفحات إلى صور، فلا يعود النص قابلاً للتحديد.',
      },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'application/pdf,.pdf',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [{
          name: 'quality', type: 'select', value: 'medium', label: ctx.s('quality'),
          options: [
            { value: 'screen', label: F('Smallest (96 dpi)', 'الأصغر (96 نقطة)') },
            { value: 'medium', label: F('Balanced (144 dpi)', 'متوازن (144 نقطة)') },
            { value: 'high', label: F('Best looking (200 dpi)', 'الأفضل شكلاً (200 نقطة)') },
          ].map((o) => ({ value: o.value, label: o.label[lang()] })),
        }],
        async run(files) {
          const original = new Uint8Array(await files[0].arrayBuffer());
          const srcSize = original.length;
          const q = { screen: [96, 0.6], medium: [144, 0.72], high: [200, 0.85] }[
            (document.querySelector('[data-opt="quality"]') || {}).value || 'medium'
          ] || [144, 0.72];
          const [dpi, jpegQuality] = q;
          const lib = await pdfjs();
          // pdf.js transfers (detaches) the buffer it is given, so hand it a copy.
          const srcDoc = await lib.getDocument({ data: original.slice() }).promise;
          const outDoc = await PDFDocument.create();
          for (let i = 1; i <= srcDoc.numPages; i++) {
            const page = await srcDoc.getPage(i);
            const points = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({ scale: dpi / 72 });
            const canvas = makeCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
            const c2d = canvas.getContext('2d');
            c2d.fillStyle = '#ffffff';
            c2d.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: c2d, viewport, background: '#ffffff' }).promise;
            const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', jpegQuality));
            const jpg = await outDoc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
            const p = outDoc.addPage([points.width, points.height]);
            p.drawImage(jpg, { x: 0, y: 0, width: points.width, height: points.height });
          }
          const bytes = await outDoc.save({ useObjectStreams: true });
          const smaller = bytes.length < srcSize;
          const payload = smaller ? bytes : original;
          return {
            downloads: [{
              blob: new Blob([payload], { type: 'application/pdf' }),
              name: `${baseName(files[0].name)}${smaller ? '-compressed' : ''}.pdf`,
            }],
            note: smaller ? `${ctx.s('done')} · ${ctx.s('note')}` : ctx.s('noGain'),
            kv: [
              [ctx.s('before'), fmtBytes(srcSize)],
              [ctx.s('after'), fmtBytes(bytes.length)],
              [ctx.s('pages'), String(srcDoc.numPages)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
