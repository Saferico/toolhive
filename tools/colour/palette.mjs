/* tools/colour/palette.mjs — colour harmonies from one colour. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function hexToHsl(hex) {
  const m = String(hex).trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) throw new Error('BAD_HEX');
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToHex(h, s, l) {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const hue = (p, q, t) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  let r, g, b;
  if (ss === 0) { r = g = b = ll; }
  else {
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    r = hue(p, q, hh + 1 / 3);
    g = hue(p, q, hh);
    b = hue(p, q, hh - 1 / 3);
  }
  const to = (v) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

export const tools = {
  'colour-palette': {
    strings: {
      label: F('A colour, like #3366cc', 'لون مثل #3366cc'),
      run: F('Build palettes', 'أنشئ لوحات'),
      done: F('{n} colours', '{n} لوناً'),
      bad: F('Enter a hex colour like #3366cc', 'أدخل لوناً ست عشرياً مثل #3366cc'),
      complementary: F('Complementary', 'متكامل'),
      analogous: F('Analogous', 'متجاور'),
      triadic: F('Triadic', 'ثلاثي'),
      tetradic: F('Tetradic', 'رباعي'),
      shades: F('Tints and shades', 'تدرجات'),
      base: F('Base', 'الأساس'),
      count: F('Colours', 'الألوان'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '#3366cc', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          let hsl;
          try { hsl = hexToHsl(text); } catch { throw new Error(ctx.s('bad')); }
          const at = (dh, ds = 0, dl = 0) => hslToHex(hsl.h + dh, hsl.s + ds, hsl.l + dl);
          const groups = [
            [ctx.s('complementary'), [at(180)]],
            [ctx.s('analogous'), [at(-30), at(30)]],
            [ctx.s('triadic'), [at(120), at(240)]],
            [ctx.s('tetradic'), [at(90), at(180), at(270)]],
            [ctx.s('shades'), [at(0, 0, 20), at(0, 0, -20)]],
          ];
          const lines = groups.map(([name, list]) => `${name}: ${list.join(' ')}`).join('\n');
          const total = groups.reduce((n, [, list]) => n + list.length, 0);
          return {
            text: lines,
            note: ctx.s('done', { n: total }),
            downloads: [{ blob: blobFromText(lines + '\n', 'text/plain;charset=utf-8'), name: 'palette.txt' }],
            kv: [
              [ctx.s('base'), hslToHex(hsl.h, hsl.s, hsl.l)],
              [ctx.s('complementary'), groups[0][1][0]],
              [ctx.s('triadic'), groups[2][1].join(' ')],
              [ctx.s('count'), String(total)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
