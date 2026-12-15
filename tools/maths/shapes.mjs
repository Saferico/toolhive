/* tools/maths/shapes.mjs — triangle types, volumes, logs, modular arithmetic and small money sums. */
import { textTool, out, F } from '../_kit.mjs';

const num = (t) => Number(String(t).trim().replace(/[,\s]/g, ''));
const nums = (t) => String(t).split(/[\s,]+/).filter(Boolean).map(Number);
const fmt = (n) => String(Math.round(n * 1e6) / 1e6);
const round2 = (n) => Math.round(n * 100) / 100;

export const tools = {
  'triangle-type': textTool({
    input: { rows: 2, placeholder: '3 4 5' },
    strings: {
      label: F('Three sides', 'الأضلاع الثلاثة'),
      sides: F('By sides', 'حسب الأضلاع'),
      angles: F('By angles', 'حسب الزوايا'),
      bad: F('Write three numbers, like 3 4 5', 'اكتب ثلاثة أرقام، مثل 3 4 5'),
      invalid: F('Those sides cannot make a triangle', 'هذه الأضلاع لا تصنع مثلثاً'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 3 || parts.slice(0, 3).some((n) => Number.isNaN(n) || n <= 0)) throw new Error(ctx.s('bad'));
      const [a, b, c] = parts.slice(0, 3).sort((x, y) => x - y);
      if (a + b <= c) throw new Error(ctx.s('invalid'));
      const sides = a === c ? 'equilateral' : a === b || b === c ? 'isosceles' : 'scalene';
      const longest = c * c, others = a * a + b * b;
      const angles = Math.abs(longest - others) < 1e-9 ? 'right' : longest > others ? 'obtuse' : 'acute';
      return out(`${sides}, ${angles}`, `${ctx.s('sides')}: ${sides}`, {
        name: 'triangle.txt',
        kv: [[ctx.s('sides'), sides], [ctx.s('angles'), angles]],
      });
    },
  }),

  'circle-sector': textTool({
    input: { rows: 2, placeholder: '10 45' },
    strings: {
      label: F('Radius and angle in degrees, like 10 45', 'نصف القطر والزاوية بالدرجات، مثل 10 45'),
      area: F('Sector area', 'مساحة القطاع'),
      arc: F('Arc length', 'طول القوس'),
      bad: F('Write a radius and an angle, like 10 45', 'اكتب نصف قطر وزاوية، مثل 10 45'),
      zero: F('The radius must be above zero', 'نصف القطر يجب أن يكون أكبر من صفر'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [r, deg] = parts;
      if (r <= 0) throw new Error(ctx.s('zero'));
      const rad = (deg * Math.PI) / 180;
      const area = 0.5 * r * r * rad;
      const arc = r * rad;
      return out(fmt(round2(area)), ctx.s('area') + ': ' + fmt(round2(area)), {
        name: 'sector.txt',
        kv: [[ctx.s('area'), fmt(round2(area))], [ctx.s('arc'), fmt(round2(arc))]],
      });
    },
  }),

  'sphere-volume': textTool({
    input: { rows: 2, placeholder: '5' },
    strings: {
      label: F('Radius', 'نصف القطر'),
      volume: F('Volume', 'الحجم'),
      surface: F('Surface area', 'مساحة السطح'),
      bad: F('Use a radius above zero', 'استخدم نصف قطر أكبر من صفر'),
    },
    run(text, o, ctx) {
      const r = num(text);
      if (!(r > 0)) throw new Error(ctx.s('bad'));
      const volume = (4 / 3) * Math.PI * r ** 3;
      const surface = 4 * Math.PI * r * r;
      return out(fmt(round2(volume)), ctx.s('volume') + ': ' + fmt(round2(volume)), {
        name: 'sphere.txt',
        kv: [[ctx.s('volume'), fmt(round2(volume))], [ctx.s('surface'), fmt(round2(surface))]],
      });
    },
  }),

  'cylinder-volume': textTool({
    input: { rows: 2, placeholder: '5 10' },
    strings: {
      label: F('Radius and height, like 5 10', 'نصف القطر والارتفاع، مثل 5 10'),
      volume: F('Volume', 'الحجم'),
      surface: F('Surface area', 'مساحة السطح'),
      bad: F('Write a radius and a height, like 5 10', 'اكتب نصف قطر وارتفاعاً، مثل 5 10'),
      zero: F('Both must be above zero', 'الاثنان يجب أن يكونا أكبر من صفر'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [r, h] = parts;
      if (r <= 0 || h <= 0) throw new Error(ctx.s('zero'));
      const volume = Math.PI * r * r * h;
      const surface = 2 * Math.PI * r * (r + h);
      return out(fmt(round2(volume)), ctx.s('volume') + ': ' + fmt(round2(volume)), {
        name: 'cylinder.txt',
        kv: [[ctx.s('volume'), fmt(round2(volume))], [ctx.s('surface'), fmt(round2(surface))]],
      });
    },
  }),

  'cone-volume': textTool({
    input: { rows: 2, placeholder: '5 10' },
    strings: {
      label: F('Radius and height, like 5 10', 'نصف القطر والارتفاع، مثل 5 10'),
      volume: F('Volume', 'الحجم'),
      slant: F('Slant height', 'الارتفاع المائل'),
      bad: F('Write a radius and a height, like 5 10', 'اكتب نصف قطر وارتفاعاً، مثل 5 10'),
      zero: F('Both must be above zero', 'الاثنان يجب أن يكونا أكبر من صفر'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [r, h] = parts;
      if (r <= 0 || h <= 0) throw new Error(ctx.s('zero'));
      const volume = (Math.PI * r * r * h) / 3;
      const slant = Math.hypot(r, h);
      return out(fmt(round2(volume)), ctx.s('volume') + ': ' + fmt(round2(volume)), {
        name: 'cone.txt',
        kv: [[ctx.s('volume'), fmt(round2(volume))], [ctx.s('slant'), fmt(round2(slant))]],
      });
    },
  }),

  'rectangle-diagonal': textTool({
    input: { rows: 2, placeholder: '4 3' },
    strings: {
      label: F('Width and height, like 4 3', 'العرض والارتفاع، مثل 4 3'),
      diagonal: F('Diagonal', 'القطر'),
      area: F('Area', 'المساحة'),
      bad: F('Write a width and a height, like 4 3', 'اكتب عرضاً وارتفاعاً، مثل 4 3'),
      zero: F('Both must be above zero', 'الاثنان يجب أن يكونا أكبر من صفر'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [w, h] = parts;
      if (w <= 0 || h <= 0) throw new Error(ctx.s('zero'));
      const d = Math.hypot(w, h);
      return out(fmt(d), ctx.s('diagonal') + ': ' + fmt(d), {
        name: 'diagonal.txt',
        kv: [[ctx.s('diagonal'), fmt(d)], [ctx.s('area'), fmt(w * h)]],
      });
    },
  }),

  'log-any-base': textTool({
    input: { rows: 2, placeholder: '1000 10' },
    strings: {
      label: F('Number and base, like 1000 10', 'العدد والأساس، مثل 1000 10'),
      result: F('Logarithm', 'اللوغاريتم'),
      natural: F('Natural log', 'اللوغاريتم الطبيعي'),
      bad: F('Write a number and a base, like 1000 10', 'اكتب عدداً وأساساً، مثل 1000 10'),
      invalid: F('The number must be positive and the base above zero and not one', 'العدد يجب أن يكون موجباً والأساس أكبر من صفر ولا يساوي واحداً'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [x, b] = parts;
      if (x <= 0 || b <= 0 || b === 1) throw new Error(ctx.s('invalid'));
      const r = Math.log(x) / Math.log(b);
      return out(fmt(round2(r)), ctx.s('result') + ': ' + fmt(round2(r)), {
        name: 'log.txt',
        kv: [[ctx.s('result'), fmt(round2(r))], [ctx.s('natural'), fmt(round2(Math.log(x)))]],
      });
    },
  }),

  'modular-inverse': textTool({
    input: { rows: 2, placeholder: '3 11' },
    strings: {
      label: F('Number and modulus, like 3 11', 'العدد والمعامل، مثل 3 11'),
      inverse: F('Inverse', 'المعكوس'),
      check: F('Check (a × inverse mod m)', 'التحقق (a × المعكوس)'),
      bad: F('Write two whole numbers, like 3 11', 'اكتب عددين صحيحين، مثل 3 11'),
      none: F('No inverse exists: they share a factor', 'لا معكوس موجود: بينهما قاسم مشترك'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => !Number.isInteger(n))) throw new Error(ctx.s('bad'));
      let [a, m] = parts;
      if (m < 2) throw new Error(ctx.s('bad'));
      a = ((a % m) + m) % m;
      let [old_r, r] = [a, m], [old_s, s] = [1, 0];
      while (r !== 0) {
        const q = Math.floor(old_r / r);
        [old_r, r] = [r, old_r - q * r];
        [old_s, s] = [s, old_s - q * s];
      }
      if (old_r !== 1) throw new Error(ctx.s('none'));
      const inv = ((old_s % m) + m) % m;
      return out(String(inv), ctx.s('inverse') + ': ' + inv, {
        name: 'inverse.txt',
        kv: [[ctx.s('inverse'), String(inv)], [ctx.s('check'), String((a * inv) % m)]],
      });
    },
  }),

  'mod-pow': textTool({
    input: { rows: 2, placeholder: '2 10 1000' },
    strings: {
      label: F('Base, exponent and modulus, like 2 10 1000', 'الأساس والأس والمعامل، مثل 2 10 1000'),
      result: F('Result', 'النتيجة'),
      bad: F('Write three whole numbers, like 2 10 1000', 'اكتب ثلاثة أعداد صحيحة، مثل 2 10 1000'),
      mod: F('The modulus must be at least 2', 'المعامل يجب أن يكون 2 على الأقل'),
      exp: F('The exponent cannot be negative', 'الأس لا يمكن أن يكون سالباً'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 3 || parts.some((n) => !Number.isInteger(n))) throw new Error(ctx.s('bad'));
      const [b, e, m] = parts;
      if (m < 2) throw new Error(ctx.s('mod'));
      if (e < 0) throw new Error(ctx.s('exp'));
      let result = 1n, base = BigInt(((b % m) + m) % m), exp = BigInt(e), mod = BigInt(m);
      while (exp > 0n) {
        if (exp & 1n) result = (result * base) % mod;
        base = (base * base) % mod;
        exp >>= 1n;
      }
      return out(String(result), ctx.s('result') + ': ' + result, { name: 'mod-pow.txt', kv: [[ctx.s('result'), String(result)]] });
    },
  }),

  'dice-probability': textTool({
    input: { rows: 2, placeholder: '2 7' },
    strings: {
      label: F('Dice and target total, like 2 7', 'عدد الأحجار والمجموع، مثل 2 7'),
      ways: F('Ways to roll it', 'عدد الطرق'),
      total: F('Possible rolls', 'الرميات الممكنة'),
      chance: F('Chance (%)', 'الاحتمال (%)'),
      bad: F('Write dice and a total, like 2 7', 'اكتب عدد أحجار ومجموعاً، مثل 2 7'),
      range: F('Use 1 to 6 dice and a total they can reach', 'استخدم من 1 إلى 6 أحجار ومجموعاً يمكن الوصول إليه'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => !Number.isInteger(n))) throw new Error(ctx.s('bad'));
      const [dice, target] = parts;
      if (dice < 1 || dice > 6 || target < dice || target > dice * 6) throw new Error(ctx.s('range'));
      const ways = new Array(dice * 6 + 1).fill(0);
      ways[0] = 1;
      let counts = [1];
      for (let d = 0; d < dice; d++) {
        const next = new Array(counts.length + 6).fill(0);
        counts.forEach((c, i) => {
          for (let face = 1; face <= 6; face++) next[i + face] += c;
        });
        counts = next;
      }
      const totalRolls = 6 ** dice;
      const hits = counts[target] || 0;
      const chance = Math.round((hits / totalRolls) * 10000) / 100;
      return out(String(chance), ctx.s('chance') + ': ' + chance, {
        name: 'dice.txt',
        kv: [[ctx.s('ways'), String(hits)], [ctx.s('total'), String(totalRolls)], [ctx.s('chance'), String(chance)]],
      });
    },
  }),

  'inflation-adjust': textTool({
    input: { rows: 2, placeholder: '1000' },
    strings: {
      label: F('Amount', 'المبلغ'),
      rate: F('Yearly inflation (%)', 'التضخم السنوي (%)'),
      years: F('Years', 'السنوات'),
      then: F('Needs then', 'المطلوب آنذاك'),
      lost: F('Buying power lost (%)', 'القوة الشرائية المفقودة (%)'),
      bad: F('Use an amount above zero', 'استخدم مبلغاً أكبر من صفر'),
    },
    options: [
      { name: 'rate', type: 'number', value: 10, min: 0, max: 100, label: F('Yearly inflation (%)', 'التضخم السنوي (%)') },
      { name: 'years', type: 'number', value: 5, min: 0, max: 100, label: F('Years', 'السنوات') },
    ],
    run(text, o, ctx) {
      const amount = num(text);
      if (!(amount > 0)) throw new Error(ctx.s('bad'));
      const rate = (Number(o.rate) || 0) / 100, years = Number(o.years) || 0;
      const then = amount * Math.pow(1 + rate, years);
      const lost = rate > 0 ? (1 - 1 / Math.pow(1 + rate, years)) * 100 : 0;
      return out(fmt(round2(then)), ctx.s('then') + ': ' + fmt(round2(then)), {
        name: 'inflation.txt',
        kv: [[ctx.s('then'), fmt(round2(then))], [ctx.s('lost'), fmt(round2(lost))]],
      });
    },
  }),

  'salary-raise': textTool({
    input: { rows: 2, placeholder: '15000' },
    strings: {
      label: F('Current monthly salary', 'الراتب الشهري الحالي'),
      percent: F('Raise (%)', 'نسبة الزيادة (%)'),
      monthly: F('New monthly', 'الشهري الجديد'),
      yearly: F('Extra per year', 'الزيادة السنوية'),
      bad: F('Use a salary above zero', 'استخدم راتباً أكبر من صفر'),
    },
    options: [{ name: 'percent', type: 'number', value: 10, min: 0, max: 500, label: F('Raise (%)', 'نسبة الزيادة (%)') }],
    run(text, o, ctx) {
      const salary = num(text);
      if (!(salary > 0)) throw new Error(ctx.s('bad'));
      const percent = Number(o.percent) || 0;
      const monthly = salary * (1 + percent / 100);
      return out(fmt(round2(monthly)), ctx.s('monthly') + ': ' + fmt(round2(monthly)), {
        name: 'raise.txt',
        kv: [[ctx.s('monthly'), fmt(round2(monthly))], [ctx.s('yearly'), fmt(round2((monthly - salary) * 12))]],
      });
    },
  }),

  'break-even': textTool({
    input: { rows: 2, placeholder: '5000' },
    strings: {
      label: F('Fixed costs', 'التكاليف الثابتة'),
      price: F('Price per unit', 'سعر الوحدة'),
      cost: F('Cost per unit', 'تكلفة الوحدة'),
      units: F('Units to break even', 'الوحدات للتعادل'),
      revenue: F('Revenue at that point', 'الإيراد عندها'),
      bad: F('Use fixed costs above zero', 'استخدم تكاليف ثابتة أكبر من صفر'),
      margin: F('The price must be above the unit cost', 'السعر يجب أن يكون أعلى من تكلفة الوحدة'),
    },
    options: [
      { name: 'price', type: 'number', value: 50, min: 0, max: 1000000, label: F('Price per unit', 'سعر الوحدة') },
      { name: 'cost', type: 'number', value: 30, min: 0, max: 1000000, label: F('Cost per unit', 'تكلفة الوحدة') },
    ],
    run(text, o, ctx) {
      const fixed = num(text);
      const price = Number(o.price) || 0, cost = Number(o.cost) || 0;
      if (!(fixed > 0)) throw new Error(ctx.s('bad'));
      const margin = price - cost;
      if (margin <= 0) throw new Error(ctx.s('margin'));
      const units = Math.ceil(fixed / margin);
      return out(String(units), ctx.s('units') + ': ' + units, {
        name: 'break-even.txt',
        kv: [[ctx.s('units'), String(units)], [ctx.s('revenue'), fmt(round2(units * price))]],
      });
    },
  }),

  'tax-add': textTool({
    input: { rows: 2, placeholder: '100' },
    strings: {
      label: F('Amount before tax', 'المبلغ قبل الضريبة'),
      rate: F('Tax (%)', 'الضريبة (%)'),
      tax: F('Tax', 'الضريبة'),
      total: F('Total', 'الإجمالي'),
      bad: F('Use an amount above zero', 'استخدم مبلغاً أكبر من صفر'),
    },
    options: [{ name: 'rate', type: 'number', value: 14, min: 0, max: 100, label: F('Tax (%)', 'الضريبة (%)') }],
    run(text, o, ctx) {
      const amount = num(text);
      if (!(amount > 0)) throw new Error(ctx.s('bad'));
      const rate = Number(o.rate) || 0;
      const tax = (amount * rate) / 100;
      return out(fmt(round2(amount + tax)), ctx.s('total') + ': ' + fmt(round2(amount + tax)), {
        name: 'with-tax.txt',
        kv: [[ctx.s('tax'), fmt(round2(tax))], [ctx.s('total'), fmt(round2(amount + tax))]],
      });
    },
  }),

  'tax-remove': textTool({
    input: { rows: 2, placeholder: '114' },
    strings: {
      label: F('Amount including tax', 'المبلغ شامل الضريبة'),
      rate: F('Tax (%)', 'الضريبة (%)'),
      net: F('Before tax', 'قبل الضريبة'),
      tax: F('The tax inside it', 'الضريبة داخله'),
      bad: F('Use an amount above zero', 'استخدم مبلغاً أكبر من صفر'),
      rate0: F('The tax rate must be above zero', 'نسبة الضريبة يجب أن تكون أكبر من صفر'),
    },
    options: [{ name: 'rate', type: 'number', value: 14, min: 0, max: 100, label: F('Tax (%)', 'الضريبة (%)') }],
    run(text, o, ctx) {
      const gross = num(text);
      const rate = Number(o.rate) || 0;
      if (!(gross > 0)) throw new Error(ctx.s('bad'));
      if (rate <= 0) throw new Error(ctx.s('rate0'));
      const net = gross / (1 + rate / 100);
      return out(fmt(round2(net)), ctx.s('net') + ': ' + fmt(round2(net)), {
        name: 'before-tax.txt',
        kv: [[ctx.s('net'), fmt(round2(net))], [ctx.s('tax'), fmt(round2(gross - net))]],
      });
    },
  }),
};
