/* tools/colour/palette2.mjs — schemes, scales and the small conversions around a colour. */
import { textTool, out, F } from '../_kit.mjs';

const NAMED = {
  black: '#000000', white: '#ffffff', red: '#ff0000', lime: '#00ff00', blue: '#0000ff', yellow: '#ffff00',
  cyan: '#00ffff', magenta: '#ff00ff', silver: '#c0c0c0', gray: '#808080', grey: '#808080', maroon: '#800000',
  olive: '#808000', green: '#008000', purple: '#800080', teal: '#008080', navy: '#000080', orange: '#ffa500',
  pink: '#ffc0cb', brown: '#a52a2a', gold: '#ffd700', indigo: '#4b0082', violet: '#ee82ee', salmon: '#fa8072',
  tomato: '#ff6347', coral: '#ff7f50', crimson: '#dc143c', khaki: '#f0e68c', beige: '#f5f5dc', ivory: '#fffff0',
  lavender: '#e6e6fa', turquoise: '#40e0d0', skyblue: '#87ceeb', steelblue: '#4682b4', slategray: '#708090',
  darkgreen: '#006400', darkblue: '#00008b', darkred: '#8b0000', lightgray: '#d3d3d3', lightgrey: '#d3d3d3',
};

const r2 = (n) => Math.round(n * 100) / 100;

export function parseColour(input) {
  let s = String(input || '').trim().toLowerCase();
  if (NAMED[s]) s = NAMED[s];
  if (s.startsWith('#')) s = s.slice(1);
  if (/^[0-9a-f]{3}$/.test(s)) s = s.split('').map((c) => c + c).join('');
  if (/^[0-9a-f]{4}$/.test(s)) s = s.split('').map((c) => c + c).join('');
  if (/^[0-9a-f]{6}$/.test(s)) return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16), a: 1 };
  if (/^[0-9a-f]{8}$/.test(s)) return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16), a: parseInt(s.slice(6, 8), 16) / 255 };
  const rgb = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (rgb) {
    const a = rgb[4] === undefined ? 1 : (rgb[4].endsWith('%') ? Number(rgb[4].slice(0, -1)) / 100 : Number(rgb[4]));
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a };
  }
  const hsl = s.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (hsl) {
    const h = Number(hsl[1]) / 360, sat = Number(hsl[2]) / 100, l = Number(hsl[3]) / 100;
    const a = hsl[4] === undefined ? 1 : (hsl[4].endsWith('%') ? Number(hsl[4].slice(0, -1)) / 100 : Number(hsl[4]));
    return { ...fromHsl(h * 360, sat, l), a };
  }
  return null;
}

export const toHex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export function fromHsl(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  const seg = Math.floor(hue / 60) % 6;
  const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][seg];
  return { r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255, a: 1 };
}

export function toHsl({ r, g, b }) {
  const R = r / 255, G = g / 255, B = b / 255;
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
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const luminance = ({ r, g, b }) => {
  const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

const need = (text, ctx) => {
  const c = parseColour(text);
  if (!c) throw new Error(ctx.s('bad'));
  return c;
};

export const tools = {
  'colour-scheme': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      kind: F('Scheme', 'نوع المخطط'),
      analogous: F('Analogous', 'متجاور'),
      complementary: F('Complementary', 'متكامل'),
      triadic: F('Triadic', 'ثلاثي'),
      tetradic: F('Tetradic', 'رباعي'),
      split: F('Split complementary', 'متكامل منقسم'),
      base: F('Base', 'الأساس'),
      bad: F('Use a colour like #0f766e or rgb(15 118 110)', 'استخدم لوناً مثل #0f766e أو rgb(15 118 110)'),
    },
    options: [{
      name: 'kind', type: 'select', value: 'analogous', label: F('Scheme', 'نوع المخطط'),
      options: [
        { value: 'analogous', label: F('Analogous', 'متجاور') },
        { value: 'complementary', label: F('Complementary', 'متكامل') },
        { value: 'triadic', label: F('Triadic', 'ثلاثي') },
        { value: 'tetradic', label: F('Tetradic', 'رباعي') },
        { value: 'split', label: F('Split complementary', 'متكامل منقسم') },
      ],
    }],
    run(text, o, ctx) {
      const c = need(text, ctx);
      const { h, s, l } = toHsl(c);
      const shifts = { analogous: [-30, 0, 30], complementary: [0, 180], triadic: [0, 120, 240], tetradic: [0, 90, 180, 270], split: [0, 150, 210] }[o.kind || 'analogous'];
      const list = shifts.map((d) => ({ hex: toHex(fromHsl(h + d, s / 100, l / 100)), deg: d }));
      const body = list.map((x) => `${x.hex}  ${x.deg >= 0 ? '+' : ''}${x.deg}`).join('\n');
      return out(body, ctx.s('base'), { name: 'scheme.txt', kv: list.map((x) => [`${x.deg}`, x.hex]) });
    },
  }),

  'colour-accessible-text': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('Background colour', 'لون الخلفية'),
      best: F('Best text colour', 'أفضل لون للنص'),
      ratio: F('Contrast ratio', 'نسبة التباين'),
      white: F('With white text', 'مع نص أبيض'),
      black: F('With black text', 'مع نص أسود'),
      aa: F('Passes AA for normal text', 'يجتاز AA للنص العادي'),
      yes: F('Yes', 'نعم'),
      no: F('No', 'لا'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    run(text, o, ctx) {
      const c = need(text, ctx);
      const lum = luminance(c);
      const ratioWhite = 1.05 / (lum + 0.05);
      const ratioBlack = (lum + 0.05) / 0.05;
      const useWhite = ratioWhite >= ratioBlack;
      const best = useWhite ? '#ffffff' : '#000000';
      const ratio = Math.max(ratioWhite, ratioBlack);
      return out(best, ratio >= 4.5 ? ctx.s('yes') : ctx.s('no'), {
        name: 'text-colour.txt',
        kv: [[ctx.s('best'), best], [ctx.s('ratio'), r2(ratio).toString()], [ctx.s('white'), r2(ratioWhite).toString()], [ctx.s('black'), r2(ratioBlack).toString()], [ctx.s('aa'), ratio >= 4.5 ? ctx.s('yes') : ctx.s('no')]],
      });
    },
  }),

  'colour-tints': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      steps: F('How many steps', 'كم خطوة'),
      tints: F('Tints toward white', 'درجات نحو الأبيض'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
      range: F('Use between 2 and 20 steps', 'استخدم من 2 إلى 20 خطوة'),
    },
    options: [{ name: 'steps', type: 'number', value: '5', min: '2', max: '20', label: F('How many steps', 'كم خطوة') }],
    run(text, o, ctx) {
      const c = need(text, ctx);
      const n = Math.min(20, Math.max(2, Number(o.steps || 5)));
      const list = [];
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1);
        list.push(toHex({ r: c.r + (255 - c.r) * t, g: c.g + (255 - c.g) * t, b: c.b + (255 - c.b) * t }));
      }
      return out(list.join('\n'), ctx.s('tints', { n: list.length }), { name: 'tints.txt', kv: [[ctx.s('tints'), String(list.length)]] });
    },
  }),

  'colour-to-array': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      array: F('Array', 'مصفوفة'),
      object: F('Object', 'كائن'),
      floats: F('Floats 0 to 1', 'كسور من 0 إلى 1'),
      css: F('CSS', 'CSS'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    run(text, o, ctx) {
      const c = need(text, ctx);
      const arr = [Math.round(c.r), Math.round(c.g), Math.round(c.b)];
      const floats = [r2(c.r / 255), r2(c.g / 255), r2(c.b / 255)];
      return out(`[${arr.join(', ')}]`, ctx.s('array'), {
        name: 'colour.txt',
        kv: [[ctx.s('array'), `[${arr.join(', ')}]`], [ctx.s('object'), `{ r: ${arr[0]}, g: ${arr[1]}, b: ${arr[2]} }`], [ctx.s('floats'), `[${floats.join(', ')}]`], [ctx.s('css'), toHex(c)]],
      });
    },
  }),

  'colour-alpha-blend': textTool({
    input: { rows: 4, placeholder: '#000000 0.5\n#ffffff' },
    strings: {
      label: F('A colour with an optional alpha, then the background', 'لون مع شفافية اختيارية ثم الخلفية'),
      result: F('Blended colour', 'اللون بعد المزج'),
      alpha: F('Alpha used', 'الشفافية المستخدمة'),
      bad: F('Write the colour and the background, like #000000 0.5 then #ffffff', 'اكتب اللون والخلفية، مثل #000000 0.5 ثم #ffffff'),
    },
    run(text, o, ctx) {
      const parts = String(text).trim().split(/\s+/);
      const fg = parseColour(parts[0]);
      let alpha = fg ? fg.a : 1;
      let bgText = parts[1];
      if (parts[1] && /^[\d.]+$/.test(parts[1])) { alpha = Number(parts[1]); bgText = parts[2]; }
      const bg = parseColour(bgText || '#ffffff');
      if (!fg || !bg) throw new Error(ctx.s('bad'));
      const mix = { r: fg.r * alpha + bg.r * (1 - alpha), g: fg.g * alpha + bg.g * (1 - alpha), b: fg.b * alpha + bg.b * (1 - alpha) };
      const hex = toHex(mix);
      return out(hex, ctx.s('result'), { name: 'blend.txt', kv: [[ctx.s('result'), hex], [ctx.s('alpha'), r2(alpha).toString()]] });
    },
  }),

  'colour-grayscale-hex': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      grey: F('Grey version', 'النسخة الرمادية'),
      luminance: F('Luminance', 'الإضاءة'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    run(text, o, ctx) {
      const c = need(text, ctx);
      const y = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
      const hex = toHex({ r: y, g: y, b: y });
      return out(hex, ctx.s('grey'), { name: 'grey.txt', kv: [[ctx.s('grey'), hex], [ctx.s('luminance'), String(Math.round(y))]] });
    },
  }),

  'colour-with-alpha': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      alpha: F('Alpha percent', 'نسبة الشفافية'),
      hex8: F('Eight digit hex', 'hex بثمانية أرقام'),
      rgba: F('rgba()', 'rgba()'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    options: [{ name: 'alpha', type: 'number', value: '50', min: '0', max: '100', label: F('Alpha percent', 'نسبة الشفافية') }],
    run(text, o, ctx) {
      const c = need(text, ctx);
      const a = Math.min(100, Math.max(0, Number(o.alpha ?? 50))) / 100;
      const hex8 = toHex(c) + Math.round(a * 255).toString(16).padStart(2, '0');
      const rgba = `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${r2(a)})`;
      return out(hex8, ctx.s('hex8'), { name: 'colour.txt', kv: [[ctx.s('hex8'), hex8], [ctx.s('rgba'), rgba]] });
    },
  }),

  'css-colour-parse': textTool({
    input: { rows: 4, placeholder: 'rgb(15 118 110) or hsl(174 77% 26%) or teal' },
    strings: {
      label: F('Any CSS colour', 'أي لون CSS'),
      hex: F('Hex', 'hex'),
      rgb: F('RGB', 'RGB'),
      hsl: F('HSL', 'HSL'),
      alpha: F('Alpha', 'الشفافية'),
      bad: F('That is not a colour this tool knows', 'هذا ليس لوناً يعرفه هذا الأداة'),
    },
    run(text, o, ctx) {
      const c = need(text, ctx);
      const hsl = toHsl(c);
      return out(toHex(c), ctx.s('hex'), {
        name: 'colour.txt',
        kv: [[ctx.s('hex'), toHex(c)], [ctx.s('rgb'), `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`], [ctx.s('hsl'), `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)`], [ctx.s('alpha'), r2(c.a).toString()]],
      });
    },
  }),

  'colour-scale': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      steps: F('How many steps', 'كم خطوة'),
      scale: F('Lightness scale', 'تدرج الإضاءة'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
      range: F('Use between 3 and 15 steps', 'استخدم من 3 إلى 15 خطوة'),
    },
    options: [{ name: 'steps', type: 'number', value: '9', min: '3', max: '15', label: F('How many steps', 'كم خطوة') }],
    run(text, o, ctx) {
      const c = need(text, ctx);
      const n = Math.min(15, Math.max(3, Number(o.steps || 9)));
      const { h, s } = toHsl(c);
      const list = [];
      for (let i = 0; i < n; i++) {
        const l = 0.95 - (i / (n - 1)) * 0.85;
        list.push(`${100 + i * 100}  ${toHex(fromHsl(h, s / 100, l))}`);
      }
      return out(list.join('\n'), ctx.s('scale', { n }), { name: 'scale.txt', kv: [[ctx.s('scale'), String(n)]] });
    },
  }),

  'colour-saturate': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      amount: F('Saturation change in percent', 'تغيير التشبع بالنسبة'),
      result: F('Result', 'النتيجة'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    options: [{ name: 'amount', type: 'number', value: '20', min: '-100', max: '100', label: F('Saturation change', 'تغيير التشبع') }],
    run(text, o, ctx) {
      const c = need(text, ctx);
      const { h, s, l } = toHsl(c);
      const ns = Math.min(100, Math.max(0, s + Number(o.amount || 0))) / 100;
      const hex = toHex(fromHsl(h, ns, l / 100));
      return out(hex, ctx.s('result'), { name: 'colour.txt', kv: [[ctx.s('result'), hex], [ctx.s('amount'), `${s}% to ${Math.round(ns * 100)}%`]] });
    },
  }),

  'colour-hue-shift': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      degrees: F('Hue shift in degrees', 'إزاحة اللون بالدرجات'),
      result: F('Result', 'النتيجة'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    options: [{ name: 'degrees', type: 'number', value: '45', min: '-360', max: '360', label: F('Hue shift', 'إزاحة اللون') }],
    run(text, o, ctx) {
      const c = need(text, ctx);
      const { h, s, l } = toHsl(c);
      const hex = toHex(fromHsl(h + Number(o.degrees || 0), s / 100, l / 100));
      return out(hex, ctx.s('result'), { name: 'colour.txt', kv: [[ctx.s('result'), hex], [ctx.s('degrees'), String(Number(o.degrees || 0))]] });
    },
  }),

  'colour-contrast-pairs': textTool({
    input: { rows: 6, placeholder: '#0f766e\n#ffffff\n#111827\n#f3f4f6' },
    strings: {
      label: F('One colour per line', 'لون في كل سطر'),
      level: F('Minimum ratio', 'أدنى نسبة'),
      pairs: F('Pairs that pass', 'الأزواج الناجحة'),
      checked: F('Pairs checked', 'الأزواج المفحوصة'),
      none: F('No pair reaches that ratio', 'لا زوج يصل إلى هذه النسبة'),
      bad: F('Use colours like #0f766e, one per line', 'استخدم ألواناً مثل #0f766e، سطراً لكل لون'),
      few: F('Give me at least two colours', 'أعطني لونين على الأقل'),
    },
    options: [{
      name: 'level', type: 'select', value: '4.5', label: F('Minimum ratio', 'أدنى نسبة'),
      options: [{ value: '3', label: '3:1 (AA large)' }, { value: '4.5', label: '4.5:1 (AA)' }, { value: '7', label: '7:1 (AAA)' }],
    }],
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const list = rows.map((r) => { const c = parseColour(r); if (!c) throw new Error(ctx.s('bad')); return { hex: toHex(c), lum: luminance(c) }; });
      if (list.length < 2) throw new Error(ctx.s('few'));
      const min = Number(o.level || 4.5);
      const pairs = [];
      let checked = 0;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          checked++;
          const a = list[i].lum, b = list[j].lum;
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          if (ratio >= min) pairs.push(`${list[i].hex} on ${list[j].hex}  ${r2(ratio)}`);
        }
      }
      return out(pairs.length ? pairs.join('\n') : ctx.s('none'), ctx.s('pairs', { n: pairs.length }), {
        name: 'pairs.txt', kv: [[ctx.s('pairs'), String(pairs.length)], [ctx.s('checked'), String(checked)]],
      });
    },
  }),

  'colour-hex-to-hsl-css': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      css: F('hsl()', 'hsl()'),
      hue: F('Hue', 'درجة اللون'),
      saturation: F('Saturation', 'التشبع'),
      lightness: F('Lightness', 'الإضاءة'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    run(text, o, ctx) {
      const c = need(text, ctx);
      const { h, s, l } = toHsl(c);
      const css = `hsl(${h} ${s}% ${l}%)`;
      return out(css, ctx.s('css'), {
        name: 'hsl.txt', kv: [[ctx.s('css'), css], [ctx.s('hue'), String(h)], [ctx.s('saturation'), `${s}%`], [ctx.s('lightness'), `${l}%`]],
      });
    },
  }),

  'colour-rgb-percent': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      percent: F('Percent RGB', 'RGB بالنسبة'),
      floats: F('Floats', 'كسور'),
      rgb: F('RGB', 'RGB'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    run(text, o, ctx) {
      const c = need(text, ctx);
      const pct = [c.r, c.g, c.b].map((v) => `${Math.round((v / 255) * 100)}%`).join(' ');
      const floats = [r2(c.r / 255), r2(c.g / 255), r2(c.b / 255)].join(' ');
      return out(`rgb(${pct})`, ctx.s('percent'), {
        name: 'rgb.txt', kv: [[ctx.s('percent'), `rgb(${pct})`], [ctx.s('floats'), floats], [ctx.s('rgb'), `rgb(${Math.round(c.r)} ${Math.round(c.g)} ${Math.round(c.b)})`]],
      });
    },
  }),

  'colour-contrast-ratios': textTool({
    input: { rows: 2, placeholder: '#0f766e' },
    strings: {
      label: F('A colour', 'لون'),
      lum: F('Relative luminance', 'الإضاءة النسبية'),
      white: F('Against white', 'مقابل الأبيض'),
      black: F('Against black', 'مقابل الأسود'),
      bad: F('Use a colour like #0f766e', 'استخدم لوناً مثل #0f766e'),
    },
    run(text, o, ctx) {
      const c = need(text, ctx);
      const lum = luminance(c);
      return out(r2(lum).toString(), ctx.s('lum'), {
        name: 'luminance.txt',
        kv: [[ctx.s('lum'), r2(lum).toString()], [ctx.s('white'), r2(1.05 / (lum + 0.05)).toString()], [ctx.s('black'), r2((lum + 0.05) / 0.05).toString()]],
      });
    },
  }),

  'colour-name-to-hex': textTool({
    input: { rows: 2, placeholder: 'teal' },
    strings: {
      label: F('A CSS colour name', 'اسم لون CSS'),
      hex: F('Hex', 'hex'),
      rgb: F('RGB', 'RGB'),
      bad: F('That name is not in the list of CSS colours', 'هذا الاسم ليس في قائمة ألوان CSS'),
    },
    run(text, o, ctx) {
      const name = String(text).trim().toLowerCase();
      if (!NAMED[name]) throw new Error(ctx.s('bad'));
      const hex = NAMED[name];
      const c = parseColour(hex);
      return out(hex, ctx.s('hex'), { name: 'colour.txt', kv: [[ctx.s('hex'), hex], [ctx.s('rgb'), c ? `rgb(${c.r}, ${c.g}, ${c.b})` : '—']] });
    },
  }),

  'colour-validate': textTool({
    input: { rows: 2, placeholder: '#ABC' },
    strings: {
      label: F('Any colour string', 'أي نص لون'),
      normal: F('Normalised hex', 'hex موحد'),
      alpha: F('Alpha', 'الشفافية'),
      valid: F('A valid colour', 'لون صالح'),
      invalid: F('Not a colour this tool knows', 'ليس لوناً تعرفه الأداة'),
    },
    run(text, o, ctx) {
      const c = parseColour(text);
      if (!c) return out(ctx.s('invalid'), ctx.s('invalid'), { ok: false, kv: [[ctx.s('valid'), ctx.s('invalid')]] });
      return out(toHex(c), ctx.s('valid'), {
        name: 'colour.txt', kv: [[ctx.s('normal'), toHex(c)], [ctx.s('alpha'), r2(c.a).toString()], [ctx.s('valid'), ctx.s('valid')]],
      });
    },
  }),

  'colour-gradient-css': textTool({
    input: { rows: 4, placeholder: '#0f766e\n#f59e0b' },
    strings: {
      label: F('Two colours, one per line', 'لونان، واحد في كل سطر'),
      angle: F('Angle in degrees', 'الزاوية بالدرجات'),
      css: F('CSS', 'CSS'),
      stops: F('Stops', 'المحطات'),
      bad: F('Give me two colours like #0f766e and #f59e0b', 'أعطني لونين مثل #0f766e و#f59e0b'),
    },
    options: [{ name: 'angle', type: 'number', value: '135', min: '0', max: '360', label: F('Angle in degrees', 'الزاوية بالدرجات') }],
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (rows.length < 2) throw new Error(ctx.s('bad'));
      const list = rows.map((r) => { const c = parseColour(r); if (!c) throw new Error(ctx.s('bad')); return toHex(c); });
      const css = `background: linear-gradient(${Number(o.angle || 135)}deg, ${list.join(', ')});`;
      return out(css, ctx.s('css'), { name: 'gradient.css', kv: [[ctx.s('css'), css], [ctx.s('stops'), String(list.length)]] });
    },
  }),
};

export default tools;
