/* tools/maths/algebra.mjs — quadratic roots, and fractions in lowest terms. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

export const tools = {
  'quadratic-solve': {
    strings: {
      label: F('Coefficients a, b, c of ax² + bx + c = 0', 'المعاملات a وb وc في ax² + bx + c = 0'),
      run: F('Solve it', 'حلها'),
      done: F('Discriminant {d}', 'المميز {d}'),
      bad: F('Enter three numbers, and a must not be zero', 'أدخل ثلاثة أرقام، ويجب ألا يكون a صفراً'),
      root1: F('First root', 'الجذر الأول'),
      root2: F('Second root', 'الجذر الثاني'),
      disc: F('Discriminant', 'المميز'),
      kind: F('Roots', 'الجذور'),
      vertex: F('Vertex', 'قمة المنحنى'),
      two: F('two real roots', 'جذران حقيقيان'),
      one: F('one repeated root', 'جذر واحد مكرر'),
      complex: F('complex roots', 'جذور مركبة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '1, -3, 2', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const parts = (text.match(/-?\d+(\.\d+)?/g) || []).map(Number);
          if (parts.length < 3) throw new Error(ctx.s('bad'));
          const [a, b, c] = parts;
          if (!a) throw new Error(ctx.s('bad'));
          const d = b * b - 4 * a * c;
          let body, kind, r1, r2;
          if (d > 0) {
            const s = Math.sqrt(d);
            r1 = round((-b + s) / (2 * a));
            r2 = round((-b - s) / (2 * a));
            kind = ctx.s('two');
            body = `x1 = ${r1}\nx2 = ${r2}`;
          } else if (d === 0) {
            r1 = r2 = round(-b / (2 * a));
            kind = ctx.s('one');
            body = `x = ${r1}`;
          } else {
            const s = Math.sqrt(-d) / (2 * a);
            r1 = `${round(-b / (2 * a))} + ${round(Math.abs(s))}i`;
            r2 = `${round(-b / (2 * a))} - ${round(Math.abs(s))}i`;
            kind = ctx.s('complex');
            body = `x1 = ${r1}\nx2 = ${r2}`;
          }
          return {
            text: body,
            note: ctx.s('done', { d: round(d) }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'roots.txt' }],
            kv: [
              [ctx.s('disc'), String(round(d))],
              [ctx.s('kind'), kind],
              [ctx.s('root1'), String(r1)],
              [ctx.s('root2'), String(r2)],
              [ctx.s('vertex'), `${round(-b / (2 * a))}, ${round(c - (b * b) / (4 * a))}`],
            ],
          };
        },
      });
    },
  },
  'fraction-simplify': {
    strings: {
      label: F('A fraction, like 8/12', 'كسر مثل 8/12'),
      run: F('Simplify', 'اختصر'),
      done: F('Simplified', 'تم الاختصار'),
      bad: F('Write it as a/b with whole numbers, and b must not be zero', 'اكتبه بالصيغة a/b بأعداد صحيحة، ويجب ألا يكون b صفراً'),
      simplified: F('Simplified', 'مختصر'),
      decimal: F('Decimal', 'عشري'),
      mixed: F('Mixed number', 'عدد كسري'),
      percent: F('Percent', 'نسبة مئوية'),
      already: F('Already in lowest terms', 'مختصر بالفعل'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '8/12', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const m = String(text).trim().match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
          if (!m) throw new Error(ctx.s('bad'));
          let a = Number(m[1]), b = Number(m[2]);
          if (!b) throw new Error(ctx.s('bad'));
          const sign = b < 0 ? -1 : 1;
          a *= sign; b *= sign;
          const gcd = (x, y) => (y === 0 ? Math.abs(x) : gcd(y, x % y));
          const g = gcd(a, b) || 1;
          const sa = a / g, sb = b / g;
          const dec = a / b;
          const whole = Math.trunc(sa / sb);
          const rem = Math.abs(sa % sb);
          const mixed = whole !== 0 && rem ? `${whole} ${rem}/${sb}` : `${sa}/${sb}`;
          const body = `${sa}/${sb}`;
          return {
            text: body,
            note: g === 1 ? ctx.s('already') : ctx.s('done'),
            downloads: [{ blob: blobFromText(`${body}\n`, 'text/plain;charset=utf-8'), name: 'fraction.txt' }],
            kv: [
              [ctx.s('simplified'), body],
              [ctx.s('decimal'), String(Math.round(dec * 1e6) / 1e6)],
              [ctx.s('mixed'), mixed],
              [ctx.s('percent'), `${Math.round(dec * 1e4) / 100}%`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
