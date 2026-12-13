/* tools/colour/shades.mjs — tints and shades of one colour. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export const tools = {
  'colour-shades': {
    strings: {
      label: F('A colour, like #3366cc', 'لون مثل #3366cc'),
      run: F('Make the ramp', 'أنشئ التدرج'),
      done: F('Made {n} colours', 'أُنشئ {n} لوناً'),
      bad: F('Use a hex colour like #3366cc or #36c', 'استخدم لوناً سداسياً مثل #3366cc أو #36c'),
      base: F('Base', 'الأساس'),
      lightest: F('Lightest tint', 'أفتح درجة'),
      darkest: F('Darkest shade', 'أغمق درجة'),
      steps: F('Steps each way', 'خطوات في كل اتجاه'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '#3366cc', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'steps', type: 'number', value: 5, label: ctx.s('steps'), help: '1 – 10' },
        ],
        run: (text, o) => {
          let raw = text.trim().toLowerCase();
          if (/^#?[0-9a-f]{3}$/.test(raw)) raw = '#' + raw.replace('#', '').split('').map((c) => c + c).join('');
          if (!/^#[0-9a-f]{6}$/.test(raw)) throw new Error(ctx.s('bad'));
          const steps = Math.min(10, Math.max(1, Math.trunc(Number(o.steps)) || 5));
          const base = hex2rgb(raw);
          const rows = [];
          for (let i = steps; i >= 1; i--) {
            const t = i / (steps + 1);
            rows.push({ pct: -Math.round(t * 100), rgb: base.map((v) => v + (255 - v) * t) });
          }
          rows.push({ pct: 0, rgb: base });
          for (let i = 1; i <= steps; i++) {
            const t = i / (steps + 1);
            rows.push({ pct: Math.round(t * 100), rgb: base.map((v) => v * (1 - t)) });
          }
          const body = rows.map((r) => `${rgb2hex(r.rgb)}\t${r.pct === 0 ? '0%' : r.pct < 0 ? `+${-r.pct}% white` : `-${r.pct}% black`}`).join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: rows.length }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: `shades-${raw.slice(1)}.txt` }],
            kv: [
              [ctx.s('base'), rgb2hex(base)],
              [ctx.s('lightest'), rgb2hex(rows[0].rgb)],
              [ctx.s('darkest'), rgb2hex(rows[rows.length - 1].rgb)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
