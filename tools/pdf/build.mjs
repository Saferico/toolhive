/* tools/pdf/build.mjs — images to PDF (pdf-lib, on device). */
import { PDFDocument } from '../../assets/vendor/pdf-lib.esm.js';
import { mountFileTool, makeCanvas, fileToImage, base64ToBytes } from '../../assets/js/kit.js';
import { PAGE_SIZES, baseName } from './util.mjs';

const F = (en, ar) => ({ en, ar });
const L = (o, k) => { const v = o[k]; return v && typeof v === 'object' ? v[langOf(o)] : v; };
const langOf = () => (typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'ar' : 'en');

async function toJpegBytes(file) {
  const type = (file.type || '').toLowerCase();
  if (type === 'image/jpeg') return { bytes: new Uint8Array(await file.arrayBuffer()), kind: 'jpg' };
  if (type === 'image/png') return { bytes: new Uint8Array(await file.arrayBuffer()), kind: 'png' };
  const img = await fileToImage(file);
  const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
  const c = canvas.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.drawImage(img, 0, 0);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: 'jpg', w: canvas.width, h: canvas.height };
}

export const tools = {
  'images-to-pdf': {
    strings: {
      en: { drop: 'Choose images', dropHint: 'JPG, PNG, WebP, GIF, BMP · one page each', run: 'Build PDF', noFile: 'Choose at least one image', size: 'Page size', margin: 'Margin (pt)', done: 'Built {n} pages' },
      ar: { drop: 'اختر الصور', dropHint: 'JPG وPNG وWebP وGIF وBMP · صفحة لكل صورة', run: 'إنشاء PDF', noFile: 'اختر صورة واحدة على الأقل', size: 'مقاس الصفحة', margin: 'الهامش (نقطة)', done: 'تم بناء {n} صفحة' },
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'image/*', multiple: true, dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: [
          { name: 'size', type: 'select', value: 'fit', label: ctx.s('size'), options: [
            { value: 'fit', label: F('Same as image', 'بحسب الصورة') }, { value: 'a4', label: 'A4' }, { value: 'letter', label: 'Letter' }] },
          { name: 'margin', type: 'number', value: 0, min: 0, max: 100, label: ctx.s('margin') },
        ].map((o) => ({ ...o, label: L(o, 'label'), options: o.options ? o.options.map((x) => ({ value: x.value, label: L(x, 'label') })) : undefined })),
        async run(files, o) {
          const doc = await PDFDocument.create();
          for (const f of files) {
            const { bytes, kind, w, h } = await toJpegBytes(f);
            const img = kind === 'jpg' ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
            const iw = img.width, ih = img.height;
            const m = Number(o.margin) || 0;
            if (o.size === 'fit') {
              const page = doc.addPage([iw + m * 2, ih + m * 2]);
              page.drawImage(img, { x: m, y: m, width: iw, height: ih });
            } else {
              const [pw, ph] = PAGE_SIZES[o.size] || PAGE_SIZES.a4;
              const landscape = iw > ih;
              const [W, H] = landscape ? [ph, pw] : [pw, ph];
              const page = doc.addPage([W, H]);
              const scale = Math.min((W - m * 2) / iw, (H - m * 2) / ih);
              const dw = iw * scale, dh = ih * scale;
              page.drawImage(img, { x: (W - dw) / 2, y: (H - dh) / 2, width: dw, height: dh });
            }
          }
          const bytes = await doc.save();
          return {
            downloads: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-images.pdf` }],
            note: ctx.s('done', { n: doc.getPageCount() }),
            kv: [[ctx.s('pages'), String(doc.getPageCount())]],
          };
        },
      });
    },
  },
};
