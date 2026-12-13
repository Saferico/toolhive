/* tools/colour/formats.mjs — colour format conversion and simple colour maths.
 *
 * The existing colour tools cover hex/RGB/HSL. These add HSV and CMYK, the
 * two formats printers and design tools ask for, plus the operations people
 * reach for when a palette needs adjusting: invert, complement, lighten,
 * darken and relative luminance (the WCAG value behind contrast checks).
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { L } from '../_labels.mjs';

const F = (en, ar) => ({ en, ar });

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error('bad');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbToHex = (r, g, b) => '#' + [r, g, b]
  .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((v) => (v + m) * 255);
}

export function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max ? (d / max) * 100 : 0, max * 100];
}

export function hsvToRgb(h, s, v) {
  h = ((h % 360) + 360) % 360;
  s /= 100; v /= 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((t) => (t + m) * 255);
}

export function rgbToCmyk(r, g, b) {
  const rr = r / 255, gg = g / 255, bb = b / 255;
  const k = 1 - Math.max(rr, gg, bb);
  if (k === 1) return [0, 0, 0, 100];
  return [
    ((1 - rr - k) / (1 - k)) * 100,
    ((1 - gg - k) / (1 - k)) * 100,
    ((1 - bb - k) / (1 - k)) * 100,
    k * 100,
  ];
}

export function cmykToRgb(c, m, y, k) {
  const cc = c / 100, mm = m / 100, yy = y / 100, kk = k / 100;
  return [
    255 * (1 - cc) * (1 - kk),
    255 * (1 - mm) * (1 - kk),
    255 * (1 - yy) * (1 - kk),
  ];
}

export function relativeLuminance(r, g, b) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/* ------------------------------------------------------------------ input */
const NUM = (v) => {
  const n = Number(String(v).replace(/[%\s]/g, ''));
  if (!Number.isFinite(n)) throw new Error('bad');
  return n;
};

const listOf = (text, count) => {
  const parts = String(text).split(/[\s,;/]+/).filter((x) => x !== '');
  if (parts.length < count) throw new Error('bad');
  return parts.map(NUM);
};

const hexIn = (text) => hexToRgb(text);
const pct = (v) => `${Math.round(v)}%`;
const one = (v) => (Math.round(v * 10) / 10).toString();

const S = {
  label: F('A colour', 'لون'),
  run: F('Convert', 'حوّل'),
  done: F('Converted', 'تم التحويل'),
  bad: F('Enter a colour such as #336699, or three numbers 51, 102, 153', 'أدخل لوناً مثل #336699 أو ثلاثة أرقام 51, 102, 153'),
  hex: F('Hex', 'ست عشري'),
  rgb: F('RGB', 'RGB'),
  hsl: F('HSL', 'HSL'),
  hsv: F('HSV', 'HSV'),
  cmyk: F('CMYK', 'CMYK'),
  lum: F('Relative luminance', 'اللمعان النسبي'),
  amount: F('Amount', 'المقدار'),
};

const convert = (text, { allowHex = true, allowRgb = true, count = 3, parse }) => {
  const raw = String(text).trim();
  if (allowHex && /^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(raw) && /[a-f]/i.test(raw)) return hexToRgb(raw);
  if (allowRgb && /^[\d\s,;/%.]+$/.test(raw) && !/[a-z]/i.test(raw)) {
    const parts = listOf(raw, count);
    return parse ? parse(parts) : parts;
  }
  throw new Error('bad');
};

function colourTool({ label, placeholder, run, options }) {
  return {
    strings: { ...S, label },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder, dir: 'ltr' },
        action: ctx.s('run'),
        options,
        run: (text, o) => {
          let out;
          try {
            out = run(text, o, ctx);
          } catch {
            throw new Error(ctx.s('bad'));
          }
          return {
            text: out.text,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out.text}\n`, 'text/plain;charset=utf-8'), name: 'colour.txt' }],
            kv: out.kv,
          };
        },
      });
    },
  };
}

const breakdown = (rgb, ctx) => {
  const [r, g, b] = rgb;
  const [h, s, l] = rgbToHsl(r, g, b);
  const [hv, sv, v] = rgbToHsv(r, g, b);
  const [c, m, y, k] = rgbToCmyk(r, g, b);
  return [
    [ctx.s('hex'), rgbToHex(r, g, b)],
    [ctx.s('rgb'), `${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}`],
    [ctx.s('hsl'), `hsl(${one(h)}, ${pct(s)}, ${pct(l)})`],
    [ctx.s('hsv'), `hsv(${one(hv)}, ${pct(sv)}, ${pct(v)})`],
    [ctx.s('cmyk'), `cmyk(${pct(c)}, ${pct(m)}, ${pct(y)}, ${pct(k)})`],
    [ctx.s('lum'), relativeLuminance(r, g, b).toFixed(3)],
  ];
};

const toRgbInput = (text) => convert(text, { count: 3, parse: (p) => p });

const tools = {
  'hex-to-hsv': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#ff8000',
    run: (text, o, ctx) => {
      const [h, s, v] = rgbToHsv(...hexIn(text));
      return { text: `hsv(${one(h)}, ${pct(s)}, ${pct(v)})`, kv: breakdown(hexIn(text), ctx) };
    },
  }),
  'hsv-to-hex': colourTool({
    label: F('HSV values', 'قيم HSV'),
    placeholder: '30, 100%, 100%',
    run: (text, o, ctx) => {
      const [h, s, v] = listOf(text, 3);
      const rgb = hsvToRgb(h, s, v);
      return { text: rgbToHex(...rgb), kv: breakdown(rgb, ctx) };
    },
  }),
  'rgb-to-hsv': colourTool({
    label: F('RGB values', 'قيم RGB'),
    placeholder: '255, 128, 0',
    run: (text, o, ctx) => {
      const [r, g, b] = listOf(text, 3);
      const [h, s, v] = rgbToHsv(r, g, b);
      return { text: `hsv(${one(h)}, ${pct(s)}, ${pct(v)})`, kv: breakdown([r, g, b], ctx) };
    },
  }),
  'hsv-to-rgb': colourTool({
    label: F('HSV values', 'قيم HSV'),
    placeholder: '30, 100%, 100%',
    run: (text, o, ctx) => {
      const [h, s, v] = listOf(text, 3);
      const rgb = hsvToRgb(h, s, v);
      const [r, g, b] = rgb.map((x) => Math.round(x));
      return { text: `${r}, ${g}, ${b}`, kv: breakdown(rgb, ctx) };
    },
  }),
  'rgb-to-cmyk': colourTool({
    label: F('RGB values', 'قيم RGB'),
    placeholder: '255, 0, 0',
    run: (text, o, ctx) => {
      const rgb = toRgbInput(text);
      const [c, m, y, k] = rgbToCmyk(...rgb);
      return { text: `cmyk(${pct(c)}, ${pct(m)}, ${pct(y)}, ${pct(k)})`, kv: breakdown(rgb, ctx) };
    },
  }),
  'cmyk-to-rgb': colourTool({
    label: F('CMYK values', 'قيم CMYK'),
    placeholder: '0%, 100%, 100%, 0%',
    run: (text, o, ctx) => {
      const [c, m, y, k] = listOf(text, 4);
      const rgb = cmykToRgb(c, m, y, k);
      const [r, g, b] = rgb.map((x) => Math.round(x));
      return { text: `${r}, ${g}, ${b}`, kv: breakdown(rgb, ctx) };
    },
  }),
  'hex-to-cmyk': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#00ff00',
    run: (text, o, ctx) => {
      const rgb = hexIn(text);
      const [c, m, y, k] = rgbToCmyk(...rgb);
      return { text: `cmyk(${pct(c)}, ${pct(m)}, ${pct(y)}, ${pct(k)})`, kv: breakdown(rgb, ctx) };
    },
  }),
  'cmyk-to-hex': colourTool({
    label: F('CMYK values', 'قيم CMYK'),
    placeholder: '100%, 0%, 100%, 0%',
    run: (text, o, ctx) => {
      const [c, m, y, k] = listOf(text, 4);
      const rgb = cmykToRgb(c, m, y, k);
      return { text: rgbToHex(...rgb), kv: breakdown(rgb, ctx) };
    },
  }),
  'hex-to-hsl': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#336699',
    run: (text, o, ctx) => {
      const rgb = hexIn(text);
      const [h, s, l] = rgbToHsl(...rgb);
      return { text: `hsl(${one(h)}, ${pct(s)}, ${pct(l)})`, kv: breakdown(rgb, ctx) };
    },
  }),
  'hsl-to-hex': colourTool({
    label: F('HSL values', 'قيم HSL'),
    placeholder: '210, 50%, 40%',
    run: (text, o, ctx) => {
      const [h, s, l] = listOf(text, 3);
      const rgb = hslToRgb(h, s, l);
      return { text: rgbToHex(...rgb), kv: breakdown(rgb, ctx) };
    },
  }),
  'colour-invert': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#ff0000',
    run: (text, o, ctx) => {
      const rgb = hexIn(text);
      const inverted = rgb.map((v) => 255 - v);
      return { text: rgbToHex(...inverted), kv: breakdown(inverted, ctx) };
    },
  }),
  'colour-complement': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#ff0000',
    run: (text, o, ctx) => {
      const rgb = hexIn(text);
      const [h, s, l] = rgbToHsl(...rgb);
      const comp = hslToRgb(h + 180, s, l);
      return { text: rgbToHex(...comp), kv: breakdown(comp, ctx) };
    },
  }),
  'colour-lighten': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#336699',
    options: [{ name: 'amount', type: 'number', value: 10, min: 1, max: 100, label: F('Percentage points of lightness', 'نقاط مئوية من الإضاءة') }],
    run: (text, o, ctx) => {
      const rgb = hexIn(text);
      const [h, s, l] = rgbToHsl(...rgb);
      const amount = Math.min(100, Math.max(0, Number(o.amount) || 10));
      const out = hslToRgb(h, s, Math.min(100, l + amount));
      return { text: rgbToHex(...out), kv: breakdown(out, ctx) };
    },
  }),
  'colour-darken': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#336699',
    options: [{ name: 'amount', type: 'number', value: 10, min: 1, max: 100, label: F('Percentage points of lightness', 'نقاط مئوية من الإضاءة') }],
    run: (text, o, ctx) => {
      const rgb = hexIn(text);
      const [h, s, l] = rgbToHsl(...rgb);
      const amount = Math.min(100, Math.max(0, Number(o.amount) || 10));
      const out = hslToRgb(h, s, Math.max(0, l - amount));
      return { text: rgbToHex(...out), kv: breakdown(out, ctx) };
    },
  }),
  'colour-luminance': colourTool({
    label: F('A hex colour', 'لون سداسي'),
    placeholder: '#808080',
    run: (text, o, ctx) => {
      const rgb = hexIn(text);
      const lum = relativeLuminance(...rgb);
      const contrastWhite = 1.05 / (lum + 0.05);
      const contrastBlack = (lum + 0.05) / 0.05;
      return {
        text: lum.toFixed(3),
        kv: [
          [ctx.s('lum'), lum.toFixed(3)],
          [L(ctx, 'contrastWhite'), `${contrastWhite.toFixed(2)}:1`],
          [L(ctx, 'contrastBlack'), `${contrastBlack.toFixed(2)}:1`],
          [ctx.s('hex'), rgbToHex(...rgb)],
        ],
      };
    },
  }),
};

export { tools };
export default tools;
