/* tools/colour/spaces2.mjs — colour maths: Lab, OKLCH, kelvin, distance, web-safe, short hex. */
import { textTool, out, F } from '../_kit.mjs';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const r2 = (n) => Math.round(n * 100) / 100;

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

const toHex = ({ r, g, b }) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const unlin = (v) => { const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055; return clamp(c * 255, 0, 255); };

export function rgbToLab({ r, g, b }) {
  const R = lin(r), G = lin(g), B = lin(b);
  const X = 0.4124564 * R + 0.3575761 * G + 0.1804375 * B;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.0721750 * B;
  const Z = 0.0193339 * R + 0.1191920 * G + 0.9503041 * B;
  const Xn = 0.95047, Yn = 1, Zn = 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : (903.3 * t + 16) / 116);
  const fx = f(X / Xn), fy = f(Y / Yn), fz = f(Z / Zn);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function labToRgb({ L, a, b }) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const inv = (t) => (t ** 3 > 0.008856 ? t ** 3 : (116 * t - 16) / 903.3);
  const X = 0.95047 * inv(fx), Y = 1 * inv(fy), Z = 1.08883 * inv(fz);
  const R = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
  const G = -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z;
  const B = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
  return { r: unlin(R), g: unlin(G), b: unlin(B) };
}

export function rgbToOklab({ r, g, b }) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

export function oklabToRgb({ L, a, b }) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const R = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const G = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const B = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return { r: unlin(R), g: unlin(G), b: unlin(B) };
}

const oklch = (rgb) => {
  const { L, a, b } = rgbToOklab(rgb);
  const C = Math.hypot(a, b);
  let H = (Math.atan2(b, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C, H };
};

export const tools = {
  'hex-to-lab': textTool({
    input: { rows: 2, placeholder: '#ff0000' },
    strings: {
      label: F('A hex colour', 'لون بصيغة hex'),
      lab: F('CIE Lab', 'CIE Lab'),
      lightness: F('Lightness', 'الإضاءة'),
      a: F('a (green to red)', 'a (أخضر إلى أحمر)'),
      b: F('b (blue to yellow)', 'b (أزرق إلى أصفر)'),
      bad: F('Use a hex colour like #ff0000', 'استخدم لوناً مثل #ff0000'),
    },
    run(text, o, ctx) {
      const rgb = hexToRgb(text);
      if (!rgb) throw new Error(ctx.s('bad'));
      const lab = rgbToLab(rgb);
      return out(`L* ${r2(lab.L)}  a* ${r2(lab.a)}  b* ${r2(lab.b)}`, ctx.s('lab'), {
        name: 'lab.txt',
        kv: [[ctx.s('lightness'), String(r2(lab.L))], [ctx.s('a'), String(r2(lab.a))], [ctx.s('b'), String(r2(lab.b))]],
      });
    },
  }),

  'lab-to-hex': textTool({
    input: { rows: 2, placeholder: '53.24 80.09 67.20' },
    strings: {
      label: F('L*, a* and b* separated by spaces', 'L* وa* وb* مفصولة بمسافات'),
      hex: F('Hex', 'hex'),
      rgb: F('RGB', 'RGB'),
      bad: F('Use three numbers like 53.24 80.09 67.20', 'استخدم ثلاثة أرقام مثل 53.24 80.09 67.20'),
    },
    run(text, o, ctx) {
      const p = String(text).trim().split(/[\s,]+/).map(Number);
      if (p.length !== 3 || p.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
      const rgb = labToRgb({ L: p[0], a: p[1], b: p[2] });
      const hex = toHex(rgb);
      return out(hex, ctx.s('hex'), {
        name: 'colour.txt',
        kv: [[ctx.s('hex'), hex], [ctx.s('rgb'), `${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}`]],
      });
    },
  }),

  'hex-to-oklch': textTool({
    input: { rows: 2, placeholder: '#ff0000' },
    strings: {
      label: F('A hex colour', 'لون بصيغة hex'),
      out: F('OKLCH', 'OKLCH'),
      lightness: F('Lightness', 'الإضاءة'),
      chroma: F('Chroma', 'التشبع'),
      hue: F('Hue', 'درجة اللون'),
      css: F('CSS', 'CSS'),
      bad: F('Use a hex colour like #ff0000', 'استخدم لوناً مثل #ff0000'),
    },
    run(text, o, ctx) {
      const rgb = hexToRgb(text);
      if (!rgb) throw new Error(ctx.s('bad'));
      const { L, C, H } = oklch(rgb);
      const css = `oklch(${r2(L * 100)}% ${r2(C)} ${r2(H)})`;
      return out(css, ctx.s('out'), {
        name: 'oklch.txt',
        kv: [[ctx.s('lightness'), String(r2(L))], [ctx.s('chroma'), String(r2(C))], [ctx.s('hue'), String(r2(H))], [ctx.s('css'), css]],
      });
    },
  }),

  'oklch-to-hex': textTool({
    input: { rows: 2, placeholder: '0.6279 0.2577 29.23' },
    strings: {
      label: F('Lightness, chroma and hue (0-1 or percent for lightness)', 'الإضاءة والتشبع ودرجة اللون (0-1 أو نسبة مئوية للإضاءة)'),
      hex: F('Hex', 'hex'),
      css: F('CSS', 'CSS'),
      bad: F('Use three numbers like 0.6279 0.2577 29.23', 'استخدم ثلاثة أرقام مثل 0.6279 0.2577 29.23'),
    },
    run(text, o, ctx) {
      const p = String(text).replace(/%/g, '').trim().split(/[\s,]+/).map(Number);
      if (p.length !== 3 || p.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
      let [L, C, H] = p;
      if (L > 1) L /= 100;
      const rad = (H * Math.PI) / 180;
      const rgb = oklabToRgb({ L, a: C * Math.cos(rad), b: C * Math.sin(rad) });
      const hex = toHex(rgb);
      return out(hex, ctx.s('hex'), { name: 'colour.txt', kv: [[ctx.s('hex'), hex], [ctx.s('css'), `oklch(${r2(L * 100)}% ${r2(C)} ${r2(H)})`]] });
    },
  }),

  'kelvin-to-rgb': textTool({
    input: { rows: 2, placeholder: '5000' },
    strings: {
      label: F('Colour temperature in kelvin', 'درجة حرارة اللون بالكلفن'),
      hex: F('Hex', 'hex'),
      rgb: F('RGB', 'RGB'),
      css: F('CSS', 'CSS'),
      bad: F('Use a temperature between 1000 and 40000 kelvin', 'استخدم درجة بين 1000 و40000 كلفن'),
    },
    run(text, o, ctx) {
      const k = Number(String(text).trim());
      if (!Number.isFinite(k) || k < 1000 || k > 40000) throw new Error(ctx.s('bad'));
      const t = k / 100;
      let r, g, b;
      if (t <= 66) {
        r = 255;
        g = 99.4708025861 * Math.log(t) - 161.1195681661;
        b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
      } else {
        r = 329.698727446 * (t - 60) ** -0.1332047592;
        g = 288.1221695283 * (t - 60) ** -0.0755148492;
        b = 255;
      }
      const rgb = { r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255) };
      const hex = toHex(rgb);
      return out(hex, ctx.s('hex'), {
        name: 'kelvin.txt',
        kv: [[ctx.s('hex'), hex], [ctx.s('rgb'), `${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}`]],
      });
    },
  }),

  'delta-e': textTool({
    input: { rows: 2, placeholder: '#3366cc #2f63c9' },
    strings: {
      label: F('Two hex colours', 'لونان بصيغة hex'),
      distance: F('Colour distance (CIE76)', 'فرق اللون (CIE76)'),
      same: F('Same colour', 'نفس اللون'),
      close: F('Close enough to swap', 'قريب بما يكفي للتبديل'),
      far: F('Clearly different', 'مختلف بوضوح'),
      bad: F('Use two hex colours like #3366cc #2f63c9', 'استخدم لونين مثل #3366cc #2f63c9'),
    },
    run(text, o, ctx) {
      const parts = String(text).trim().split(/[\s,]+/).filter(Boolean);
      if (parts.length !== 2) throw new Error(ctx.s('bad'));
      const a = hexToRgb(parts[0]), b = hexToRgb(parts[1]);
      if (!a || !b) throw new Error(ctx.s('bad'));
      const la = rgbToLab(a), lb = rgbToLab(b);
      const d = Math.sqrt((la.L - lb.L) ** 2 + (la.a - lb.a) ** 2 + (la.b - lb.b) ** 2);
      const verdict = d < 0.01 ? ctx.s('same') : d < 2.3 ? ctx.s('close') : ctx.s('far');
      return out(`${r2(d)}`, verdict, { name: 'delta-e.txt', kv: [[ctx.s('distance'), String(r2(d))]] });
    },
  }),

  'nearest-web-colour': textTool({
    input: { rows: 2, placeholder: '#3366cc' },
    strings: {
      label: F('A hex colour', 'لون بصيغة hex'),
      nearest: F('Nearest web-safe colour', 'أقرب لون آمن للويب'),
      distance: F('Distance', 'المسافة'),
      bad: F('Use a hex colour like #3366cc', 'استخدم لوناً مثل #3366cc'),
    },
    run(text, o, ctx) {
      const rgb = hexToRgb(text);
      if (!rgb) throw new Error(ctx.s('bad'));
      const step = (v) => Math.round(clamp(v, 0, 255) / 51) * 51;
      const near = { r: step(rgb.r), g: step(rgb.g), b: step(rgb.b) };
      const d = Math.sqrt((rgb.r - near.r) ** 2 + (rgb.g - near.g) ** 2 + (rgb.b - near.b) ** 2);
      const hex = toHex(near);
      return out(hex, ctx.s('nearest'), { name: 'web-safe.txt', kv: [[ctx.s('nearest'), hex], [ctx.s('distance'), String(r2(d))]] });
    },
  }),

  'hex-expand': textTool({
    input: { rows: 2, placeholder: '#abc' },
    strings: {
      label: F('A short hex colour', 'لون hex مختصر'),
      full: F('Full hex', 'hex كامل'),
      rgba: F('With alpha', 'مع الشفافية'),
      bad: F('Use #abc or #abcd', 'استخدم #abc أو #abcd'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim().replace(/^#/, '');
      if (!/^[0-9a-f]{3,4}$/i.test(raw)) throw new Error(ctx.s('bad'));
      const full = '#' + raw.split('').map((c) => c + c).join('');
      const rgba = raw.length === 4
        ? `rgba(${parseInt(raw[0] + raw[0], 16)}, ${parseInt(raw[1] + raw[1], 16)}, ${parseInt(raw[2] + raw[2], 16)}, ${r2(parseInt(raw[3] + raw[3], 16) / 255)})`
        : `rgb(${parseInt(raw[0] + raw[0], 16)}, ${parseInt(raw[1] + raw[1], 16)}, ${parseInt(raw[2] + raw[2], 16)})`;
      return out(full, ctx.s('full'), { name: 'colour.txt', kv: [[ctx.s('full'), full], [ctx.s('rgba'), rgba]] });
    },
  }),
};

export default tools;
