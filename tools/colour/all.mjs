/* tools/colour/all.mjs — one colour in every notation. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { parseHex } from './mix.mjs';

const F = (en, ar) => ({ en, ar });

const r2 = (n) => Math.round(n);

export function formats(rgb) {
  const [r, g, b] = rgb;
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  if (h < 0) h += 360;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const v = max;
  const sv = max === 0 ? 0 : d / max;
  const k = 1 - max;
  const c = max === 0 ? 0 : (1 - rn - k) / (1 - k);
  const m = max === 0 ? 0 : (1 - gn - k) / (1 - k);
  const y = max === 0 ? 0 : (1 - bn - k) / (1 - k);
  const pct = (n) => `${r2(n * 100)}%`;
  return {
    hex: `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${r2(h)}, ${pct(s)}, ${pct(l)})`,
    hsv: `hsv(${r2(h)}, ${pct(sv)}, ${pct(v)})`,
    cmyk: `cmyk(${pct(c)}, ${pct(m)}, ${pct(y)}, ${pct(k)})`,
  };
}

export const tools = {
  'colour-all': {
    strings: {
      label: F('A hex colour', 'لون سداسي'),
      run: F('Show every format', 'اعرض كل الصيغ'),
      done: F('Converted', 'تم التحويل'),
      hex: F('Hex', 'سداسي'),
      rgb: F('RGB', 'RGB'),
      hsl: F('HSL', 'HSL'),
      hsv: F('HSV', 'HSV'),
      cmyk: F('CMYK', 'CMYK'),
      bad: F('Use a hex colour like #3366cc', 'استخدم لوناً سداسياً مثل #3366cc'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '#3366cc', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const rgb = parseHex(text.trim());
          if (!rgb) throw new Error(ctx.s('bad'));
          const f = formats(rgb);
          const body = [f.hex, f.rgb, f.hsl, f.hsv, f.cmyk].join('\n');
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'colour-formats.txt' }],
            kv: [
              [ctx.s('hex'), f.hex],
              [ctx.s('rgb'), f.rgb],
              [ctx.s('hsl'), f.hsl],
              [ctx.s('hsv'), f.hsv],
              [ctx.s('cmyk'), f.cmyk],
            ],
          };
        },
      });
    },
  },
};

export default tools;
