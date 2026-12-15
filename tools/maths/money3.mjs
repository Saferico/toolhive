/* tools/maths/money3.mjs — counts, everyday rates and the money-in-time sums. */
import { textTool, out, F } from '../_kit.mjs';

const num = (t) => Number(String(t).trim().replace(/[,\s]/g, ''));
const fmt = (n) => String(Math.round(n * 1e6) / 1e6);
const round2 = (n) => Math.round(n * 100) / 100;

export const tools = {
  'prime-count': textTool({
    input: { rows: 2, placeholder: '1000' },
    strings: {
      label: F('Count primes up to', 'عُدّ الأعداد الأولية حتى'),
      count: F('Primes', 'الأعداد الأولية'),
      largest: F('Largest', 'الأكبر'),
      bad: F('Use a whole number from 2 to 5000000', 'استخدم عدداً صحيحاً من 2 إلى 5000000'),
    },
    run(text, o, ctx) {
      const n = num(text);
      if (!Number.isInteger(n) || n < 2 || n > 5000000) throw new Error(ctx.s('bad'));
      const sieve = new Uint8Array(n + 1);
      let count = 0, largest = 0;
      for (let i = 2; i <= n; i++) {
        if (!sieve[i]) {
          count++;
          largest = i;
          for (let j = i * i; j <= n; j += i) sieve[j] = 1;
        }
      }
      return out(String(count), ctx.s('count') + ': ' + count, { name: 'prime-count.txt', kv: [[ctx.s('count'), String(count)], [ctx.s('largest'), String(largest)]] });
    },
  }),

  'divisors-count': textTool({
    input: { rows: 2, placeholder: '36' },
    strings: {
      label: F('A whole number', 'عدد صحيح'),
      count: F('Divisors', 'القواسم'),
      sum: F('Their sum', 'مجموعها'),
      list: F('The divisors', 'القواسم'),
      bad: F('Use a whole number from 1 to 100000000', 'استخدم عدداً صحيحاً من 1 إلى 100000000'),
    },
    run(text, o, ctx) {
      const n = num(text);
      if (!Number.isInteger(n) || n < 1 || n > 1e8) throw new Error(ctx.s('bad'));
      const list = [];
      for (let i = 1; i * i <= n; i++) {
        if (n % i === 0) {
          list.push(i);
          if (i !== n / i) list.push(n / i);
        }
      }
      list.sort((a, b) => a - b);
      return out(list.join(' '), ctx.s('count') + ': ' + list.length, {
        name: 'divisors.txt',
        kv: [[ctx.s('count'), String(list.length)], [ctx.s('sum'), String(list.reduce((a, b) => a + b, 0))]],
      });
    },
  }),

  'sum-range': textTool({
    input: { rows: 2, placeholder: '1 100' },
    strings: {
      label: F('Two numbers: from and to', 'رقمان: من وإلى'),
      sum: F('Sum', 'المجموع'),
      count: F('Numbers', 'الأعداد'),
      bad: F('Write two whole numbers, like 1 100', 'اكتب عددين صحيحين، مثل 1 100'),
      big: F('Keep the range under a million numbers', 'اجعل المدى أقل من مليون عدد'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/[\s,]+/).filter(Boolean).map(Number);
      if (parts.length < 2 || parts.some((n) => !Number.isInteger(n))) throw new Error(ctx.s('bad'));
      const [a, b] = parts;
      const from = Math.min(a, b), to = Math.max(a, b);
      if (to - from > 1000000) throw new Error(ctx.s('big'));
      const count = to - from + 1;
      const sum = ((from + to) * count) / 2;
      return out(String(sum), ctx.s('sum') + ': ' + sum, { name: 'sum-range.txt', kv: [[ctx.s('sum'), String(sum)], [ctx.s('count'), String(count)]] });
    },
  }),

  'average-speed': textTool({
    input: { rows: 2, placeholder: '120 2' },
    strings: {
      label: F('Distance and hours, like 120 2', 'المسافة والساعات، مثل 120 2'),
      speed: F('Average speed (km/h)', 'السرعة المتوسطة (كم/س)'),
      pace: F('Minutes per km', 'دقائق لكل كم'),
      bad: F('Write a distance and a time, like 120 2', 'اكتب مسافة وزمنًا، مثل 120 2'),
      zero: F('The time must be above zero', 'الزمن يجب أن يكون أكبر من صفر'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/[\s,]+/).filter(Boolean).map(Number);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [dist, hours] = parts;
      if (hours <= 0) throw new Error(ctx.s('zero'));
      const speed = dist / hours;
      const pace = speed > 0 ? 60 / speed : 0;
      return out(fmt(round2(speed)), ctx.s('speed') + ': ' + fmt(round2(speed)), {
        name: 'speed.txt',
        kv: [[ctx.s('speed'), fmt(round2(speed))], [ctx.s('pace'), fmt(round2(pace))]],
      });
    },
  }),

  'pace-calculator': textTool({
    input: { rows: 2, placeholder: '10 50' },
    strings: {
      label: F('Distance in km and minutes, like 10 50', 'المسافة بالكيلومترات والدقائق، مثل 10 50'),
      pace: F('Minutes per km', 'دقائق لكل كم'),
      speed: F('Speed (km/h)', 'السرعة (كم/س)'),
      bad: F('Write a distance and minutes, like 10 50', 'اكتب مسافة ودقائق، مثل 10 50'),
      zero: F('The distance must be above zero', 'المسافة يجب أن تكون أكبر من صفر'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/[\s,]+/).filter(Boolean).map(Number);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [dist, mins] = parts;
      if (dist <= 0) throw new Error(ctx.s('zero'));
      const pace = mins / dist;
      const whole = Math.floor(pace);
      const secs = Math.round((pace - whole) * 60);
      return out(`${whole}:${String(secs).padStart(2, '0')}`, ctx.s('pace') + ': ' + `${whole}:${String(secs).padStart(2, '0')}`, {
        name: 'pace.txt',
        kv: [[ctx.s('pace'), `${whole}:${String(secs).padStart(2, '0')}`], [ctx.s('speed'), fmt(round2((dist / mins) * 60))]],
      });
    },
  }),

  'water-intake': textTool({
    input: { rows: 2, placeholder: '75' },
    strings: {
      label: F('Body weight in kg', 'وزن الجسم بالكيلوجرام'),
      litres: F('Litres a day', 'لترات يومياً'),
      glasses: F('Glasses of 250 ml', 'أكواب من 250 مل'),
      active: F('Add for exercise', 'أضف للنشاط'),
      bad: F('Use a weight in kg above zero', 'استخدم وزناً بالكيلوجرام أكبر من صفر'),
    },
    options: [{ name: 'active', type: 'checkbox', value: false, label: F('Add for exercise', 'أضف للنشاط') }],
    run(text, o, ctx) {
      const kg = num(text);
      if (!(kg > 0)) throw new Error(ctx.s('bad'));
      const litres = (kg * 0.033) + (o.active ? 0.5 : 0);
      const rounded = Math.round(litres * 100) / 100;
      return out(String(rounded), ctx.s('litres') + ': ' + rounded, {
        name: 'water.txt',
        kv: [[ctx.s('litres'), String(rounded)], [ctx.s('glasses'), String(Math.round((litres * 1000) / 250))]],
      });
    },
  }),

  'heart-rate-zones': textTool({
    input: { rows: 2, placeholder: '34' },
    strings: {
      label: F('Age in years', 'العمر بالسنوات'),
      max: F('Max heart rate', 'أقصى معدل نبض'),
      zone: F('Zone {n}', 'المنطقة {n}'),
      bad: F('Use an age from 10 to 100', 'استخدم عمراً من 10 إلى 100'),
    },
    run(text, o, ctx) {
      const age = num(text);
      if (!Number.isInteger(age) || age < 10 || age > 100) throw new Error(ctx.s('bad'));
      const max = 220 - age;
      const bands = [[50, 60], [60, 70], [70, 80], [80, 90], [90, 100]];
      const kv = [[ctx.s('max'), String(max)]];
      bands.forEach(([lo, hi], i) => kv.push([ctx.s('zone', { n: i + 1 }), `${Math.round((max * lo) / 100)}-${Math.round((max * hi) / 100)} bpm`]));
      return out(kv.map(([k, v]) => `${k}: ${v}`).join('\n'), ctx.s('max') + ': ' + max, { name: 'zones.txt', kv });
    },
  }),

  'rule-of-72': textTool({
    input: { rows: 2, placeholder: '8' },
    strings: {
      label: F('Yearly return (%)', 'العائد السنوي (%)'),
      years: F('Years to double', 'سنوات المضاعفة'),
      exact: F('Exactly', 'بدقة'),
      bad: F('Use a return above zero', 'استخدم عائداً أكبر من صفر'),
    },
    run(text, o, ctx) {
      const rate = num(text);
      if (!(rate > 0)) throw new Error(ctx.s('bad'));
      const rule = 72 / rate;
      const exact = Math.log(2) / Math.log(1 + rate / 100);
      return out(fmt(round2(rule)), ctx.s('years') + ': ' + fmt(round2(rule)), {
        name: 'rule-of-72.txt',
        kv: [[ctx.s('years'), fmt(round2(rule))], [ctx.s('exact'), fmt(round2(exact))]],
      });
    },
  }),

  'present-value': textTool({
    input: { rows: 2, placeholder: '10000' },
    strings: {
      label: F('Future amount', 'المبلغ المستقبلي'),
      rate: F('Yearly rate (%)', 'العائد السنوي (%)'),
      years: F('Years', 'السنوات'),
      pv: F('Worth today', 'قيمته اليوم'),
      discount: F('Discount', 'الخصم'),
      bad: F('Use an amount above zero', 'استخدم مبلغاً أكبر من صفر'),
    },
    options: [
      { name: 'rate', type: 'number', value: 5, min: 0, max: 100, label: F('Yearly rate (%)', 'العائد السنوي (%)') },
      { name: 'years', type: 'number', value: 10, min: 0, max: 100, label: F('Years', 'السنوات') },
    ],
    run(text, o, ctx) {
      const fv = num(text);
      if (!(fv > 0)) throw new Error(ctx.s('bad'));
      const rate = Number(o.rate) || 0, years = Number(o.years) || 0;
      const pv = fv / Math.pow(1 + rate / 100, years);
      return out(fmt(round2(pv)), ctx.s('pv') + ': ' + fmt(round2(pv)), {
        name: 'present-value.txt',
        kv: [[ctx.s('pv'), fmt(round2(pv))], [ctx.s('discount'), fmt(round2(fv - pv))]],
      });
    },
  }),

  'future-value': textTool({
    input: { rows: 2, placeholder: '10000' },
    strings: {
      label: F('Amount today', 'المبلغ اليوم'),
      rate: F('Yearly rate (%)', 'العائد السنوي (%)'),
      years: F('Years', 'السنوات'),
      fv: F('Worth then', 'قيمته آنذاك'),
      growth: F('Growth', 'النمو'),
      bad: F('Use an amount above zero', 'استخدم مبلغاً أكبر من صفر'),
    },
    options: [
      { name: 'rate', type: 'number', value: 5, min: 0, max: 100, label: F('Yearly rate (%)', 'العائد السنوي (%)') },
      { name: 'years', type: 'number', value: 10, min: 0, max: 100, label: F('Years', 'السنوات') },
    ],
    run(text, o, ctx) {
      const pv = num(text);
      if (!(pv > 0)) throw new Error(ctx.s('bad'));
      const rate = Number(o.rate) || 0, years = Number(o.years) || 0;
      const fv = pv * Math.pow(1 + rate / 100, years);
      return out(fmt(round2(fv)), ctx.s('fv') + ': ' + fmt(round2(fv)), {
        name: 'future-value.txt',
        kv: [[ctx.s('fv'), fmt(round2(fv))], [ctx.s('growth'), fmt(round2(fv - pv))]],
      });
    },
  }),

  'loan-extra-payment': textTool({
    input: { rows: 2, placeholder: '200000' },
    strings: {
      label: F('Loan amount', 'مبلغ القرض'),
      rate: F('Yearly rate (%)', 'الفائدة السنوية (%)'),
      years: F('Years', 'السنوات'),
      extra: F('Extra each month', 'دفعة إضافية شهرياً'),
      months: F('Months saved', 'الأشهر الموفرة'),
      interest: F('Interest saved', 'الفوائد الموفرة'),
      bad: F('Use a loan above zero', 'استخدم قرضاً أكبر من صفر'),
      none: F('The extra payment is too small to change anything', 'الدفعة الإضافية صغيرة جداً لتغيّر شيئاً'),
    },
    options: [
      { name: 'rate', type: 'number', value: 8, min: 0, max: 100, label: F('Yearly rate (%)', 'الفائدة السنوية (%)') },
      { name: 'years', type: 'number', value: 20, min: 1, max: 50, label: F('Years', 'السنوات') },
      { name: 'extra', type: 'number', value: 100, min: 1, max: 100000, label: F('Extra each month', 'دفعة إضافية شهرياً') },
    ],
    run(text, o, ctx) {
      const principal = num(text);
      if (!(principal > 0)) throw new Error(ctx.s('bad'));
      const rate = (Number(o.rate) || 0) / 100 / 12;
      const months = Math.round((Number(o.years) || 20) * 12);
      const extra = Number(o.extra) || 0;
      const pay = rate > 0 ? (principal * rate) / (1 - Math.pow(1 + rate, -months)) : principal / months;
      const simulate = (payment) => {
        let balance = principal, paid = 0, n = 0;
        while (balance > 0.005 && n < 1200) {
          const interest = balance * rate;
          const principalPart = Math.min(balance, payment - interest);
          if (principalPart <= 0) return { months: 1200, interest: Infinity };
          balance -= principalPart;
          paid += interest;
          n++;
        }
        return { months: n, interest: paid };
      };
      const base = simulate(pay);
      const fast = simulate(pay + extra);
      const savedMonths = Math.max(0, base.months - fast.months);
      const savedInterest = Math.max(0, base.interest - fast.interest);
      if (!savedMonths) throw new Error(ctx.s('none'));
      return out(String(savedMonths), ctx.s('months') + ': ' + savedMonths, {
        name: 'loan-extra.txt',
        kv: [[ctx.s('months'), String(savedMonths)], [ctx.s('interest'), fmt(round2(savedInterest))]],
      });
    },
  }),

  'step-calories': textTool({
    input: { rows: 2, placeholder: '10000' },
    strings: {
      label: F('Steps walked', 'عدد الخطوات'),
      weight: F('Body weight (kg)', 'وزن الجسم (كجم)'),
      km: F('Distance (km)', 'المسافة (كم)'),
      kcal: F('Calories burned', 'السعرات المحروقة'),
      bad: F('Use a step count above zero', 'استخدم عدد خطوات أكبر من صفر'),
    },
    options: [{ name: 'weight', type: 'number', value: 70, min: 30, max: 200, label: F('Body weight (kg)', 'وزن الجسم (كجم)') }],
    run(text, o, ctx) {
      const steps = num(text);
      if (!(steps > 0)) throw new Error(ctx.s('bad'));
      const weight = Number(o.weight) || 70;
      const km = (steps * 0.762) / 1000;
      const kcal = km * weight * 0.9;
      return out(String(Math.round(kcal)), ctx.s('kcal') + ': ' + Math.round(kcal), {
        name: 'steps.txt',
        kv: [[ctx.s('km'), fmt(round2(km))], [ctx.s('kcal'), String(Math.round(kcal))]],
      });
    },
  }),
};
