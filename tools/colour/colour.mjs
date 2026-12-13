/* tools/colour/colour.mjs — colour conversions and contrast, all local. */
import { textTool, F, out } from '../_kit.mjs';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function parseColour(text) {
  const s = text.trim().toLowerCase();
  let m = s.match(/^#?([0-9a-f]{3})$/);
  if (m) return [0, 1, 2].map((i) => parseInt(m[1][i] + m[1][i], 16));
  m = s.match(/^#?([0-9a-f]{6})$/);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  m = s.match(/^(?:rgb\()?\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)?$/);
  if (m) return [1, 2, 3].map((i) => clamp(Number(m[i]), 0, 255));
  m = s.match(/^(?:hsl\()?\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)%?\s*[, ]\s*(\d+(?:\.\d+)?)%?\s*\)?$/);
  if (m) return hslToRgb(Number(m[1]), Number(m[2]), Number(m[3]));
  throw new Error('not a colour (try #0e7490, 14 116 144, or hsl(188 82% 31%))');
}

export function hslToRgb(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)].map((v) => Math.round(v * 255));
}

export function rgbToHsl(r, g, b) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B), min = Math.min(R, G, B);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === R) h = ((G - B) / d + (G < B ? 6 : 0)) / 6;
    else if (max === G) h = ((B - R) / d + 2) / 6;
    else h = ((R - G) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

const hex = (rgb) => '#' + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const tools = {
  'hex-to-rgb': textTool({
    strings: { label: F('Hex colour', 'لون سداسي'), done: F('Converted', 'تم التحويل') },
    input: { rows: 2, placeholder: '#0e7490' },
    run: (text, o, ctx) => {
      const rgb = parseColour(text);
      const [h, s, l] = rgbToHsl(...rgb);
      return out(`${rgb[0]}, ${rgb[1]}, ${rgb[2]}`, ctx.s('done'), {
        name: 'colour.txt',
        kv: [['Hex', hex(rgb)], ['RGB', `rgb(${rgb.join(', ')})`], ['HSL', `hsl(${h}, ${s}%, ${l}%)`]],
      });
    },
  }),
  'rgb-to-hex': textTool({
    strings: { label: F('RGB values', 'قيم RGB'), done: F('Converted', 'تم التحويل') },
    input: { rows: 2, placeholder: '14, 116, 144' },
    run: (text, o, ctx) => {
      const rgb = parseColour(text);
      return out(hex(rgb), ctx.s('done'), { name: 'colour.txt', kv: [['Hex', hex(rgb)], ['RGB', rgb.join(', ')]] });
    },
  }),
  'rgb-to-hsl': textTool({
    strings: { label: F('RGB values', 'قيم RGB'), done: F('Converted', 'تم التحويل') },
    input: { rows: 2, placeholder: '14, 116, 144' },
    run: (text, o, ctx) => {
      const rgb = parseColour(text);
      const [h, s, l] = rgbToHsl(...rgb);
      return out(`hsl(${h}, ${s}%, ${l}%)`, ctx.s('done'), { name: 'colour.txt', kv: [['Hue', String(h)], ['Saturation', s + '%'], ['Lightness', l + '%']] });
    },
  }),
  'hsl-to-rgb': textTool({
    strings: { label: F('HSL values', 'قيم HSL'), done: F('Converted', 'تم التحويل') },
    input: { rows: 2, placeholder: '188, 82%, 31%' },
    run: (text, o, ctx) => {
      const m = text.trim().match(/^(?:hsl\()?\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)%?\s*[, ]\s*(\d+(?:\.\d+)?)%?\s*\)?$/);
      if (!m) throw new Error('expected hue, saturation%, lightness%');
      const rgb = hslToRgb(Number(m[1]), Number(m[2]), Number(m[3]));
      return out(`${rgb[0]}, ${rgb[1]}, ${rgb[2]}`, ctx.s('done'), { name: 'colour.txt', kv: [['Hex', hex(rgb)], ['RGB', `rgb(${rgb.join(', ')})`]] });
    },
  }),
  'contrast-check': textTool({
    strings: { label: F('Two colours, one per line', 'لونان، واحد في كل سطر'), done: F('Checked', 'تم الفحص'), bad: F('Need two colours, one per line', 'تحتاج لونين، واحداً في كل سطر') },
    input: { rows: 3, placeholder: '#000000\n#ffffff' },
    run: (text, o, ctx) => {
      const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) throw new Error(ctx.s('bad'));
      const a = parseColour(lines[0]), b = parseColour(lines[1]);
      const la = luminance(a), lb = luminance(b);
      const ratio = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      const r2 = ratio.toFixed(2);
      const verdict = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large text only' : 'fails';
      return out(`${r2}:1`, `${ctx.s('done')} · ${verdict}`, {
        name: 'contrast.txt',
        kv: [['Contrast', `${r2}:1`], ['WCAG', verdict], ['Colour A', hex(a)], ['Colour B', hex(b)]],
      });
    },
  }),
};

export default tools;
