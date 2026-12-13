/* tools/image/analyze.mjs — read facts out of an image. */
import { imageTool, F, outName, makeCanvas } from './lib.mjs';
import { fmtBytes } from '../../assets/js/kit.js';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Measured on your device', 'تُقاس على جهازك'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Read the image', 'قراءة الصورة'),
};

function gcd(a, b) { return b ? gcd(b, a % b) : a; }

export const tools = {
  'image-info': imageTool({
    strings: { ...S, w: F('Width', 'العرض'), h: F('Height', 'الارتفاع'), ratio: F('Aspect ratio', 'نسبة الأبعاد'), size: F('File size', 'حجم الملف'), format: F('Format', 'الصيغة'), colors: F('Approx. colours', 'عدد الألوان تقريباً'), mp: F('Megapixels', 'الميغابكسل'), done: F('Read {w} × {h}', 'تمت قراءة {w} × {h}') },
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const W = img.naturalWidth, H = img.naturalHeight;
      const g = gcd(W, H);
      const canvas = makeCanvas(W, H);
      const c = canvas.getContext('2d', { willReadFrequently: true });
      c.drawImage(img, 0, 0);
      const step = Math.max(1, Math.floor(Math.sqrt((W * H) / 40000)));
      const data = c.getImageData(0, 0, W, H).data;
      const set = new Set();
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          const i = (y * W + x) * 4;
          set.add((data[i] >> 4) << 8 | (data[i + 1] >> 4) << 4 | (data[i + 2] >> 4));
        }
      }
      const kv = [
        [ctx.s('w'), `${W} px`], [ctx.s('h'), `${H} px`],
        [ctx.s('ratio'), `${W / g}:${H / g}`],
        [ctx.s('mp'), ((W * H) / 1e6).toFixed(2)],
        [ctx.s('size'), fmtBytes(file.size)],
        [ctx.s('format'), (file.type || 'unknown').replace('image/', '').toUpperCase()],
        [ctx.s('colors'), String(set.size)],
      ];
      return { kv, name: null, noPreview: true, note: ctx.s('done', { w: W, h: H }) };
    },
  }),

  'image-palette': imageTool({
    strings: { ...S, count: F('How many colours', 'عدد الألوان'), done: F('Top {n} colours', 'أهم {n} لوناً'), copy: F('Hex codes', 'أكواد HEX') },
    options: [{ name: 'count', type: 'number', value: 6, min: 2, max: 12, label: F('How many colours', 'عدد الألوان') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const n = Math.min(12, Math.max(2, Number(o.count) || 6));
      const small = makeCanvas(160, Math.max(1, Math.round(160 * img.naturalHeight / img.naturalWidth)));
      const g = small.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, small.width, small.height);
      const data = g.getImageData(0, 0, small.width, small.height).data;
      const buckets = new Map();
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], gg = data[i + 1], b = data[i + 2];
        const key = `${r >> 3},${gg >> 3},${b >> 3}`;
        const cur = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
        cur.r += r; cur.g += gg; cur.b += b; cur.n++;
        buckets.set(key, cur);
      }
      const top = [...buckets.values()].sort((a, b) => b.n - a.n).slice(0, n).map((c) => ({
        hex: '#' + [c.r, c.g, c.b].map((v) => Math.round(v / c.n).toString(16).padStart(2, '0')).join(''),
        share: c.n,
      }));
      const total = top.reduce((a, c) => a + c.share, 0);
      const row = document.createElement('div');
      row.className = 'palette-row';
      row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
      for (const c of top) {
        const sw = document.createElement('div');
        sw.style.cssText = `background:${c.hex};width:88px;height:64px;border-radius:10px;border:1px solid var(--line)`;
        const lab = document.createElement('code');
        lab.textContent = c.hex;
        lab.style.cssText = 'font-size:12px';
        const cell = document.createElement('div');
        cell.style.cssText = 'display:flex;flex-direction:column;gap:4px';
        cell.append(sw, lab);
        row.append(cell);
      }
      return {
        canvas: null, noPreview: true,
        text: top.map((c) => `${c.hex}  ${Math.round((c.share / total) * 100)}%`).join('\n'),
        after: (r) => r.append(row),
        downloads: [],
        name: null,
        note: ctx.s('done', { n: top.length }),
      };
    },
  }),
};
