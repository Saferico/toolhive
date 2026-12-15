/* tools/image/filters3.mjs — pixel work: hue, gamma, contrast, warmth, tint, glitch, edges, grain. */
import { mountImageTool, canvasToBlob, makeCanvas, downloadName } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const clamp = (n) => (n < 0 ? 0 : n > 255 ? 255 : n);

function pixels(img, fn) {
  const c = makeCanvas(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  fn(data.data, c.width, c.height);
  g.putImageData(data, 0, 0);
  return c;
}

async function save(canvas, ctx, name, note) {
  const blob = await canvasToBlob(canvas);
  return { downloads: [{ blob, name }], note, image: { blob, alt: name } };
}

function simple(name, opts, fn, ext = 'png') {
  return {
    strings: {
      drop: F('Choose an image', 'اختر صورة'),
      dropHint: F('Edited in the page, nothing uploaded', 'تُعدّل داخل الصفحة ولا تُرسل'),
      noFile: F('Choose an image first', 'اختر صورة أولاً'),
      run: F('Apply', 'طبّق'),
      ...opts.strings,
    },
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: opts.options || [],
        async run(imgs, o) {
          const { file, img } = imgs[0];
          const canvas = fn(img, o, ctx);
          const dl = downloadName(file.name, ext);
          return save(canvas, ctx, dl, opts.note ? ctx.s(opts.note) : ctx.s('run'));
        },
      });
    },
  };
}

export const tools = {
  'image-hue-rotate': simple('image-hue-rotate', {
    strings: { degrees: F('Hue shift in degrees', 'إزاحة اللون بالدرجات'), note: F('Hue rotated', 'تم تدوير اللون') },
    options: [{ name: 'degrees', type: 'number', value: '90', label: F('Hue shift in degrees', 'إزاحة اللون بالدرجات') }],
  }, (img, o) => {
    const deg = Number(o.degrees || 0);
    const c = makeCanvas(img.naturalWidth, img.naturalHeight);
    const g = c.getContext('2d');
    g.filter = `hue-rotate(${deg}deg)`;
    g.drawImage(img, 0, 0);
    return c;
  }),

  'image-gamma': simple('image-gamma', {
    strings: { gamma: F('Gamma (1 leaves it alone)', 'جاما (1 تتركها كما هي)'), note: F('Gamma applied', 'تم تطبيق جاما') },
    options: [{ name: 'gamma', type: 'number', value: '1.8', step: '0.1', label: F('Gamma', 'جاما') }],
  }, (img, o) => {
    const gv = Math.min(5, Math.max(0.1, Number(o.gamma || 1)));
    const lut = Array.from({ length: 256 }, (_, i) => clamp(255 * (i / 255) ** (1 / gv)));
    return pixels(img, (d) => { for (let i = 0; i < d.length; i += 4) { d[i] = lut[d[i]]; d[i + 1] = lut[d[i + 1]]; d[i + 2] = lut[d[i + 2]]; } });
  }),

  'image-contrast': simple('image-contrast', {
    strings: { amount: F('Contrast (-100 to 100)', 'التباين (-100 إلى 100)'), note: F('Contrast changed', 'تم تغيير التباين') },
    options: [{ name: 'amount', type: 'number', value: '30', min: '-100', max: '100', label: F('Contrast', 'التباين') }],
  }, (img, o) => {
    const amount = Math.min(100, Math.max(-100, Number(o.amount || 0)));
    const f = (259 * (amount + 255)) / (255 * (259 - amount));
    return pixels(img, (d) => { for (let i = 0; i < d.length; i += 4) { d[i] = clamp(f * (d[i] - 128) + 128); d[i + 1] = clamp(f * (d[i + 1] - 128) + 128); d[i + 2] = clamp(f * (d[i + 2] - 128) + 128); } });
  }),

  'image-temperature': simple('image-temperature', {
    strings: { warmth: F('Warmth (-100 cool to 100 warm)', 'الدفء (-100 بارد إلى 100 دافئ)'), note: F('White balance shifted', 'تم تعديل توازن اللون') },
    options: [{ name: 'warmth', type: 'number', value: '30', min: '-100', max: '100', label: F('Warmth', 'الدفء') }],
  }, (img, o) => {
    const w = Math.min(100, Math.max(-100, Number(o.warmth || 0)));
    const rAdd = (w / 100) * 40, bAdd = -(w / 100) * 40;
    return pixels(img, (d) => { for (let i = 0; i < d.length; i += 4) { d[i] = clamp(d[i] + rAdd); d[i + 2] = clamp(d[i + 2] + bAdd); } });
  }),

  'image-tint': simple('image-tint', {
    strings: { colour: F('Tint colour', 'لون الصبغة'), strength: F('Strength 0 to 100', 'القوة من 0 إلى 100'), note: F('Tinted', 'تم التلوين') },
    options: [
      { name: 'colour', type: 'color', value: '#0f766e', label: F('Tint colour', 'لون الصبغة') },
      { name: 'strength', type: 'number', value: '50', min: '0', max: '100', label: F('Strength', 'القوة') },
    ],
  }, (img, o) => {
    const hex = String(o.colour || '#0f766e').replace('#', '');
    const tr = parseInt(hex.slice(0, 2), 16), tg = parseInt(hex.slice(2, 4), 16), tb = parseInt(hex.slice(4, 6), 16);
    const a = Math.min(100, Math.max(0, Number(o.strength || 0))) / 100;
    return pixels(img, (d) => {
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        d[i] = clamp(d[i] * (1 - a) + (tr * lum) / 255 * a);
        d[i + 1] = clamp(d[i + 1] * (1 - a) + (tg * lum) / 255 * a);
        d[i + 2] = clamp(d[i + 2] * (1 - a) + (tb * lum) / 255 * a);
      }
    });
  }),

  'image-glitch': simple('image-glitch', {
    strings: { shift: F('Channel shift in pixels', 'إزاحة القنوات بالبكسل'), note: F('Glitched', 'تم تطبيق التلاشي') },
    options: [{ name: 'shift', type: 'number', value: '6', min: '1', max: '60', label: F('Channel shift', 'إزاحة القنوات') }],
  }, (img, o) => {
    const s = Math.min(60, Math.max(1, Number(o.shift || 6)));
    const w = img.naturalWidth, h = img.naturalHeight;
    const src = makeCanvas(w, h);
    const sg = src.getContext('2d');
    sg.drawImage(img, 0, 0);
    const data = sg.getImageData(0, 0, w, h).data;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    const out = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const rx = Math.min(w - 1, x + s), bx = Math.max(0, x - s);
        out.data[i] = data[(y * w + rx) * 4];
        out.data[i + 1] = data[i + 1];
        out.data[i + 2] = data[(y * w + bx) * 4 + 2];
        out.data[i + 3] = data[i + 3];
      }
    }
    g.putImageData(out, 0, 0);
    return c;
  }),

  'image-edge-detect': simple('image-edge-detect', {
    strings: { note: F('Edges found', 'تم إيجاد الحدود') },
  }, (img) => {
    const w = img.naturalWidth, h = img.naturalHeight;
    const src = makeCanvas(w, h);
    const sg = src.getContext('2d', { willReadFrequently: true });
    sg.drawImage(img, 0, 0);
    const d = sg.getImageData(0, 0, w, h);
    const grey = new Float32Array(w * h);
    for (let i = 0; i < d.data.length; i += 4) grey[i / 4] = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
    const out = sg.createImageData(w, h);
    const at = (x, y) => grey[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const gx = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
        const gy = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
        const v = clamp(Math.hypot(gx, gy));
        const i = (y * w + x) * 4;
        out.data[i] = v; out.data[i + 1] = v; out.data[i + 2] = v; out.data[i + 3] = 255;
      }
    }
    const c = makeCanvas(w, h);
    c.getContext('2d').putImageData(out, 0, 0);
    return c;
  }),

  'image-emboss': simple('image-emboss', {
    strings: { note: F('Embossed', 'تم النقش') },
  }, (img) => {
    const w = img.naturalWidth, h = img.naturalHeight;
    const src = makeCanvas(w, h);
    const sg = src.getContext('2d', { willReadFrequently: true });
    sg.drawImage(img, 0, 0);
    const d = sg.getImageData(0, 0, w, h);
    const grey = new Float32Array(w * h);
    for (let i = 0; i < d.data.length; i += 4) grey[i / 4] = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
    const out = sg.createImageData(w, h);
    const at = (x, y) => grey[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = clamp(at(x - 1, y - 1) - at(x + 1, y + 1) + 128);
        const i = (y * w + x) * 4;
        out.data[i] = v; out.data[i + 1] = v; out.data[i + 2] = v; out.data[i + 3] = 255;
      }
    }
    const c = makeCanvas(w, h);
    c.getContext('2d').putImageData(out, 0, 0);
    return c;
  }),

  'image-noise': simple('image-noise', {
    strings: { amount: F('Grain amount 1 to 100', 'قوة الحبيبات من 1 إلى 100'), mono: F('Grey grain only', 'حبيبات رمادية فقط'), note: F('Grain added', 'تمت إضافة الحبيبات') },
    options: [
      { name: 'amount', type: 'number', value: '18', min: '1', max: '100', label: F('Grain amount', 'قوة الحبيبات') },
      { name: 'mono', type: 'checkbox', value: true, label: F('Grey grain only', 'حبيبات رمادية فقط') },
    ],
  }, (img, o) => {
    const amount = Math.min(100, Math.max(1, Number(o.amount || 18)));
    return pixels(img, (d) => {
      for (let i = 0; i < d.length; i += 4) {
        if (o.mono !== false) {
          const n = (Math.random() - 0.5) * amount * 2;
          d[i] = clamp(d[i] + n); d[i + 1] = clamp(d[i + 1] + n); d[i + 2] = clamp(d[i + 2] + n);
        } else {
          d[i] = clamp(d[i] + (Math.random() - 0.5) * amount * 2);
          d[i + 1] = clamp(d[i + 1] + (Math.random() - 0.5) * amount * 2);
          d[i + 2] = clamp(d[i + 2] + (Math.random() - 0.5) * amount * 2);
        }
      }
    });
  }),
};

export default tools;
