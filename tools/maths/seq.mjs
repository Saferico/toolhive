/* tools/maths/seq.mjs — sequences, digit play, distances and the small money sums. */
import { textTool, out, F } from '../_kit.mjs';

const num = (t) => Number(String(t).trim().replace(/[,\s]/g, ''));
const fmt = (n) => {
  const r = Math.round(n * 1e6) / 1e6;
  return String(r);
};
const round2 = (n) => Math.round(n * 100) / 100;

export const tools = {
  'prime-list': textTool({
    input: { rows: 2, placeholder: '100' },
    strings: {
      label: F('List primes up to', 'اعرض الأعداد الأولية حتى'),
      count: F('Primes', 'الأعداد الأولية'),
      largest: F('Largest', 'الأكبر'),
      sum: F('Sum', 'المجموع'),
      bad: F('Use a whole number from 2 to 200000', 'استخدم عدداً صحيحاً من 2 إلى 200000'),
      none: F('No primes that small', 'لا أعداد أولية بهذا الصغر'),
    },
    run(text, o, ctx) {
      const n = num(text);
      if (!Number.isInteger(n) || n < 2 || n > 200000) throw new Error(ctx.s('bad'));
      const sieve = new Uint8Array(n + 1);
      const primes = [];
      for (let i = 2; i <= n; i++) {
        if (!sieve[i]) {
          primes.push(i);
          for (let j = i * i; j <= n; j += i) sieve[j] = 1;
        }
      }
      if (!primes.length) throw new Error(ctx.s('none'));
      const sum = primes.reduce((a, b) => a + b, 0);
      return out(primes.join(' '), ctx.s('count') + ': ' + primes.length, {
        name: 'primes.txt',
        kv: [[ctx.s('count'), String(primes.length)], [ctx.s('largest'), String(primes[primes.length - 1])], [ctx.s('sum'), String(sum)]],
      });
    },
  }),

  'fibonacci': textTool({
    input: { rows: 2, placeholder: '10' },
    strings: {
      label: F('How many terms', 'كم حداً'),
      count: F('Terms', 'الحدود'),
      largest: F('Largest', 'الأكبر'),
      bad: F('Use a whole number from 1 to 200', 'استخدم عدداً صحيحاً من 1 إلى 200'),
    },
    run(text, o, ctx) {
      const n = num(text);
      if (!Number.isInteger(n) || n < 1 || n > 200) throw new Error(ctx.s('bad'));
      const list = [0n, 1n];
      while (list.length < n) list.push(list[list.length - 1] + list[list.length - 2]);
      const picked = list.slice(0, n);
      return out(picked.map(String).join(' '), ctx.s('count') + ': ' + n, {
        name: 'fibonacci.txt',
        kv: [[ctx.s('count'), String(n)], [ctx.s('largest'), String(picked[picked.length - 1])]],
      });
    },
  }),

  'collatz-sequence': textTool({
    input: { rows: 2, placeholder: '27' },
    strings: {
      label: F('Start at', 'ابدأ من'),
      steps: F('Steps', 'الخطوات'),
      peak: F('Highest value', 'أعلى قيمة'),
      bad: F('Use a whole number from 1 to 1000000', 'استخدم عدداً صحيحاً من 1 إلى 1000000'),
    },
    run(text, o, ctx) {
      const start = num(text);
      if (!Number.isInteger(start) || start < 1 || start > 1000000) throw new Error(ctx.s('bad'));
      const seq = [start];
      let n = start;
      while (n !== 1 && seq.length < 2000) {
        n = n % 2 === 0 ? n / 2 : 3 * n + 1;
        seq.push(n);
      }
      const peak = Math.max(...seq);
      return out(seq.join(' → '), ctx.s('steps') + ': ' + (seq.length - 1), {
        name: 'collatz.txt',
        kv: [[ctx.s('steps'), String(seq.length - 1)], [ctx.s('peak'), String(peak)]],
      });
    },
  }),

  'digit-sum': textTool({
    input: { rows: 2, placeholder: '12345' },
    strings: {
      label: F('Paste a number', 'الصق رقماً'),
      digits: F('Digits', 'الأرقام'),
      sum: F('Sum of digits', 'مجموع الأرقام'),
      bad: F('Use digits only, optionally with a minus sign', 'استخدم أرقاماً فقط، مع إشارة سالب إن أردت'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim().replace(/[,\s]/g, '');
      if (!/^-?\d+$/.test(raw)) throw new Error(ctx.s('bad'));
      const digits = raw.replace('-', '');
      const sum = [...digits].reduce((a, d) => a + Number(d), 0);
      return out(String(sum), ctx.s('sum') + ': ' + sum, { name: 'digit-sum.txt', kv: [[ctx.s('digits'), String(digits.length)], [ctx.s('sum'), String(sum)]] });
    },
  }),

  'digital-root': textTool({
    input: { rows: 2, placeholder: '9875' },
    strings: {
      label: F('Paste a number', 'الصق رقماً'),
      root: F('Digital root', 'الجذر الرقمي'),
      rounds: F('Passes', 'المرات'),
      bad: F('Use digits only, optionally with a minus sign', 'استخدم أرقاماً فقط، مع إشارة سالب إن أردت'),
    },
    run(text, o, ctx) {
      let digits = String(text).trim().replace(/[,\s-]/g, '');
      if (!/^\d+$/.test(digits)) throw new Error(ctx.s('bad'));
      let passes = 0;
      while (digits.length > 1) {
        digits = String([...digits].reduce((a, d) => a + Number(d), 0));
        passes++;
      }
      return out(digits, ctx.s('root') + ': ' + digits, { name: 'digital-root.txt', kv: [[ctx.s('root'), digits], [ctx.s('rounds'), String(passes)]] });
    },
  }),

  'pythagorean': textTool({
    input: { rows: 2, placeholder: '3 4' },
    strings: {
      label: F('Two sides of a right triangle', 'ضلعا مثلث قائم'),
      hyp: F('Hypotenuse', 'الوتر'),
      perimeter: F('Perimeter', 'المحيط'),
      bad: F('Write two numbers, like 3 4', 'اكتب رقمين، مثل 3 4'),
      negative: F('Sides must be positive', 'الأضلاع يجب أن تكون موجبة'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/[\s,]+/).filter(Boolean).map(Number);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [a, b] = parts;
      if (a <= 0 || b <= 0) throw new Error(ctx.s('negative'));
      const c = Math.sqrt(a * a + b * b);
      return out(fmt(c), ctx.s('hyp') + ': ' + fmt(c), {
        name: 'triangle.txt',
        kv: [[ctx.s('hyp'), fmt(c)], [ctx.s('perimeter'), fmt(a + b + c)]],
      });
    },
  }),

  'distance-between-points': textTool({
    input: { rows: 3, placeholder: '0 0\n3 4' },
    strings: {
      label: F('Two points, one per line: x y', 'نقطتان، سطر لكل نقطة: x y'),
      dist: F('Distance', 'المسافة'),
      mid: F('Midpoint', 'نقطة المنتصف'),
      bad: F('Write two points, like 0 0 and 3 4', 'اكتب نقطتين، مثل 0 0 و 3 4'),
    },
    run(text, o, ctx) {
      const pts = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
        .map((l) => l.split(/[\s,]+/).filter(Boolean).map(Number));
      if (pts.length !== 2 || pts.some((p) => p.length < 2 || p.some((n) => Number.isNaN(n)))) throw new Error(ctx.s('bad'));
      const [[x1, y1], [x2, y2]] = pts;
      const d = Math.hypot(x2 - x1, y2 - y1);
      const mid = `${fmt((x1 + x2) / 2)}, ${fmt((y1 + y2) / 2)}`;
      return out(fmt(d), ctx.s('dist') + ': ' + fmt(d), {
        name: 'distance.txt',
        kv: [[ctx.s('dist'), fmt(d)], [ctx.s('mid'), mid]],
      });
    },
  }),

  'triangle-area': textTool({
    input: { rows: 2, placeholder: '3 4 5' },
    strings: {
      label: F('Three sides', 'الأضلاع الثلاثة'),
      area: F('Area', 'المساحة'),
      perimeter: F('Perimeter', 'المحيط'),
      bad: F('Write three numbers, like 3 4 5', 'اكتب ثلاثة أرقام، مثل 3 4 5'),
      invalid: F('Those sides cannot make a triangle', 'هذه الأضلاع لا تصنع مثلثاً'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/[\s,]+/).filter(Boolean).map(Number);
      if (parts.length < 3 || parts.slice(0, 3).some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [a, b, c] = parts.slice(0, 3);
      if (a + b <= c || a + c <= b || b + c <= a) throw new Error(ctx.s('invalid'));
      const s = (a + b + c) / 2;
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      return out(fmt(area), ctx.s('area') + ': ' + fmt(area), {
        name: 'triangle-area.txt',
        kv: [[ctx.s('area'), fmt(area)], [ctx.s('perimeter'), fmt(a + b + c)]],
      });
    },
  }),

  'radians-to-degrees': textTool({
    input: { rows: 2, placeholder: '1.5708' },
    strings: {
      label: F('Radians', 'الراديان'),
      deg: F('Degrees', 'الدرجات'),
      turns: F('Turns', 'الدورات'),
      bad: F('Use a number', 'استخدم رقماً'),
    },
    run(text, o, ctx) {
      const r = num(text);
      if (Number.isNaN(r)) throw new Error(ctx.s('bad'));
      const deg = (r * 180) / Math.PI;
      return out(fmt(deg), ctx.s('deg') + ': ' + fmt(deg), {
        name: 'degrees.txt',
        kv: [[ctx.s('deg'), fmt(deg)], [ctx.s('turns'), fmt(r / (2 * Math.PI))]],
      });
    },
  }),

  'markup-calc': textTool({
    input: { rows: 2, placeholder: '80' },
    strings: {
      label: F('Your cost', 'تكلفتك'),
      markup: F('Markup (%)', 'نسبة الربح (%)'),
      price: F('Selling price', 'سعر البيع'),
      profit: F('Profit', 'الربح'),
      margin: F('Margin (%)', 'الهامش (%)'),
      bad: F('Use a cost above zero', 'استخدم تكلفة أكبر من صفر'),
    },
    options: [{ name: 'markup', type: 'number', value: 25, min: 0, max: 10000, label: F('Markup (%)', 'نسبة الربح (%)') }],
    run(text, o, ctx) {
      const cost = num(text);
      const markup = Number(o.markup) || 0;
      if (!(cost > 0)) throw new Error(ctx.s('bad'));
      const price = cost * (1 + markup / 100);
      const margin = price > 0 ? ((price - cost) / price) * 100 : 0;
      return out(fmt(round2(price)), ctx.s('price') + ': ' + fmt(round2(price)), {
        name: 'price.txt',
        kv: [[ctx.s('price'), fmt(round2(price))], [ctx.s('profit'), fmt(round2(price - cost))], [ctx.s('margin'), fmt(round2(margin))]],
      });
    },
  }),

  'hourly-to-salary': textTool({
    input: { rows: 2, placeholder: '25' },
    strings: {
      label: F('Hourly rate', 'أجر الساعة'),
      hours: F('Hours per week', 'ساعات الأسبوع'),
      weeks: F('Paid weeks per year', 'أسابيع العمل في السنة'),
      annual: F('Per year', 'في السنة'),
      monthly: F('Per month', 'في الشهر'),
      weekly: F('Per week', 'في الأسبوع'),
      bad: F('Use an hourly rate above zero', 'استخدم أجر ساعة أكبر من صفر'),
    },
    options: [
      { name: 'hours', type: 'number', value: 40, min: 1, max: 168, label: F('Hours per week', 'ساعات الأسبوع') },
      { name: 'weeks', type: 'number', value: 52, min: 1, max: 52, label: F('Paid weeks per year', 'أسابيع العمل في السنة') },
    ],
    run(text, o, ctx) {
      const rate = num(text);
      const hours = Number(o.hours) || 40;
      const weeks = Number(o.weeks) || 52;
      if (!(rate > 0)) throw new Error(ctx.s('bad'));
      const week = rate * hours;
      const year = week * weeks;
      return out(fmt(round2(year)), ctx.s('annual') + ': ' + fmt(round2(year)), {
        name: 'salary.txt',
        kv: [[ctx.s('annual'), fmt(round2(year))], [ctx.s('monthly'), fmt(round2(year / 12))], [ctx.s('weekly'), fmt(round2(week))]],
      });
    },
  }),

  'savings-goal': textTool({
    input: { rows: 2, placeholder: '50000' },
    strings: {
      label: F('Target amount', 'المبلغ المستهدف'),
      saved: F('Already saved', 'المُدخر حالياً'),
      monthly: F('Save each month', 'التوفير الشهري'),
      rate: F('Yearly return (%)', 'العائد السنوي (%)'),
      months: F('Months to go', 'الأشهر المتبقية'),
      finish: F('Reached in', 'يُبلغ في'),
      years: F('That is years', 'أي سنوات'),
      bad: F('Use a target above zero', 'استخدم هدفاً أكبر من صفر'),
      slow: F('At this rate the goal is never reached', 'بهذا المعدل لن يُبلغ الهدف أبداً'),
    },
    options: [
      { name: 'saved', type: 'number', value: 0, min: 0, label: F('Already saved', 'المُدخر حالياً') },
      { name: 'monthly', type: 'number', value: 500, min: 1, label: F('Save each month', 'التوفير الشهري') },
      { name: 'rate', type: 'number', value: 0, min: 0, max: 100, label: F('Yearly return (%)', 'العائد السنوي (%)') },
    ],
    run(text, o, ctx) {
      const target = num(text);
      let balance = Number(o.saved) || 0;
      const monthly = Number(o.monthly) || 0;
      const monthlyRate = (Number(o.rate) || 0) / 100 / 12;
      if (!(target > 0)) throw new Error(ctx.s('bad'));
      if (balance >= target) {
        return out('0', ctx.s('months') + ': 0', { name: 'savings.txt', kv: [[ctx.s('months'), '0']] });
      }
      let months = 0;
      while (balance < target && months < 1200) {
        balance = balance * (1 + monthlyRate) + monthly;
        months++;
      }
      if (months >= 1200) throw new Error(ctx.s('slow'));
      const years = Math.round((months / 12) * 10) / 10;
      return out(String(months), ctx.s('months') + ': ' + months, {
        name: 'savings.txt',
        kv: [[ctx.s('months'), String(months)], [ctx.s('years'), fmt(years)]],
      });
    },
  }),
};
