/* tools/colour/names.mjs — the nearest CSS colour name to any hex value. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const NAMED = {
  black: '000000', silver: 'c0c0c0', gray: '808080', white: 'ffffff', maroon: '800000', red: 'ff0000',
  purple: '800080', fuchsia: 'ff00ff', green: '008000', lime: '00ff00', olive: '808000', yellow: 'ffff00',
  navy: '000080', blue: '0000ff', teal: '008080', aqua: '00ffff', orange: 'ffa500', gold: 'ffd700',
  pink: 'ffc0cb', brown: 'a52a2a', coral: 'ff7f50', crimson: 'dc143c', indigo: '4b0082', violet: 'ee82ee',
  salmon: 'fa8072', tomato: 'ff6347', orchid: 'da70d6', plum: 'dda0dd', khaki: 'f0e68c', beige: 'f5f5dc',
  ivory: 'fffff0', lavender: 'e6e6fa', turquoise: '40e0d0', skyblue: '87ceeb', steelblue: '4682b4',
  royalblue: '4169e1', midnightblue: '191970', seagreen: '2e8b57', forestgreen: '228b22', limegreen: '32cd32',
  darkgreen: '006400', darkred: '8b0000', darkblue: '00008b', darkslategray: '2f4f4f', slategray: '708090',
  lightgray: 'd3d3d3', gainsboro: 'dcdcdc', whitesmoke: 'f5f5f5', snow: 'fffafa', chocolate: 'd2691e',
  peru: 'cd853f', sienna: 'a0522d', tan: 'd2b48c', wheat: 'f5deb3', honeydew: 'f0fff0', mintcream: 'f5fffa',
  azure: 'f0ffff', aliceblue: 'f0f8ff', ghostwhite: 'f8f8ff', seashell: 'fff5ee', linen: 'faf0e6',
  antiquewhite: 'faebd7', bisque: 'ffe4c4', peachpuff: 'ffdab9', mistyrose: 'ffe4e1', thistle: 'd8bfd8',
};

export const tools = {
  'colour-name': {
    strings: {
      label: F('A hex colour', 'لون سداسي'),
      run: F('Name it', 'اعرف اسمه'),
      done: F('Nearest name: {n}', 'أقرب اسم: {n}'),
      bad: F('Use a hex colour like #3366cc or #36c', 'استخدم لوناً سداسياً مثل #3366cc أو #36c'),
      nearest: F('Nearest name', 'أقرب اسم'),
      exact: F('Exact match', 'تطابق تام'),
      distance: F('Distance', 'المسافة'),
      input: F('Your colour', 'لونك'),
      yes: F('Yes', 'نعم'),
      no: F('No, it is a near match', 'لا، إنه قريب فقط'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '#3366cc', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          let raw = text.trim().toLowerCase();
          if (/^#?[0-9a-f]{3}$/.test(raw)) raw = '#' + raw.replace('#', '').split('').map((c) => c + c).join('');
          if (!/^#[0-9a-f]{6}$/.test(raw)) throw new Error(ctx.s('bad'));
          const rgb = [1, 3, 5].map((i) => parseInt(raw.slice(i, i + 2), 16));
          let best = null;
          let bestD = Infinity;
          for (const [name, hex] of Object.entries(NAMED)) {
            const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
            const d = Math.sqrt((c[0] - rgb[0]) ** 2 + (c[1] - rgb[1]) ** 2 + (c[2] - rgb[2]) ** 2);
            if (d < bestD) { bestD = d; best = { name, hex: '#' + hex }; }
          }
          const exact = bestD === 0;
          const body = `${raw} → ${best.name} (${best.hex})`;
          return {
            text: body,
            note: ctx.s('done', { n: best.name }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'colour-name.txt' }],
            kv: [
              [ctx.s('nearest'), `${best.name} ${best.hex}`],
              [ctx.s('exact'), exact ? ctx.s('yes') : ctx.s('no')],
              [ctx.s('distance'), bestD.toFixed(1)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
