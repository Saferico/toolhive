/* tools/colour/mix.mjs — blend two colours by a ratio. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function parseHex(v) {
  const s = String(v || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(s)) return s.toLowerCase().split('').map((c) => parseInt(c + c, 16));
  if (/^[0-9a-fA-F]{6}$/.test(s)) return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
  return null;
}

export const toHex = (rgb) => `#${rgb.map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('')}`;

export function mix(a, b, percent) {
  const t = Math.max(0, Math.min(100, percent)) / 100;
  return [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
}

export const tools = {
  'colour-mix': {
    strings: {
      label: F('Two hex colours, one per line', 'لونان سداسيان، كل واحد في سطر'),
      run: F('Mix them', 'امزجهما'),
      done: F('Mixed', 'تم المزج'),
      ratio: F('Share of the second colour', 'نسبة اللون الثاني'),
      result: F('Mixed colour', 'اللون الناتج'),
      red: F('Red', 'الأحمر'),
      green: F('Green', 'الأخضر'),
      blue: F('Blue', 'الأزرق'),
      bad: F('Give two hex colours, like #3366cc', 'أعطِ لونين سداسيين مثل #3366cc'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '#000000\n#ffffff', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'ratio', type: 'number', value: 50, label: ctx.s('ratio'), help: '0 – 100' }],
        run: (text, o) => {
          const parts = text.split(/[\s,]+/).filter(Boolean);
          if (parts.length !== 2) throw new Error(ctx.s('bad'));
          const a = parseHex(parts[0]);
          const b = parseHex(parts[1]);
          if (!a || !b) throw new Error(ctx.s('bad'));
          const pct = Math.max(0, Math.min(100, Math.trunc(Number(o.ratio)) || 0));
          const out = mix(a, b, pct);
          const hexOut = toHex(out);
          const body = `${toHex(a)} + ${toHex(b)} at ${pct}% → ${hexOut}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(hexOut, 'text/plain;charset=utf-8'), name: 'colour-mix.txt' }],
            kv: [
              [ctx.s('result'), hexOut],
              [ctx.s('red'), String(Math.round(out[0]))],
              [ctx.s('green'), String(Math.round(out[1]))],
              [ctx.s('blue'), String(Math.round(out[2]))],
            ],
          };
        },
      });
    },
  },
};

export default tools;
