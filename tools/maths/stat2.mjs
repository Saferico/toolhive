/* tools/maths/stat2.mjs — numbers as a set: percentiles, counts, powers, angles, rounding. */
import { textTool, out, F } from '../_kit.mjs';

const nums = (t) => String(t).split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean).map(Number);

function needNumbers(text, ctx, min = 1) {
  const list = nums(text);
  if (!list.length || list.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
  if (list.length < min) throw new Error(ctx.s('few'));
  return list;
}

const trim = (n) => String(Math.round(n * 1e6) / 1e6);

export const tools = {
  percentile: textTool({
    input: { rows: 4, placeholder: '12, 15, 18, 22, 31, 40' },
    strings: {
      label: F('Your numbers, separated by commas or spaces', 'أرقامك مفصولة بفواصل أو مسافات'),
      p: F('Which percentile', 'أي مئين'),
      value: F('Value', 'القيمة'),
      count: F('Numbers', 'الأرقام'),
      median: F('Median', 'الوسيط'),
      min: F('Smallest', 'الأصغر'),
      max: F('Largest', 'الأكبر'),
      bad: F('Use numbers only', 'استخدم أرقاماً فقط'),
      few: F('Give me at least two numbers', 'أعطني رقمين على الأقل'),
      range: F('The percentile must be between 0 and 100', 'المئين يجب أن يكون بين 0 و100'),
    },
    options: [{ name: 'p', type: 'number', value: '90', label: F('Which percentile', 'أي مئين') }],
    run(text, o, ctx) {
      const list = needNumbers(text, ctx, 2);
      const p = Number(o.p ?? 90);
      if (!(p >= 0 && p <= 100)) throw new Error(ctx.s('range'));
      const sorted = [...list].sort((a, b) => a - b);
      const at = (q) => {
        const pos = (sorted.length - 1) * (q / 100);
        const lo = Math.floor(pos), hi = Math.ceil(pos);
        return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
      };
      const value = at(p);
      return out(trim(value), ctx.s('value'), {
        name: 'percentile.txt',
        kv: [[`P${p}`, trim(value)], [ctx.s('median'), trim(at(50))], [ctx.s('min'), trim(sorted[0])], [ctx.s('max'), trim(sorted[sorted.length - 1])], [ctx.s('count'), String(sorted.length)]],
      });
    },
  }),

  'combinations-permutations': textTool({
    input: { rows: 2, placeholder: '5 3' },
    strings: {
      label: F('n and k, for example 5 3', 'n و k، مثل 5 3'),
      comb: F('Combinations (order ignored)', 'التوافيق (دون ترتيب)'),
      perm: F('Permutations (order counts)', 'التباديل (بالترتيب)'),
      bad: F('Use two whole numbers like 5 3', 'استخدم عددين صحيحين مثل 5 3'),
      range: F('Keep both numbers between 0 and 1000, with k no larger than n', 'اجعل الرقمين بين 0 و1000 مع k لا يزيد عن n'),
    },
    run(text, o, ctx) {
      const parts = String(text).trim().split(/[\s,]+/).map(Number);
      if (parts.length !== 2 || parts.some((n) => !Number.isInteger(n))) throw new Error(ctx.s('bad'));
      const [n, k] = parts;
      if (n < 0 || n > 1000 || k < 0 || k > n) throw new Error(ctx.s('range'));
      let comb = 1n, perm = 1n;
      for (let i = 0; i < k; i++) {
        perm *= BigInt(n - i);
        comb = (comb * BigInt(n - i)) / BigInt(i + 1);
      }
      return out(`C(${n},${k}) = ${comb}\nP(${n},${k}) = ${perm}`, ctx.s('comb'), {
        name: 'combinatorics.txt',
        kv: [[ctx.s('comb'), comb.toString()], [ctx.s('perm'), perm.toString()]],
      });
    },
  }),

  factorial: textTool({
    input: { rows: 2, placeholder: '10' },
    strings: {
      label: F('A whole number from 0 to 1000', 'عدد صحيح من 0 إلى 1000'),
      digits: F('Digits', 'الأرقام'),
      bad: F('Use a whole number between 0 and 1000', 'استخدم عدداً صحيحاً بين 0 و1000'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim());
      if (!Number.isInteger(n) || n < 0 || n > 1000) throw new Error(ctx.s('bad'));
      let f = 1n;
      for (let i = 2n; i <= BigInt(n); i++) f *= i;
      const body = f.toString();
      return out(body, ctx.s('digits', { n: body.length }), { name: `factorial-${n}.txt`, kv: [[ctx.s('digits'), String(body.length)]] });
    },
  }),

  'power-root': textTool({
    input: { rows: 2, placeholder: '2 10' },
    strings: {
      label: F('Base and exponent, for example 2 10', 'الأساس والأس، مثل 2 10'),
      power: F('Power', 'الأس'),
      root: F('Exponent-th root', 'الجذر'),
      log: F('Log of the base', 'لوغاريتم الأساس'),
      bad: F('Use two numbers like 2 10', 'استخدم رقمين مثل 2 10'),
      zero: F('The exponent cannot be zero for a root', 'لا يمكن أن يكون الأس صفراً لأخذ جذر'),
    },
    run(text, o, ctx) {
      const parts = String(text).trim().split(/[\s,]+/).map(Number);
      if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
      const [base, exp] = parts;
      if (exp === 0) throw new Error(ctx.s('zero'));
      const power = base ** exp;
      const root = base >= 0 ? base ** (1 / exp) : NaN;
      const log = base > 0 ? Math.log(base) : NaN;
      return out(`${base} ^ ${exp} = ${trim(power)}`, ctx.s('power'), {
        name: 'powers.txt',
        kv: [[ctx.s('power'), trim(power)], [ctx.s('root'), Number.isFinite(root) ? trim(root) : '—'], [ctx.s('log'), Number.isFinite(log) ? trim(log) : '—']],
      });
    },
  }),

  trigonometry: textTool({
    input: { rows: 2, placeholder: '30' },
    strings: {
      label: F('An angle', 'زاوية'),
      unit: F('Unit', 'الوحدة'),
      degrees: F('Degrees', 'درجات'),
      radians: F('Radians', 'راديان'),
      sin: F('sin', 'جا'),
      cos: F('cos', 'جتا'),
      tan: F('tan', 'ظا'),
      bad: F('Use a single number for the angle', 'استخدم رقماً واحداً للزاوية'),
    },
    options: [{
      name: 'unit', type: 'select', value: 'deg', label: F('Unit', 'الوحدة'),
      options: [{ value: 'deg', label: F('Degrees', 'درجات') }, { value: 'rad', label: F('Radians', 'راديان') }],
    }],
    run(text, o, ctx) {
      const v = Number(String(text).trim());
      if (!Number.isFinite(v)) throw new Error(ctx.s('bad'));
      const rad = (o.unit || 'deg') === 'deg' ? (v * Math.PI) / 180 : v;
      const near = (x) => (Math.abs(x) < 1e-12 ? 0 : x);
      const s = near(Math.sin(rad)), c = near(Math.cos(rad)), t = near(Math.tan(rad));
      return out(`sin ${trim(s)}\ncos ${trim(c)}\ntan ${trim(t)}`, ctx.s('sin'), {
        name: 'trig.txt',
        kv: [[ctx.s('sin'), trim(s)], [ctx.s('cos'), trim(c)], [ctx.s('tan'), trim(t)]],
      });
    },
  }),

  'sig-figs': textTool({
    input: { rows: 2, placeholder: '12345' },
    strings: {
      label: F('A number', 'رقم'),
      figures: F('Significant figures', 'الأرقام المعنوية'),
      rounded: F('Rounded', 'بعد التقريب'),
      bad: F('Use a number like 12345', 'استخدم رقماً مثل 12345'),
      range: F('Use between 1 and 15 significant figures', 'استخدم من 1 إلى 15 رقماً معنوياً'),
    },
    options: [{ name: 'figures', type: 'number', value: '3', label: F('Significant figures', 'الأرقام المعنوية') }],
    run(text, o, ctx) {
      const n = Number(String(text).trim());
      if (!Number.isFinite(n)) throw new Error(ctx.s('bad'));
      const f = Number(o.figures || 3);
      if (f < 1 || f > 15) throw new Error(ctx.s('range'));
      const rounded = n === 0 ? 0 : Number(n.toPrecision(f));
      return out(String(rounded), ctx.s('rounded'), { name: 'rounded.txt', kv: [[ctx.s('rounded'), String(rounded)], [ctx.s('figures'), String(f)]] });
    },
  }),

  'decimal-to-fraction': textTool({
    input: { rows: 2, placeholder: '0.75' },
    strings: {
      label: F('A decimal', 'عدد عشري'),
      fraction: F('Fraction', 'الكسر'),
      mixed: F('Mixed number', 'عدد كسري'),
      percent: F('Percent', 'نسبة مئوية'),
      bad: F('Use a decimal like 0.75', 'استخدم عدداً عشرياً مثل 0.75'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim();
      if (!/^-?\d*\.?\d+$/.test(raw)) throw new Error(ctx.s('bad'));
      const v = Number(raw);
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      let best = { n: Math.round(v), d: 1, err: Math.abs(v - Math.round(v)) };
      for (let d = 1; d <= 10000; d++) {
        const n = Math.round(v * d);
        const err = Math.abs(v - n / d);
        if (err < best.err - 1e-12) best = { n, d, err };
        if (err < 1e-9) break;
      }
      const g = gcd(Math.abs(best.n), best.d) || 1;
      const n = best.n / g, d = best.d / g;
      const whole = Math.trunc(n / d);
      const rem = Math.abs(n % d);
      const mixed = whole !== 0 && rem ? `${whole} ${rem}/${d}` : `${n}/${d}`;
      return out(`${n}/${d}`, ctx.s('fraction'), {
        name: 'fraction.txt',
        kv: [[ctx.s('fraction'), `${n}/${d}`], [ctx.s('mixed'), mixed], [ctx.s('percent'), `${trim(v * 100)}%`]],
      });
    },
  }),
};

export default tools;
