/* tools/text/numerals.mjs — Roman numerals, both directions. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const TABLE = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];
const VAL = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function toRoman(n) {
  let rest = n;
  let out = '';
  for (const [v, s] of TABLE) while (rest >= v) { out += s; rest -= v; }
  return out;
}

function fromRoman(str) {
  const s = str.toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return null;
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = VAL[s[i]];
    const next = VAL[s[i + 1]] || 0;
    total += v < next ? -v : v;
  }
  return total;
}

export const tools = {
  'roman-numerals': {
    strings: {
      label: F('A number, or a Roman numeral', 'عدد، أو رقم روماني'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Use 1 to 3999, or a Roman numeral made of I V X L C D M', 'استخدم 1 إلى 3999، أو رقماً رومانياً من I V X L C D M'),
      check: F('Converted back', 'بالعكس'),
      value: F('Value', 'القيمة'),
      input: F('You typed', 'أدخلت'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '1987 or MCMLXXXVII', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim();
          if (!raw) throw new Error(ctx.s('bad'));
          let result;
          let check;
          if (/^\d+$/.test(raw)) {
            const n = Number(raw);
            if (n < 1 || n > 3999) throw new Error(ctx.s('bad'));
            result = toRoman(n);
            check = String(fromRoman(result));
          } else {
            const n = fromRoman(raw);
            if (!n || n < 1 || n > 3999 || toRoman(n) !== raw.toUpperCase()) throw new Error(ctx.s('bad'));
            result = String(n);
            check = toRoman(n);
          }
          return {
            text: result,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(result, 'text/plain;charset=utf-8'), name: 'roman-numerals.txt' }],
            kv: [
              [ctx.s('input'), raw],
              [ctx.s('value'), result],
              [ctx.s('check'), check],
            ],
          };
        },
      });
    },
  },
};

export default tools;
