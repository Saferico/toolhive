/* tools/image/effects4.mjs — tilt, scanlines, halftone, bloom, levels, grain and glitches. */
import { makeCanvas } from '../../assets/js/kit.js';
import { imageTool, F, outName } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Processed in the page, never uploaded', 'تُعالج داخل الصفحة ولا تُرفع أبداً'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Apply', 'تطبيق'),
};

const hex = (v, fallback) => (/^#?[0-9a-f]{6}$/i.test(String(v)) ? `#${String(v).replace('#', '')}` : fallback);
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export const tools = {
  'image-tilt': imageTool({
    strings: { ...S, degrees: F('Angle (degrees)', 'الزاوية (درجة)'), done: F('Tilted', 'مائل') },
    options: [{ name: 'degrees', type: 'number', value: -5, min: -45, max: 45, label: F('Angle (degrees)', 'الزاوية (درجة)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const deg = Number(o.degrees) || 0;
      const rad = (deg * Math.PI) / 180;
      const w = img.naturalWidth, h = img.naturalHeight;
      const cw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
      const ch = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
      const canvas = makeCanvas(cw, ch);
      const g = canvas.getContext('2d');
      g.translate(canvas.width / 2, canvas.height / 2);
      g.rotate(rad);
      g.drawImage(img, -w / 2, -h / 2);
      return { canvas, name: outName(file, '-tilt', 'png'), note: ctx.s('done') };
    },
  }),

  'image-scanlines': imageTool({
    strings: { ...S, gap: F('Line every (px)', 'خط كل (بكسل)'), opacity: F('Strength (%)', 'القوة (%)'), done: F('Scanlines added', 'أُضيفت الخطوط') },
    options: [
      { name: 'gap', type: 'number', value: 4, min: 2, max: 40, label: F('Line every (px)', 'خط كل (بكسل)') },
      { name: 'opacity', type: 'number', value: 35, min: 1, max: 100, label: F('Strength (%)', 'القوة (%)') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      g.fillStyle = `rgba(0,0,0,${Math.min(100, Math.max(1, Number(o.opacity) || 35)) / 100})`;
      const gap = Math.max(2, Number(o.gap) || 4);
      for (let y = 0; y < canvas.height; y += gap) g.fillRect(0, y, canvas.width, 1);
      return { canvas, name: outName(file, '-scanlines', 'png'), note: ctx.s('done') };
    },
  }),

  'image-halftone': imageTool({
    strings: { ...S, cell: F('Dot cell (px)', 'خلية النقطة (بكسل)'), done: F('Halftone applied', 'طُبّق التنقيط') },
    options: [{ name: 'cell', type: 'number', value: 6, min: 3, max: 30, label: F('Dot cell (px)', 'خلية النقطة (بكسل)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const src = makeCanvas(w, h);
      const sg = src.getContext('2d');
      sg.drawImage(img, 0, 0);
      const px = sg.getImageData(0, 0, w, h).data;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#000000';
      const cell = Math.max(3, Number(o.cell) || 6);
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          let sum = 0, n = 0;
          for (let dy = 0; dy < cell && y + dy < h; dy++) {
            for (let dx = 0; dx < cell && x + dx < w; dx++) {
              const i = ((y + dy) * w + (x + dx)) * 4;
              sum += lum(px[i], px[i + 1], px[i + 2]);
              n++;
            }
          }
          const dark = 1 - sum / n / 255;
          const r = (cell / 2) * Math.sqrt(dark);
          if (r > 0.3) {
            g.beginPath();
            g.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      return { canvas, name: outName(file, '-halftone', 'png'), note: ctx.s('done') };
    },
  }),

  'image-bloom': imageTool({
    strings: { ...S, threshold: F('Brightness cut-off', 'حد السطوع'), blur: F('Glow size (px)', 'حجم التوهج (بكسل)'), done: F('Bloom added', 'أُضيف التوهج') },
    options: [
      { name: 'threshold', type: 'number', value: 190, min: 0, max: 255, label: F('Brightness cut-off', 'حد السطوع') },
      { name: 'blur', type: 'number', value: 12, min: 1, max: 60, label: F('Glow size (px)', 'حجم التوهج (بكسل)') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const bright = makeCanvas(w, h);
      const bg = bright.getContext('2d');
      bg.drawImage(img, 0, 0);
      const data = bg.getImageData(0, 0, w, h);
      const px = data.data;
      const cut = Number(o.threshold) || 190;
      for (let i = 0; i < px.length; i += 4) {
        const l = lum(px[i], px[i + 1], px[i + 2]);
        const keep = l >= cut ? 1 : 0;
        px[i] *= keep; px[i + 1] *= keep; px[i + 2] *= keep;
      }
      bg.putImageData(data, 0, 0);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.filter = `blur(${Math.max(1, Number(o.blur) || 12)}px)`;
      g.drawImage(bright, 0, 0);
      g.restore();
      return { canvas, name: outName(file, '-bloom', 'png'), note: ctx.s('done') };
    },
  }),

  'image-levels': imageTool({
    strings: { ...S, black: F('Black point', 'النقطة السوداء'), white: F('White point', 'النقطة البيضاء'), gamma: F('Gamma', 'جاما'), done: F('Levels applied', 'طُبّقت المستويات') },
    options: [
      { name: 'black', type: 'number', value: 0, min: 0, max: 254, label: F('Black point', 'النقطة السوداء') },
      { name: 'white', type: 'number', value: 255, min: 1, max: 255, label: F('White point', 'النقطة البيضاء') },
      { name: 'gamma', type: 'number', value: 1, min: 0.1, max: 4, label: F('Gamma', 'جاما') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const black = Number(o.black) || 0;
      const white = Math.max(black + 1, Number(o.white) || 255);
      const gamma = Number(o.gamma) || 1;
      const lut = new Uint8ClampedArray(256);
      for (let v = 0; v < 256; v++) {
        const t = Math.min(1, Math.max(0, (v - black) / (white - black)));
        lut[v] = Math.round(Math.pow(t, 1 / gamma) * 255);
      }
      for (let i = 0; i < px.length; i += 4) {
        px[i] = lut[px[i]]; px[i + 1] = lut[px[i + 1]]; px[i + 2] = lut[px[i + 2]];
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-levels', 'png'), note: ctx.s('done') };
    },
  }),

  'image-equalize': imageTool({
    strings: { ...S, done: F('Contrast equalised', 'وُزّع التباين') },
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const hist = new Uint32Array(256);
      for (let i = 0; i < px.length; i += 4) hist[Math.round(lum(px[i], px[i + 1], px[i + 2]))]++;
      const total = canvas.width * canvas.height;
      const lut = new Uint8ClampedArray(256);
      let acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        lut[v] = Math.round((acc / total) * 255);
      }
      for (let i = 0; i < px.length; i += 4) {
        const l = Math.round(lum(px[i], px[i + 1], px[i + 2]));
        const target = lut[l];
        const shift = target - l;
        px[i] += shift; px[i + 1] += shift; px[i + 2] += shift;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-equalised', 'png'), note: ctx.s('done') };
    },
  }),

  'image-rgb-split': imageTool({
    strings: { ...S, offset: F('Channel shift (px)', 'إزاحة القنوات (بكسل)'), done: F('Channels split', 'انفصلت القنوات') },
    options: [{ name: 'offset', type: 'number', value: 8, min: 1, max: 60, label: F('Channel shift (px)', 'إزاحة القنوات (بكسل)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, w, h);
      const px = data.data;
      const src = new Uint8ClampedArray(px);
      const off = Math.max(1, Number(o.offset) || 8);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = (y * w + Math.min(w - 1, x + off)) * 4;
          const b = (y * w + Math.max(0, x - off)) * 4;
          px[i] = src[r];
          px[i + 1] = src[i + 1];
          px[i + 2] = src[b + 2];
        }
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-rgbsplit', 'png'), note: ctx.s('done') };
    },
  }),

  'image-mirror': imageTool({
    strings: { ...S, side: F('Copy this half onto the other', 'انسخ هذا النصف على الآخر'), left: F('Left half', 'النصف الأيسر'), right: F('Right half', 'النصف الأيمن'), done: F('Mirrored', 'انعكست الصورة') },
    options: [{ name: 'side', type: 'select', value: 'left', label: F('Copy this half', 'انسخ هذا النصف'), options: [{ value: 'left', label: F('Left half', 'النصف الأيسر') }, { value: 'right', label: F('Right half', 'النصف الأيمن') }] }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const half = Math.floor(w / 2);
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      if (o.side === 'right') {
        g.drawImage(img, half, 0, w - half, h, half, 0, w - half, h);
        g.save();
        g.translate(w, 0);
        g.scale(-1, 1);
        g.drawImage(img, half, 0, w - half, h, 0, 0, w - half, h);
        g.restore();
      } else {
        g.drawImage(img, 0, 0, half, h, 0, 0, half, h);
        g.save();
        g.translate(w, 0);
        g.scale(-1, 1);
        g.drawImage(img, 0, 0, half, h, 0, 0, half, h);
        g.restore();
      }
      return { canvas, name: outName(file, '-mirror', 'png'), note: ctx.s('done') };
    },
  }),

  'image-kaleidoscope': imageTool({
    strings: { ...S, done: F('Kaleidoscope built', 'بُني المشكال') },
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const halfW = Math.ceil(w / 2), halfH = Math.ceil(h / 2);
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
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
      return { canvas, name: outName(file, '-kaleidoscope', 'png'), note: ctx.s('done') };
    },
  }),

  'image-film-grain': imageTool({
    strings: { ...S, amount: F('Grain strength', 'قوة الحبيبات'), done: F('Grain added', 'أُضيفت الحبيبات') },
    options: [{ name: 'amount', type: 'number', value: 18, min: 1, max: 80, label: F('Grain strength', 'قوة الحبيبات') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const amount = Math.max(1, Number(o.amount) || 18);
      for (let i = 0; i < px.length; i += 4) {
        const n = (Math.random() * 2 - 1) * amount;
        px[i] += n; px[i + 1] += n; px[i + 2] += n;
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-grain', 'png'), note: ctx.s('done') };
    },
  }),

  'image-chroma-key': imageTool({
    strings: { ...S, colour: F('Colour to remove', 'اللون المطلوب حذفه'), tolerance: F('Tolerance', 'السماحية'), done: F('Background removed', 'أُزيلت الخلفية'), none: F('Nothing was close enough to that colour', 'لا شيء قريب من هذا اللون') },
    options: [
      { name: 'colour', type: 'color', value: '#00b140', label: F('Colour to remove', 'اللون المطلوب حذفه') },
      { name: 'tolerance', type: 'number', value: 60, min: 1, max: 255, label: F('Tolerance', 'السماحية') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const data = g.getImageData(0, 0, canvas.width, canvas.height);
      const px = data.data;
      const c = hex(o.colour, '#00b140').slice(1);
      const tr = parseInt(c.slice(0, 2), 16), tg = parseInt(c.slice(2, 4), 16), tb = parseInt(c.slice(4, 6), 16);
      const tol = Math.max(1, Number(o.tolerance) || 60);
      let cleared = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (Math.abs(px[i] - tr) <= tol && Math.abs(px[i + 1] - tg) <= tol && Math.abs(px[i + 2] - tb) <= tol) {
          px[i + 3] = 0;
          cleared++;
        }
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-keyed', 'png'), note: cleared ? ctx.s('done') : ctx.s('none'), kv: [[ctx.s('tolerance'), String(cleared)]] };
    },
  }),

  'image-stripes': imageTool({
    strings: { ...S, width: F('Stripe width (px)', 'عرض الشريط (بكسل)'), gap: F('Gap (px)', 'الفاصل (بكسل)'), angle: F('Angle (degrees)', 'الزاوية (درجة)'), opacity: F('Strength (%)', 'القوة (%)'), colour: F('Stripe colour', 'لون الشريط'), done: F('Stripes added', 'أُضيفت الأشرطة') },
    options: [
      { name: 'width', type: 'number', value: 12, min: 1, max: 100, label: F('Stripe width (px)', 'عرض الشريط (بكسل)') },
      { name: 'gap', type: 'number', value: 12, min: 1, max: 100, label: F('Gap (px)', 'الفاصل (بكسل)') },
      { name: 'angle', type: 'number', value: 45, min: -90, max: 90, label: F('Angle (degrees)', 'الزاوية (درجة)') },
      { name: 'opacity', type: 'number', value: 25, min: 1, max: 100, label: F('Strength (%)', 'القوة (%)') },
      { name: 'colour', type: 'color', value: '#000000', label: F('Stripe colour', 'لون الشريط') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const width = Math.max(1, Number(o.width) || 12);
      const gap = Math.max(1, Number(o.gap) || 12);
      const step = width + gap;
      g.save();
      g.globalAlpha = Math.min(100, Math.max(1, Number(o.opacity) || 25)) / 100;
      g.fillStyle = hex(o.colour, '#000000');
      g.translate(w / 2, h / 2);
      g.rotate(((Number(o.angle) || 0) * Math.PI) / 180);
      const span = Math.hypot(w, h);
      for (let x = -span; x < span; x += step) g.fillRect(x, -span, width, span * 2);
      g.restore();
      return { canvas, name: outName(file, '-stripes', 'png'), note: ctx.s('done') };
    },
  }),
};
