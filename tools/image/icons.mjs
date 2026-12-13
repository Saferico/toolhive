/* tools/image/icons.mjs — favicon set, including a real .ico container. */
import { imageTool, F, fitCanvas, makeCanvas } from './lib.mjs';

const SIZES = [16, 32, 48, 64, 128, 180, 192, 512];

/** Build a PNG-compressed ICO file from PNG buffers (16, 32, 48 px). */
function ico(pngs) {
  const header = new Uint8Array(6 + 16 * pngs.length);
  const view = new DataView(header.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, pngs.length, true);
  let offset = header.length;
  pngs.forEach((p, i) => {
    const base = 6 + i * 16;
    header[base] = p.size >= 256 ? 0 : p.size;
    header[base + 1] = p.size >= 256 ? 0 : p.size;
    header[base + 2] = 0;
    header[base + 3] = 0;
    view.setUint16(base + 4, 1, true);
    view.setUint16(base + 6, 32, true);
    view.setUint32(base + 8, p.bytes.length, true);
    view.setUint32(base + 12, offset, true);
    offset += p.bytes.length;
  });
  const total = new Uint8Array(offset);
  total.set(header, 0);
  let at = header.length;
  for (const p of pngs) { total.set(p.bytes, at); at += p.bytes.length; }
  return total;
}

export const tools = {
  'favicon-generator': imageTool({
    strings: { ...S_TITLE(), drop: F('Choose an image', 'اختر صورة'), dropHint: F('Square images work best · 512 px or larger', 'الصور المربعة أفضل · 512 بكسل أو أكثر'), noFile: F('Choose an image first', 'اختر صورة أولاً'), run: F('Build the icon set', 'إنشاء مجموعة الأيقونات'), bg: F('Background (for transparency)', 'الخلفية (للشفافية)'), radius: F('Corner rounding (%)', 'تدوير الزوايا (%)'), done: F('{n} files, {size}', '{n} ملفاً، {size}'), zip: F('Download the set (.zip)', 'تنزيل المجموعة (.zip)') },
    options: [
      { name: 'bg', type: 'color', value: '#0f766e', label: F('Background (for transparency)', 'الخلفية (للشفافية)') },
      { name: 'radius', type: 'number', value: 18, min: 0, max: 50, label: F('Corner rounding (%)', 'تدوير الزوايا (%)') },
    ],
    async run(imgs, o, env, ctx) {
      const { img } = imgs[0];
      const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
      const entries = {};
      const pngs = [];
      const square = fitCanvas(img, Math.max(img.naturalWidth, img.naturalHeight), Math.max(img.naturalWidth, img.naturalHeight), o.bg);
      for (const size of SIZES) {
        const canvas = makeCanvas(size, size);
        const g = canvas.getContext('2d');
        g.fillStyle = o.bg;
        const r = (size * (Number(o.radius) || 0)) / 100;
        g.beginPath();
        if (g.roundRect) g.roundRect(0, 0, size, size, r); else g.rect(0, 0, size, size);
        g.clip();
        g.drawImage(square, 0, 0, size, size);
        const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
        const bytes = new Uint8Array(await blob.arrayBuffer());
        entries[`favicon-${size}x${size}.png`] = bytes;
        if ([16, 32, 48].includes(size)) pngs.push({ size, bytes });
      }
      entries['favicon.ico'] = ico(pngs);
      entries['site.webmanifest'] = new TextEncoder().encode(JSON.stringify({
        icons: [
          { src: 'favicon-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'favicon-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      }, null, 2));
      entries['README.txt'] = new TextEncoder().encode(
        'Paste these tags in your <head>:\n\n' +
        '<link rel="icon" href="/favicon.ico" sizes="any">\n' +
        '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n' +
        '<link rel="apple-touch-icon" sizes="180x180" href="/favicon-180x180.png">\n' +
        '<link rel="manifest" href="/site.webmanifest">\n');
      const zip = zipSync(entries, { level: 0 });
      const preview = makeCanvas(64, 64);
      preview.getContext('2d').drawImage(square, 0, 0, 64, 64);
      return {
        canvas: preview, type: 'image/png', name: 'favicon-set.zip',
        blob: new Blob([zip], { type: 'application/zip' }),
        note: ctx.s('done', { n: Object.keys(entries).length, size: `${Math.round(zip.length / 1024)} KB` }),
      };
    },
  }),
};

function S_TITLE() { return {}; }
