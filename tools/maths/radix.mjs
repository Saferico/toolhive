/* tools/maths/numbers.mjs — base conversion and gcd/lcm. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const BASES = { 2: 'Binary', 8: 'Octal', 10: 'Decimal', 16: 'Hexadecimal' };
const NAMES_AR = { 2: 'ثنائي', 8: 'ثماني', 10: 'عشري', 16: 'ست عشري' };

export const tools = {
  'base-convert': {
    strings: {
      label: F('A number', 'عدد'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('That is not a valid number in the base you chose', 'هذا ليس عدداً صالحاً في الأساس المختار'),
      from: F('From base', 'من الأساس'),
      binary: F('Binary', 'ثنائي'),
      octal: F('Octal', 'ثماني'),
      decimal: F('Decimal', 'عشري'),
      hex: F('Hexadecimal', 'ست عشري'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '255 or ff or 11111111', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'from', type: 'select', value: '10', label: ctx.s('from'), options: [2, 8, 10, 16].map((b) => ({
            value: String(b), label: `${b} — ${ctx.lang === 'ar' ? NAMES_AR[b] : BASES[b]}`,
          })) },
        ],
        run: (text, o) => {
          const base = [2, 8, 10, 16].map(String).includes(String(o.from)) ? Number(o.from) : 10;
          const raw = text.trim().replace(/^0[bxo]/i, '').replace(/[\s_]/g, '').toLowerCase();
          const digits = base === 16 ? /^[0-9a-f]+$/ : base === 2 ? /^[01]+$/ : base === 8 ? /^[0-7]+$/ : /^[0-9]+$/;
          if (!raw || !digits.test(raw)) throw new Error(ctx.s('bad'));
          const n = parseInt(raw, base);
          const out = {
            bin: n.toString(2),
            oct: n.toString(8),
            dec: n.toString(10),
            hex: n.toString(16),
          };
          const body = [
            `${ctx.s('binary')}: ${out.bin}`,
            `${ctx.s('octal')}: ${out.oct}`,
            `${ctx.s('decimal')}: ${out.dec}`,
            `${ctx.s('hex')}: ${out.hex}`,
          ].join('\n');
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'base-convert.txt' }],
            kv: [
              [ctx.s('decimal'), out.dec],
              [ctx.s('hex'), out.hex],
              [ctx.s('binary'), out.bin.length > 40 ? `${out.bin.slice(0, 40)}…` : out.bin],
            ],
          };
        },
      });
    },
  },

  'gcd-lcm': {
    strings: {
      label: F('Two whole numbers, one per line or separated by a comma', 'عددان صحيحان، كل منهما في سطر أو يفصلهما فاصلة'),
      run: F('Work them out', 'احسب'),
      done: F('Done', 'تم'),
      bad: F('Give two whole numbers', 'أعطِ عددين صحيحين'),
      gcd: F('Greatest common divisor', 'القاسم المشترك الأكبر'),
      lcm: F('Least common multiple', 'المضاعف المشترك الأصغر'),
      both: F('Pair', 'الزوج'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '12, 18', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const nums = text.split(/[^0-9-]+/).filter(Boolean).map(Number);
          if (nums.length !== 2 || nums.some((n) => !Number.isInteger(n) || n === 0)) throw new Error(ctx.s('bad'));
          const [a0, b0] = nums.map(Math.abs);
          const gcd = (a, b) => (b ? gcd(b, a % b) : a);
          const g = gcd(a0, b0);
          const l = (a0 / g) * b0;
          const body = `${ctx.s('gcd')}: ${g}\n${ctx.s('lcm')}: ${l}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'gcd-lcm.txt' }],
            kv: [
              [ctx.s('both'), `${a0}, ${b0}`],
              [ctx.s('gcd'), String(g)],
              [ctx.s('lcm'), String(l)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
