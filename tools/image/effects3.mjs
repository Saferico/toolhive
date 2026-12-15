/* tools/image/effects3.mjs — checkerboard backing, one-bit dither, drop shadow. */
import { makeCanvas } from '../../assets/js/kit.js';
import { imageTool, F, outName } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Processed in the page, never uploaded', 'تُعالج داخل الصفحة ولا تُرفع أبداً'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Apply', 'تطبيق'),
};

const hex = (v, fallback) => (/^#?[0-9a-f]{6}$/i.test(String(v)) ? `#${String(v).replace('#', '')}` : fallback);

export const tools = {
  'image-checkerboard': imageTool({
    strings: { ...S, size: F('Square size (px)', 'حجم المربع (بكسل)'), a: F('Colour A', 'اللون أ'), b: F('Colour B', 'اللون ب'), done: F('Backing added', 'أُضيف الخلفية') },
    options: [
      { name: 'size', type: 'number', value: 16, min: 4, max: 128, label: F('Square size (px)', 'حجم المربع (بكسل)') },
      { name: 'a', type: 'color', value: '#ffffff', label: F('Colour A', 'اللون أ') },
      { name: 'b', type: 'color', value: '#d4d4d8', label: F('Colour B', 'اللون ب') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      const size = Math.max(4, Number(o.size) || 16);
      const a = hex(o.a, '#ffffff'), b = hex(o.b, '#d4d4d8');
      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          g.fillStyle = ((x / size) + (y / size)) % 2 === 0 ? a : b;
          g.fillRect(x, y, size, size);
        }
      }
      g.drawImage(img, 0, 0);
      return { canvas, name: outName(file, '-checker', 'png'), note: ctx.s('done') };
    },
  }),

  'image-dither': imageTool({
    strings: { ...S, level: F('Threshold (0-255)', 'العتبة (0-255)'), done: F('Dithered to one bit', 'تحولت إلى لونين') },
    options: [{ name: 'level', type: 'number', value: 128, min: 0, max: 255, label: F('Threshold (0-255)', 'العتبة (0-255)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const w = canvas.width, h = canvas.height;
      const level = Number(o.level) || 128;
      const lum = new Float32Array(w * h);
      for (let i = 0, p = 0; i < px.length; i += 4, p++) lum[p] = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x;
          const old = lum[p];
          const next = old < level ? 0 : 255;
          const err = old - next;
          lum[p] = next;
          if (x + 1 < w) lum[p + 1] += (err * 7) / 16;
          if (y + 1 < h) {
            if (x > 0) lum[p + w - 1] += (err * 3) / 16;
            lum[p + w] += (err * 5) / 16;
            if (x + 1 < w) lum[p + w + 1] += (err * 1) / 16;
          }
        }
      }
      for (let p = 0, i = 0; p < lum.length; p++, i += 4) {
        const v = lum[p] >= level ? 255 : 0;
        px[i] = v; px[i + 1] = v; px[i + 2] = v; px[i + 3] = 255;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-dither', 'png'), note: ctx.s('done') };
    },
  }),

  'image-shadow': imageTool({
    strings: { ...S, x: F('Offset X', 'الإزاحة أفقياً'), y: F('Offset Y', 'الإزاحة رأسياً'), blur: F('Blur (px)', 'التمويه (بكسل)'), colour: F('Shadow colour', 'لون الظل'), done: F('Shadow added', 'أُضيف الظل') },
    options: [
      { name: 'x', type: 'number', value: 8, min: -200, max: 200, label: F('Offset X', 'الإزاحة أفقياً') },
      { name: 'y', type: 'number', value: 8, min: -200, max: 200, label: F('Offset Y', 'الإزاحة رأسياً') },
      { name: 'blur', type: 'number', value: 12, min: 0, max: 100, label: F('Blur (px)', 'التمويه (بكسل)') },
      { name: 'colour', type: 'color', value: '#000000', label: F('Shadow colour', 'لون الظل') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const ox = Number(o.x) || 0, oy = Number(o.y) || 0, blur = Math.max(0, Number(o.blur) || 0);
      const pad = Math.ceil(blur * 2 + Math.max(Math.abs(ox), Math.abs(oy)) + 2);
      const canvas = makeCanvas(w + pad * 2, h + pad * 2);
      const g = canvas.getContext('2d');
      const sil = makeCanvas(w, h);
      const sg = sil.getContext('2d');
      sg.drawImage(img, 0, 0);
      sg.globalCompositeOperation = 'source-in';
      sg.fillStyle = hex(o.colour, '#000000');
      sg.fillRect(0, 0, w, h);
      g.save();
      if (blur) g.filter = `blur(${blur}px)`;
      g.drawImage(sil, pad + ox, pad + oy);
      g.restore();
      g.drawImage(img, pad, pad);
      return { canvas, name: outName(file, '-shadow', 'png'), note: ctx.s('done') };
    },
  }),
};
