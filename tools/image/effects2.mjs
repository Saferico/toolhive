/* tools/image/effects2.mjs — duotone, vignette, posterise and auto contrast. */
import { makeCanvas } from '../../assets/js/kit.js';
import { imageTool, F, outName } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Processed in the page, never uploaded', 'تُعالج داخل الصفحة ولا تُرفع أبداً'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Apply', 'تطبيق'),
};

const hexRgb = (hex) => {
  const m = String(hex).match(/^#?([0-9a-f]{6})$/i);
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const tools = {
  'image-duotone': imageTool({
    strings: { ...S, dark: F('Dark colour', 'اللون الغامق'), light: F('Light colour', 'اللون الفاتح'), done: F('Duotone applied', 'طُبّق اللونان') },
    options: [
      { name: 'dark', type: 'color', value: '#1b2a4a', label: F('Dark colour', 'اللون الغامق') },
      { name: 'light', type: 'color', value: '#f2c14e', label: F('Light colour', 'اللون الفاتح') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const d = hexRgb(o.dark || '#1b2a4a');
      const l = hexRgb(o.light || '#f2c14e');
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        const lum = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) / 255;
        px[i] = d[0] + (l[0] - d[0]) * lum;
        px[i + 1] = d[1] + (l[1] - d[1]) * lum;
        px[i + 2] = d[2] + (l[2] - d[2]) * lum;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-duotone', 'png'), note: ctx.s('done') };
    },
  }),
  'image-vignette': imageTool({
    strings: { ...S, amount: F('Strength (%)', 'القوة (%)'), done: F('Vignette applied', 'طُبّق التظليل') },
    options: [{ name: 'amount', type: 'number', value: 60, min: 0, max: 100, label: F('Strength (%)', 'القوة (%)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const amount = Math.max(0, Math.min(100, Number(o.amount) || 60)) / 100;
      const grad = g.createRadialGradient(
        canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.25,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.72,
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${amount})`);
      g.fillStyle = grad;
      g.fillRect(0, 0, canvas.width, canvas.height);
      return { canvas, name: outName(file, '-vignette', 'png'), note: ctx.s('done') };
    },
  }),
  'image-posterize': imageTool({
    strings: { ...S, levels: F('Levels per channel', 'المستويات لكل قناة'), done: F('Posterised to {n} levels', 'قُسّم إلى {n} مستوى') },
    options: [{ name: 'levels', type: 'number', value: 4, min: 2, max: 16, label: F('Levels per channel', 'المستويات لكل قناة') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const levels = Math.max(2, Math.min(16, Number(o.levels) || 4));
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const step = 255 / (levels - 1);
      for (let i = 0; i < px.length; i += 4) {
        px[i] = Math.round(px[i] / step) * step;
        px[i + 1] = Math.round(px[i + 1] / step) * step;
        px[i + 2] = Math.round(px[i + 2] / step) * step;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-poster', 'png'), note: ctx.s('done', { n: levels }) };
    },
  }),
  'image-auto-contrast': imageTool({
    strings: { ...S, done: F('Contrast stretched', 'مُدّ التباين'), low: F('Dark point', 'أغمق نقطة'), high: F('Light point', 'أفتح نقطة') },
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const hist = new Array(256).fill(0);
      for (let i = 0; i < px.length; i += 4) hist[Math.round(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114)] += 1;
      const total = px.length / 4;
      let acc = 0, low = 0, high = 255;
      for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > total * 0.005) { low = v; break; } }
      acc = 0;
      for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > total * 0.005) { high = v; break; } }
      const span = Math.max(1, high - low);
      for (let i = 0; i < px.length; i += 4) {
        px[i] = Math.max(0, Math.min(255, ((px[i] - low) / span) * 255));
        px[i + 1] = Math.max(0, Math.min(255, ((px[i + 1] - low) / span) * 255));
        px[i + 2] = Math.max(0, Math.min(255, ((px[i + 2] - low) / span) * 255));
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-contrast', 'png'), note: ctx.s('done'), kv: [[ctx.s('low'), String(low)], [ctx.s('high'), String(high)]] };
    },
  }),
};

export default tools;
