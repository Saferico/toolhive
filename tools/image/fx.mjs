/* tools/image/fx.mjs — trim a flat border, threshold to black and white, sharpen. */
import { mountImageTool, makeCanvas, canvasToBlob } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const lang = () => (document.documentElement.lang === 'ar' ? 'ar' : 'en');
const L = (o) => (typeof o === 'object' ? o[lang()] : o);

function drawIn(img) {
  const c = makeCanvas(img.naturalWidth, img.naturalHeight);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return { c, g, w: c.width, h: c.height };
}

function near(d, i, ref, tol) {
  return Math.abs(d[i] - ref[0]) <= tol && Math.abs(d[i + 1] - ref[1]) <= tol && Math.abs(d[i + 2] - ref[2]) <= tol;
}

export const tools = {
  'image-trim': {
    strings: {
      en: { drop: 'Choose an image', dropHint: 'Trims a flat border, usually white or transparent', run: 'Trim the border', noFile: 'Choose an image first', tol: 'Tolerance', tolHelp: '0 trims only an exact match, 40 forgives a scan or JPEG noise', preview: 'Trimmed image', orig: 'Original', trimmed: 'Trimmed to', removed: 'Removed', empty: 'The whole image is one colour, nothing to trim', done: 'Trimmed to {w} × {h}' },
      ar: { drop: 'اختر صورة', dropHint: 'يقص الإطار الموحّد، عادةً أبيض أو شفاف', run: 'اقص الإطار', noFile: 'اختر صورة أولاً', tol: 'التسامح', tolHelp: 'القيمة 0 تقص التطابق التام فقط، و40 تتجاوز ضوضاء المسح', preview: 'الصورة المقصوصة', orig: 'الأصل', trimmed: 'قُصّت إلى', removed: 'المحذوف', empty: 'الصورة كلها لون واحد، لا شيء لقصه', done: 'قُصّت إلى {w} × {h}' },
    },
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: L(F('Choose an image', 'اختر صورة')),
        dropHint: L(F('Trims a flat border, usually white or transparent', 'يقص الإطار الموحّد، عادةً أبيض أو شفاف')),
        noFile: L(F('Choose an image first', 'اختر صورة أولاً')),
        action: L(F('Trim the border', 'اقص الإطار')),
        options: [
          { name: 'tolerance', type: 'number', value: 12, label: L(F('Tolerance', 'التسامح')), help: L(F('0 trims only an exact match, 40 forgives a scan or JPEG noise', 'القيمة 0 تقص التطابق التام فقط، و40 تتجاوز ضوضاء المسح')) },
        ],
        async run(imgs, o) {
          const { img } = imgs[0];
          const { g, w, h } = drawIn(img);
          const data = g.getImageData(0, 0, w, h).data;
          const tol = Math.min(120, Math.max(0, Math.trunc(Number(o.tolerance)) || 0));
          const px = (x, y) => (y * w + x) * 4;
          const corners = [px(0, 0), px(w - 1, 0), px(0, h - 1), px(w - 1, h - 1)];
          const ref = [0, 1, 2].map((k) => Math.round(corners.reduce((s, i) => s + data[i + k], 0) / 4));
          let top = h, left = w, right = -1, bottom = -1;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const i = px(x, y);
              if (!near(data, i, ref, tol)) {
                if (y < top) top = y;
                if (y > bottom) bottom = y;
                if (x < left) left = x;
                if (x > right) right = x;
              }
            }
          }
          if (right < 0) throw new Error(L(F('The whole image is one colour, nothing to trim', 'الصورة كلها لون واحد، لا شيء لقصه')));
          const cw = right - left + 1;
          const ch = bottom - top + 1;
          const outC = makeCanvas(cw, ch);
          outC.getContext('2d').drawImage(img, left, top, cw, ch, 0, 0, cw, ch);
          const keepPng = (imgs[0].file.type || 'image/png') !== 'image/jpeg';
          const type = keepPng ? 'image/png' : 'image/jpeg';
          const blob = await canvasToBlob(outC, type, 0.92);
          return {
            image: { blob, alt: L(F('Trimmed image', 'الصورة المقصوصة')) },
            downloads: [{ blob, name: `trimmed-${cw}x${ch}.${keepPng ? 'png' : 'jpg'}` }],
            note: ctx.s('done', { w: cw, h: ch }),
            kv: [
              [L(F('Original', 'الأصل')), `${w} × ${h}`],
              [L(F('Trimmed to', 'قُصّت إلى')), `${cw} × ${ch}`],
              [L(F('Removed', 'المحذوف')), `${w * h - cw * ch} px`],
            ],
          };
        },
      });
    },
  },

  'image-threshold': {
    strings: {
      en: { drop: 'Choose an image', dropHint: 'Turns a scan or a photo into pure black and white', run: 'Threshold it', noFile: 'Choose an image first', level: 'Cut-off level', levelHelp: 'Pixels darker than this become black', invert: 'Invert (white on black)', preview: 'Thresholded image', black: 'Black pixels', white: 'White pixels', size: 'Size', done: 'Thresholded at {n}' },
      ar: { drop: 'اختر صورة', dropHint: 'يحوّل المسح أو الصورة إلى أسود وأبيض خالص', run: 'طبّق العتبة', noFile: 'اختر صورة أولاً', level: 'مستوى القطع', levelHelp: 'البكسلات الأغمق من هذا المستوى تصبح سوداء', invert: 'عكس (أبيض على أسود)', preview: 'الصورة بعد العتبة', black: 'بكسلات سوداء', white: 'بكسلات بيضاء', size: 'المقاس', done: 'طُبّقت العتبة عند {n}' },
    },
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: L(F('Choose an image', 'اختر صورة')),
        dropHint: L(F('Turns a scan or a photo into pure black and white', 'يحوّل المسح أو الصورة إلى أسود وأبيض خالص')),
        noFile: L(F('Choose an image first', 'اختر صورة أولاً')),
        action: L(F('Threshold it', 'طبّق العتبة')),
        options: [
          { name: 'level', type: 'number', value: 128, label: L(F('Cut-off level', 'مستوى القطع')), help: L(F('Pixels darker than this become black', 'البكسلات الأغمق من هذا المستوى تصبح سوداء')) },
          { name: 'invert', type: 'checkbox', value: false, label: L(F('Invert (white on black)', 'عكس (أبيض على أسود)')) },
        ],
        async run(imgs, o) {
          const { img } = imgs[0];
          const { g, w, h } = drawIn(img);
          const level = Math.min(255, Math.max(0, Math.trunc(Number(o.level)) || 0));
          const inv = !!o.invert;
          const data = g.getImageData(0, 0, w, h).data;
          let black = 0;
          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            let v = lum < level ? 0 : 255;
            if (inv) v = 255 - v;
            data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
            if (v === 0) black += 1;
          }
          const outC = makeCanvas(w, h);
          outC.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0);
          const blob = await canvasToBlob(outC, 'image/png');
          const total = w * h;
          return {
            image: { blob, alt: L(F('Thresholded image', 'الصورة بعد العتبة')) },
            downloads: [{ blob, name: `threshold-${level}${inv ? '-inverted' : ''}.png` }],
            note: ctx.s('done', { n: level }),
            kv: [
              [L(F('Size', 'المقاس')), `${w} × ${h}`],
              [L(F('Black pixels', 'بكسلات سوداء')), `${black} (${Math.round((black / total) * 100)}%)`],
              [L(F('White pixels', 'بكسلات بيضاء')), `${total - black} (${Math.round(((total - black) / total) * 100)}%)`],
            ],
          };
        },
      });
    },
  },

  'image-sharpen': {
    strings: {
      en: { drop: 'Choose an image', dropHint: 'A soft photo or a scaled screenshot benefits most', run: 'Sharpen it', noFile: 'Choose an image first', amount: 'Strength', amountHelp: '0.5 is subtle, 2 is strong', preview: 'Sharpened image', changed: 'Pixels changed', size: 'Size', done: 'Sharpened' },
      ar: { drop: 'اختر صورة', dropHint: 'الصورة الناعمة أو لقطة الشاشة المكبّرة تستفيد أكثر', run: 'حدّدها', noFile: 'اختر صورة أولاً', amount: 'القوة', amountHelp: '0.5 خفيف، و2 قوي', preview: 'الصورة المحدّدة', changed: 'بكسلات تغيّرت', size: 'المقاس', done: 'تمت الحدّة' },
    },
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: L(F('Choose an image', 'اختر صورة')),
        dropHint: L(F('A soft photo or a scaled screenshot benefits most', 'الصورة الناعمة أو لقطة الشاشة المكبّرة تستفيد أكثر')),
        noFile: L(F('Choose an image first', 'اختر صورة أولاً')),
        action: L(F('Sharpen it', 'حدّدها')),
        options: [
          { name: 'amount', type: 'number', value: 1, label: L(F('Strength', 'القوة')), help: L(F('0.5 is subtle, 2 is strong', '0.5 خفيف، و2 قوي')) },
          { name: 'format', type: 'select', value: 'jpeg', label: L(F('Output format', 'صيغة الخروج')), options: [
            { value: 'jpeg', label: 'JPEG' },
            { value: 'png', label: 'PNG' },
          ] },
        ],
        async run(imgs, o) {
          const { img } = imgs[0];
          const { g, w, h } = drawIn(img);
          const a = Math.min(3, Math.max(0.1, Number(o.amount) || 1));
          const src = g.getImageData(0, 0, w, h).data;
          const out = new Uint8ClampedArray(src.length);
          const centre = 1 + 4 * a;
          let changed = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const i = (y * w + x) * 4;
              for (let k = 0; k < 3; k++) {
                const up = y > 0 ? src[((y - 1) * w + x) * 4 + k] : src[i + k];
                const dn = y < h - 1 ? src[((y + 1) * w + x) * 4 + k] : src[i + k];
                const lf = x > 0 ? src[(y * w + x - 1) * 4 + k] : src[i + k];
                const rt = x < w - 1 ? src[(y * w + x + 1) * 4 + k] : src[i + k];
                out[i + k] = centre * src[i + k] - a * (up + dn + lf + rt);
              }
              out[i + 3] = src[i + 3];
              if (Math.abs(out[i] - src[i]) > 2 || Math.abs(out[i + 1] - src[i + 1]) > 2 || Math.abs(out[i + 2] - src[i + 2]) > 2) changed += 1;
            }
          }
          const outC = makeCanvas(w, h);
          outC.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0);
          const type = o.format === 'png' ? 'image/png' : 'image/jpeg';
          const blob = await canvasToBlob(outC, type, 0.92);
          const total = w * h;
          return {
            image: { blob, alt: L(F('Sharpened image', 'الصورة المحدّدة')) },
            downloads: [{ blob, name: `sharpened-${a}.${type === 'image/png' ? 'png' : 'jpg'}` }],
            note: ctx.s('done'),
            kv: [
              [L(F('Size', 'المقاس')), `${w} × ${h}`],
              [L(F('Pixels changed', 'بكسلات تغيّرت')), `${changed} (${Math.round((changed / total) * 100)}%)`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
