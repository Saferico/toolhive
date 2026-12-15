/* tools/colour/blind.mjs — how a colour looks with colour vision deficiency. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const MATRICES = {
  protanopia: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
  deuteranopia: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
  tritanopia: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
};

const parse = (hex) => {
  const m = String(hex).trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

export function simulate(rgb, kind) {
  const m = MATRICES[kind] || MATRICES.deuteranopia;
  return m.map((row) => row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]);
}

export const tools = {
  'colour-blind-simulate': {
    strings: {
      label: F('A colour, like #cc3333', 'لون مثل #cc3333'),
      run: F('Simulate it', 'حاكِه'),
      done: F('{n} simulations', '{n} محاكاة'),
      bad: F('Enter a hex colour like #cc3333', 'أدخل لوناً ست عشرياً مثل #cc3333'),
      original: F('Original', 'الأصلي'),
      protanopia: F('Protanopia (red-blind)', 'عمى الأحمر'),
      deuteranopia: F('Deuteranopia (green-blind)', 'عمى الأخضر'),
      tritanopia: F('Tritanopia (blue-blind)', 'عمى الأزرق'),
      count: F('Simulations', 'المحاكاة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '#cc3333', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const rgb = parse(text);
          if (!rgb) throw new Error(ctx.s('bad'));
          const rows = Object.keys(MATRICES).map((k) => [ctx.s(k), toHex(simulate(rgb, k))]);
          const lines = [[ctx.s('original'), toHex(rgb)], ...rows].map(([k, v]) => `${k}: ${v}`).join('\n');
          return {
            text: lines,
            note: ctx.s('done', { n: rows.length }),
            downloads: [{ blob: blobFromText(lines + '\n', 'text/plain;charset=utf-8'), name: 'colour-blind.txt' }],
            kv: [
              [ctx.s('original'), toHex(rgb)],
              ...rows,
              [ctx.s('count'), String(rows.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
