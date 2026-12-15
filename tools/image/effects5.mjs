/* tools/image/effects5.mjs — pencil, cartoon, zoom blur, outline, pixel art, scan, spotlight, hatching. */
import { makeCanvas } from '../../assets/js/kit.js';
import { imageTool, F, outName } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Processed in the page, never uploaded', 'تُعالج داخل الصفحة ولا تُرفع أبداً'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Apply', 'تطبيق'),
};

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const hex = (v, fallback) => (/^#?[0-9a-f]{6}$/i.test(String(v)) ? `#${String(v).replace('#', '')}` : fallback);

const dataOf = (img) => {
  const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
  const g = canvas.getContext('2d');
  g.drawImage(img, 0, 0);
  return { canvas, g, data: g.getImageData(0, 0, canvas.width, canvas.height) };
};

export const tools = {
  'image-pencil': imageTool({
    strings: { ...S, strength: F('Pencil strength', 'قوة القلم'), done: F('Pencil sketch', 'رسم بالقلم') },
    options: [{ name: 'strength', type: 'number', value: 6, min: 1, max: 30, label: F('Pencil strength', 'قوة القلم') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const { canvas, g, data } = dataOf(img);
      const px = data.data;
      const w = canvas.width, h = canvas.height;
      const gray = new Float32Array(w * h);
      for (let i = 0, p = 0; i < px.length; i += 4, p++) gray[p] = lum(px[i], px[i + 1], px[i + 2]);
      const blur = makeCanvas(w, h);
      const bg = blur.getContext('2d');
      bg.putImageData(data, 0, 0);
      const smoothed = makeCanvas(w, h);
      const sg = smoothed.getContext('2d');
      sg.filter = `blur(${Math.max(1, Number(o.strength) || 6)}px)`;
      sg.drawImage(blur, 0, 0);
      const sdata = sg.getImageData(0, 0, w, h).data;
      for (let i = 0, p = 0; i < px.length; i += 4, p++) {
        const base = gray[p];
        const inv = 255 - lum(sdata[i], sdata[i + 1], sdata[i + 2]);
        const v = Math.min(255, Math.max(0, (base * 255) / Math.max(1, 255 - inv)));
        px[i] = v; px[i + 1] = v; px[i + 2] = v;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-pencil', 'png'), note: ctx.s('done') };
    },
  }),

  'image-cartoon': imageTool({
    strings: { ...S, levels: F('Colour levels', 'مستويات الألوان'), done: F('Cartoon look', 'مظهر كرتوني') },
    options: [{ name: 'levels', type: 'number', value: 6, min: 2, max: 16, label: F('Colour levels', 'مستويات الألوان') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const { canvas, g, data } = dataOf(img);
      const px = data.data;
      const levels = Math.max(2, Number(o.levels) || 6);
      const step = 255 / (levels - 1);
      for (let i = 0; i < px.length; i += 4) {
        for (let k = 0; k < 3; k++) px[i + k] = Math.round(px[i + k] / step) * step;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-cartoon', 'png'), note: ctx.s('done') };
    },
  }),

  'image-zoom-blur': imageTool({
    strings: { ...S, amount: F('Zoom amount', 'مقدار التقريب'), steps: F('Steps', 'الخطوات'), done: F('Zoom blur applied', 'طُبّق التمويه الشعاعي') },
    options: [
      { name: 'amount', type: 'number', value: 12, min: 1, max: 60, label: F('Zoom amount', 'مقدار التقريب') },
      { name: 'steps', type: 'number', value: 8, min: 2, max: 20, label: F('Steps', 'الخطوات') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      const steps = Math.max(2, Number(o.steps) || 8);
      const amount = (Math.max(1, Number(o.amount) || 12) / 100) + 1;
      g.globalAlpha = 1 / steps;
      for (let s = 0; s < steps; s++) {
        const scale = 1 + ((amount - 1) * s) / (steps - 1);
        const dw = w * scale, dh = h * scale;
        g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      }
      g.globalAlpha = 1;
      return { canvas, name: outName(file, '-zoomblur', 'png'), note: ctx.s('done') };
    },
  }),

  'image-outline': imageTool({
    strings: { ...S, strength: F('Line strength', 'قوة الخط'), done: F('Outline drawn', 'رُسم الحد') },
    options: [{ name: 'strength', type: 'number', value: 60, min: 5, max: 255, label: F('Line strength', 'قوة الخط') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const { canvas, g, data } = dataOf(img);
      const px = data.data;
      const w = canvas.width, h = canvas.height;
      const gray = new Float32Array(w * h);
      for (let i = 0, p = 0; i < px.length; i += 4, p++) gray[p] = lum(px[i], px[i + 1], px[i + 2]);
      const cut = Math.max(5, Number(o.strength) || 60);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x;
          const right = x + 1 < w ? gray[p + 1] : gray[p];
          const down = y + 1 < h ? gray[p + w] : gray[p];
          const edge = Math.abs(gray[p] - right) + Math.abs(gray[p] - down);
          const v = edge > cut ? 0 : 255;
          const i = p * 4;
          px[i] = v; px[i + 1] = v; px[i + 2] = v; px[i + 3] = 255;
        }
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-outline', 'png'), note: ctx.s('done') };
    },
  }),

  'image-pixel-art': imageTool({
    strings: { ...S, blocks: F('Blocks across', 'المربعات عرضاً'), done: F('Pixel art made', 'صُنع فن البكسل') },
    options: [{ name: 'blocks', type: 'number', value: 64, min: 8, max: 256, label: F('Blocks across', 'المربعات عرضاً') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const across = Math.max(8, Number(o.blocks) || 64);
      const smallW = across;
      const smallH = Math.max(1, Math.round((h / w) * across));
      const small = makeCanvas(smallW, smallH);
      const sg = small.getContext('2d');
      sg.imageSmoothingEnabled = true;
      sg.drawImage(img, 0, 0, smallW, smallH);
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(small, 0, 0, smallW, smallH, 0, 0, w, h);
      return { canvas, name: outName(file, '-pixelart', 'png'), note: ctx.s('done') };
    },
  }),

  'image-document-scan': imageTool({
    strings: { ...S, contrast: F('Contrast boost', 'زيادة التباين'), done: F('Scan look applied', 'مظهر المسح') },
    options: [{ name: 'contrast', type: 'number', value: 35, min: 0, max: 100, label: F('Contrast boost', 'زيادة التباين') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const { canvas, g, data } = dataOf(img);
      const px = data.data;
      const boost = 1 + (Number(o.contrast) || 0) / 50;
      for (let i = 0; i < px.length; i += 4) {
        const v = lum(px[i], px[i + 1], px[i + 2]);
        const stretched = Math.min(255, Math.max(0, (v - 128) * boost + 128));
        const white = Math.min(255, stretched * 1.08);
        px[i] = white; px[i + 1] = white; px[i + 2] = white;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-scan', 'png'), note: ctx.s('done') };
    },
  }),

  'image-spotlight': imageTool({
    strings: { ...S, radius: F('Light radius (%)', 'نصف قطر الضوء (%)'), strength: F('Darkness (%)', 'العتامة (%)'), done: F('Spotlight added', 'أُضيف الضوء') },
    options: [
      { name: 'radius', type: 'number', value: 45, min: 5, max: 95, label: F('Light radius (%)', 'نصف قطر الضوء (%)') },
      { name: 'strength', type: 'number', value: 75, min: 0, max: 100, label: F('Darkness (%)', 'العتامة (%)') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const r = (Math.max(5, Math.min(95, Number(o.radius) || 45)) / 100) * (Math.max(w, h) / 1.4);
      const grad = g.createRadialGradient(w / 2, h / 2, r * 0.2, w / 2, h / 2, r);
      const dark = Math.min(1, Math.max(0, (Number(o.strength) || 0) / 100));
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${dark})`);
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      return { canvas, name: outName(file, '-spotlight', 'png'), note: ctx.s('done') };
    },
  }),

  'image-crosshatch': imageTool({
    strings: { ...S, gap: F('Line gap (px)', 'المسافة بين الخطوط (بكسل)'), done: F('Hatching added', 'أُضيف التظليل') },
    options: [{ name: 'gap', type: 'number', value: 6, min: 2, max: 30, label: F('Line gap (px)', 'المسافة بين الخطوط (بكسل)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const { canvas, g, data } = dataOf(img);
      const px = data.data;
      const gap = Math.max(2, Number(o.gap) || 6);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const dark = 1 - lum(px[i], px[i + 1], px[i + 2]) / 255;
          const hatchA = (x + y) % gap === 0 ? 1 : 0;
          const hatchB = (x - y + w) % gap === 0 ? 1 : 0;
          const lines = dark > 0.66 ? 1 : dark > 0.33 ? Math.max(hatchA, hatchB) : hatchA;
          const v = lines ? Math.round(255 * (1 - dark) * 0.75) : 255;
          px[i] = v; px[i + 1] = v; px[i + 2] = v; px[i + 3] = 255;
        }
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-crosshatch', 'png'), note: ctx.s('done') };
    },
  }),

  'image-noise-tint': imageTool({
    strings: { ...S, colour: F('Noise colour', 'لون التشويش'), amount: F('Amount', 'المقدار'), done: F('Tinted noise added', 'أُضيف التشويش الملوّن') },
    options: [
      { name: 'colour', type: 'color', value: '#7c3aed', label: F('Noise colour', 'لون التشويش') },
      { name: 'amount', type: 'number', value: 40, min: 1, max: 100, label: F('Amount', 'المقدار') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const { canvas, g, data } = dataOf(img);
      const px = data.data;
      const c = hex(o.colour, '#7c3aed').slice(1);
      const tr = parseInt(c.slice(0, 2), 16), tg = parseInt(c.slice(2, 4), 16), tb = parseInt(c.slice(4, 6), 16);
      const amount = Math.max(1, Number(o.amount) || 40) / 100;
      for (let i = 0; i < px.length; i += 4) {
        const n = Math.random() * amount;
        px[i] += (tr - px[i]) * n;
        px[i + 1] += (tg - px[i + 1]) * n;
        px[i + 2] += (tb - px[i + 2]) * n;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-noisetint', 'png'), note: ctx.s('done') };
    },
  }),

  'image-mirror-tile': imageTool({
    strings: { ...S, done: F('Tiled four ways', 'رُصّعت أربع مرات') },
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      const halfW = Math.floor(w / 2), halfH = Math.floor(h / 2);
      g.drawImage(img, 0, 0, halfW, halfH, 0, 0, halfW, halfH);
      g.save();
      g.translate(w, 0);
      g.scale(-1, 1);
      g.drawImage(img, 0, 0, halfW, halfH, 0, 0, halfW, halfH);
      g.restore();
      g.save();
      g.translate(0, h);
      g.scale(1, -1);
      g.drawImage(canvas, 0, 0, w, halfH, 0, 0, w, halfH);
      g.restore();
      return { canvas, name: outName(file, '-mirrortile', 'png'), note: ctx.s('done') };
    },
  }),
};
