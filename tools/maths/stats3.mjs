/* tools/maths/stats3.mjs — spread, trend and shape: z-scores, averages, regression, matrices. */
import { textTool, out, F } from '../_kit.mjs';

const trim = (n) => String(Math.round(n * 1e6) / 1e6);
const list = (t) => String(t).split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean).map(Number);
const need = (t, ctx, n) => {
  const v = list(t);
  if (!v.length || v.some((x) => !Number.isFinite(x))) throw new Error(ctx.s('bad'));
  if (n && v.length < n) throw new Error(ctx.s('few'));
  return v;
};

export const tools = {
  'z-score': textTool({
    input: { rows: 2, placeholder: '75' },
    strings: {
      label: F('A value', 'قيمة'),
      mean: F('Mean of the group', 'متوسط المجموعة'),
      sd: F('Standard deviation', 'الانحراف المعياري'),
      score: F('Z-score', 'الدرجة المعيارية'),
      above: F('Above the mean', 'أعلى من المتوسط'),
      below: F('Below the mean', 'أقل من المتوسط'),
      bad: F('Use a number for the value', 'استخدم رقماً للقيمة'),
      zero: F('The standard deviation cannot be zero', 'الانحراف المعياري لا يمكن أن يكون صفراً'),
    },
    options: [
      { name: 'mean', type: 'number', value: '70', label: F('Mean of the group', 'متوسط المجموعة') },
      { name: 'sd', type: 'number', value: '10', label: F('Standard deviation', 'الانحراف المعياري') },
    ],
    run(text, o, ctx) {
      const v = Number(String(text).trim());
      if (!Number.isFinite(v)) throw new Error(ctx.s('bad'));
      const mean = Number(o.mean || 0), sd = Number(o.sd || 0);
      if (!sd) throw new Error(ctx.s('zero'));
      const z = (v - mean) / sd;
      return out(trim(z), z >= 0 ? ctx.s('above') : ctx.s('below'), {
        name: 'z-score.txt', kv: [[ctx.s('score'), trim(z)], [ctx.s('mean'), trim(mean)], [ctx.s('sd'), trim(sd)]],
      });
    },
  }),

  'weighted-average': textTool({
    input: { rows: 6, placeholder: '80 2\n90 1\n70 3' },
    strings: {
      label: F('One row per item: value and weight', 'سطر لكل عنصر: القيمة والوزن'),
      average: F('Weighted average', 'المتوسط المرجح'),
      weights: F('Total weight', 'مجموع الأوزان'),
      items: F('Items', 'العناصر'),
      bad: F('Each row needs a value and a weight, like 80 2', 'كل سطر يحتاج قيمة ووزناً، مثل 80 2'),
      zero: F('The weights add up to zero', 'مجموع الأوزان صفر'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!rows.length) throw new Error(ctx.s('bad'));
      let sum = 0, weight = 0;
      for (const row of rows) {
        const p = row.split(/[\s,]+/).map(Number);
        if (p.length !== 2 || p.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
        sum += p[0] * p[1];
        weight += p[1];
      }
      if (!weight) throw new Error(ctx.s('zero'));
      return out(trim(sum / weight), ctx.s('average'), {
        name: 'average.txt', kv: [[ctx.s('average'), trim(sum / weight)], [ctx.s('weights'), trim(weight)], [ctx.s('items'), String(rows.length)]],
      });
    },
  }),

  correlation: textTool({
    input: { rows: 6, placeholder: '1 2\n2 4\n3 5\n4 8' },
    strings: {
      label: F('One row per point: x and y', 'سطر لكل نقطة: x و y'),
      r: F('Correlation r', 'معامل الارتباط r'),
      strength: F('Strength', 'القوة'),
      strong: F('Strong', 'قوي'),
      moderate: F('Moderate', 'متوسط'),
      weak: F('Weak', 'ضعيف'),
      points: F('Points', 'النقاط'),
      bad: F('Each row needs two numbers, x and y', 'كل سطر يحتاج رقمين: x و y'),
      few: F('Give me at least three points', 'أعطني ثلاث نقاط على الأقل'),
      flat: F('One of the columns never changes, so r is undefined', 'أحد العمودين لا يتغير، فلا يمكن حساب r'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const pts = rows.map((r) => r.split(/[\s,]+/).map(Number));
      if (!pts.length || pts.some((p) => p.length !== 2 || p.some((n) => !Number.isFinite(n)))) throw new Error(ctx.s('bad'));
      if (pts.length < 3) throw new Error(ctx.s('few'));
      const mx = pts.reduce((n, p) => n + p[0], 0) / pts.length;
      const my = pts.reduce((n, p) => n + p[1], 0) / pts.length;
      let sxy = 0, sxx = 0, syy = 0;
      for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
      if (!sxx || !syy) throw new Error(ctx.s('flat'));
      const r = sxy / Math.sqrt(sxx * syy);
      const a = Math.abs(r);
      const strength = a >= 0.7 ? ctx.s('strong') : a >= 0.4 ? ctx.s('moderate') : ctx.s('weak');
      return out(trim(r), strength, { name: 'correlation.txt', kv: [[ctx.s('r'), trim(r)], [ctx.s('strength'), strength], [ctx.s('points'), String(pts.length)]] });
    },
  }),

  'linear-regression': textTool({
    input: { rows: 6, placeholder: '1 2\n2 4\n3 5\n4 8' },
    strings: {
      label: F('One row per point: x and y', 'سطر لكل نقطة: x و y'),
      slope: F('Slope', 'الميل'),
      intercept: F('Intercept', 'التقاطع'),
      r2: F('R squared', 'مربع R'),
      equation: F('Equation', 'المعادلة'),
      bad: F('Each row needs two numbers, x and y', 'كل سطر يحتاج رقمين: x و y'),
      few: F('Give me at least two points', 'أعطني نقطتين على الأقل'),
      flat: F('All the x values are the same, so there is no line', 'كل قيم x متساوية، فلا يوجد خط'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const pts = rows.map((r) => r.split(/[\s,]+/).map(Number));
      if (!pts.length || pts.some((p) => p.length !== 2 || p.some((n) => !Number.isFinite(n)))) throw new Error(ctx.s('bad'));
      if (pts.length < 2) throw new Error(ctx.s('few'));
      const n = pts.length;
      const mx = pts.reduce((s, p) => s + p[0], 0) / n;
      const my = pts.reduce((s, p) => s + p[1], 0) / n;
      let sxy = 0, sxx = 0, syy = 0;
      for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
      if (!sxx) throw new Error(ctx.s('flat'));
      const m = sxy / sxx;
      const b = my - m * mx;
      const r2 = syy ? (sxy * sxy) / (sxx * syy) : 1;
      return out(`y = ${trim(m)}x ${b < 0 ? '-' : '+'} ${trim(Math.abs(b))}`, ctx.s('equation'), {
        name: 'regression.txt',
        kv: [[ctx.s('slope'), trim(m)], [ctx.s('intercept'), trim(b)], [ctx.s('r2'), trim(r2)], [ctx.s('equation'), `y = ${trim(m)}x ${b < 0 ? '-' : '+'} ${trim(Math.abs(b))}`]],
      });
    },
  }),

  'moving-average': textTool({
    input: { rows: 8, placeholder: '10, 12, 14, 13, 15, 18, 17' },
    strings: {
      label: F('Your numbers', 'أرقامك'),
      window: F('Window size', 'حجم النافذة'),
      values: F('Smoothed values', 'القيم الممهدة'),
      count: F('Values', 'القيم'),
      bad: F('Use numbers only', 'استخدم أرقاماً فقط'),
      few: F('Give me at least as many numbers as the window', 'أعطني أرقاماً بعدد النافذة على الأقل'),
      range: F('Use a window between 2 and 100', 'استخدم نافذة بين 2 و100'),
    },
    options: [{ name: 'window', type: 'number', value: '3', label: F('Window size', 'حجم النافذة') }],
    run(text, o, ctx) {
      const v = need(text, ctx, 2);
      const w = Number(o.window || 3);
      if (w < 2 || w > 100) throw new Error(ctx.s('range'));
      if (v.length < w) throw new Error(ctx.s('few'));
      const res = [];
      for (let i = 0; i + w <= v.length; i++) {
        const slice = v.slice(i, i + w);
        res.push(trim(slice.reduce((a, b) => a + b, 0) / w));
      }
      return out(res.join('\n'), ctx.s('count', { n: res.length }), { name: 'moving-average.txt', kv: [[ctx.s('count'), String(res.length)], [ctx.s('window'), String(w)]] });
    },
  }),

  'matrix-determinant': textTool({
    input: { rows: 4, placeholder: '1 2\n3 4' },
    strings: {
      label: F('Rows of the matrix, one per line', 'صفوف المصفوفة، سطر لكل صف'),
      det: F('Determinant', 'المحدد'),
      size: F('Size', 'الحجم'),
      bad: F('Use a 2x2 or 3x3 matrix with numbers only', 'استخدم مصفوفة 2x2 أو 3x3 بأرقام فقط'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[\s,]+/).map(Number));
      const n = rows.length;
      if ((n !== 2 && n !== 3) || rows.some((r) => r.length !== n || r.some((x) => !Number.isFinite(x)))) throw new Error(ctx.s('bad'));
      let det;
      if (n === 2) det = rows[0][0] * rows[1][1] - rows[0][1] * rows[1][0];
      else {
        const [[a, b, c], [d, e, f], [g, h, i]] = rows;
        det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
      }
      return out(trim(det), ctx.s('det'), { name: 'determinant.txt', kv: [[ctx.s('det'), trim(det)], [ctx.s('size'), `${n}x${n}`]] });
    },
  }),

  'matrix-multiply': textTool({
    input: { rows: 6, placeholder: '1 2\n3 4\n---\n5 6\n7 8' },
    strings: {
      label: F('Two matrices, a line of --- between them', 'مصفوفتان، وبينهما سطر ---'),
      result: F('Product', 'الناتج'),
      shape: F('Shape', 'الأبعاد'),
      bad: F('Use numbers only, with a --- line between the two matrices', 'استخدم أرقاماً فقط، مع سطر --- بين المصفوفتين'),
      mismatch: F('The columns of the first must match the rows of the second', 'أعمدة الأولى يجب أن تساوي صفوف الثانية'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/^\s*---\s*$/m);
      if (parts.length !== 2) throw new Error(ctx.s('bad'));
      const grid = (s) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[\s,]+/).map(Number));
      const A = grid(parts[0]), B = grid(parts[1]);
      if (!A.length || !B.length || [...A, ...B].some((r) => r.some((x) => !Number.isFinite(x)))) throw new Error(ctx.s('bad'));
      if (A.some((r) => r.length !== A[0].length) || B.some((r) => r.length !== B[0].length)) throw new Error(ctx.s('bad'));
      if (A[0].length !== B.length) throw new Error(ctx.s('mismatch'));
      const C = A.map((row) => B[0].map((_, j) => row.reduce((sum, x, k) => sum + x * B[k][j], 0)));
      return out(C.map((r) => r.map(trim).join('  ')).join('\n'), ctx.s('result'), {
        name: 'product.txt', kv: [[ctx.s('shape'), `${A.length}x${B[0].length}`]],
      });
    },
  }),

  'odds-convert': textTool({
    input: { rows: 2, placeholder: '3 1' },
    strings: {
      label: F('Odds as two numbers, for example 3 1', 'الاحتمالات كرقمين، مثل 3 1'),
      probability: F('Probability', 'الاحتمال'),
      percent: F('Percent', 'النسبة'),
      decimal: F('Decimal odds', 'الاحتمالات العشرية'),
      against: F('Odds against', 'الاحتمالات ضد'),
      bad: F('Use two numbers like 3 1', 'استخدم رقمين مثل 3 1'),
      zero: F('Both numbers cannot be zero', 'لا يمكن أن يكون الرقمان صفراً'),
    },
    run(text, o, ctx) {
      const p = String(text).trim().split(/[\s,:/-]+/).map(Number);
      if (p.length !== 2 || p.some((n) => !Number.isFinite(n) || n < 0)) throw new Error(ctx.s('bad'));
      const [a, b] = p;
      if (!a && !b) throw new Error(ctx.s('zero'));
      const prob = a / (a + b);
      return out(`${trim(prob * 100)}%`, ctx.s('probability'), {
        name: 'odds.txt',
        kv: [[ctx.s('probability'), trim(prob)], [ctx.s('percent'), `${trim(prob * 100)}%`], [ctx.s('decimal'), trim(1 / prob)], [ctx.s('against'), `${b}:${a}`]],
      });
    },
  }),

  'fuel-cost': textTool({
    input: { rows: 2, placeholder: '420' },
    strings: {
      label: F('Distance in kilometres', 'المسافة بالكيلومترات'),
      consumption: F('Litres per 100 km', 'لتر لكل 100 كم'),
      price: F('Price per litre', 'سعر اللتر'),
      litres: F('Litres needed', 'اللترات المطلوبة'),
      cost: F('Fuel cost', 'تكلفة الوقود'),
      perKm: F('Cost per km', 'التكلفة لكل كم'),
      bad: F('Use a positive distance', 'استخدم مسافة موجبة'),
    },
    options: [
      { name: 'consumption', type: 'number', value: '7.5', label: F('Litres per 100 km', 'لتر لكل 100 كم') },
      { name: 'price', type: 'number', value: '15', label: F('Price per litre', 'سعر اللتر') },
    ],
    run(text, o, ctx) {
      const km = Number(String(text).trim());
      if (!Number.isFinite(km) || km <= 0) throw new Error(ctx.s('bad'));
      const per100 = Number(o.consumption || 0), price = Number(o.price || 0);
      const litres = (km / 100) * per100;
      const cost = litres * price;
      return out(trim(cost), ctx.s('cost'), {
        name: 'fuel.txt',
        kv: [[ctx.s('litres'), trim(litres)], [ctx.s('cost'), trim(cost)], [ctx.s('perKm'), trim(cost / km)]],
      });
    },
  }),

  'unit-price': textTool({
    input: { rows: 4, placeholder: '500 12.00\n1000 20.00' },
    strings: {
      label: F('One row per pack: size and price', 'سطر لكل عبوة: الحجم والسعر'),
      best: F('Best value', 'الأفضل قيمة'),
      perUnit: F('Price per unit', 'السعر لكل وحدة'),
      packs: F('Packs', 'العبوات'),
      bad: F('Each row needs a size and a price, like 500 12.00', 'كل سطر يحتاج حجماً وسعراً، مثل 500 12.00'),
      zero: F('Sizes must be above zero', 'الأحجام يجب أن تكون أكبر من صفر'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const packs = rows.map((r) => r.split(/[\s,]+/).map(Number));
      if (!packs.length || packs.some((p) => p.length !== 2 || p.some((n) => !Number.isFinite(n)))) throw new Error(ctx.s('bad'));
      if (packs.some((p) => p[0] <= 0)) throw new Error(ctx.s('zero'));
      const units = packs.map(([size, price], i) => ({ i: i + 1, size, price, per: price / size }));
      const best = units.reduce((a, b) => (b.per < a.per ? b : a));
      return out(`${ctx.s('best')}: #${best.i} at ${trim(best.per)}`, ctx.s('best'), {
        name: 'unit-price.txt',
        table: { headers: ['#', ctx.s('perUnit')], rows: units.map((u) => [String(u.i), trim(u.per)]) },
        kv: [[ctx.s('best'), `#${best.i}`], [ctx.s('perUnit'), trim(best.per)], [ctx.s('packs'), String(packs.length)]],
      });
    },
  }),

  'scale-convert': textTool({
    input: { rows: 2, placeholder: '5' },
    strings: {
      label: F('Measured length on the map', 'الطول المقاس على الخريطة'),
      scale: F('Scale, 1 to', 'المقياس، 1 إلى'),
      unit: F('Unit', 'الوحدة'),
      km: F('Kilometres', 'كيلومترات'),
      m: F('Metres', 'أمتار'),
      cm: F('Centimetres', 'سنتيمترات'),
      real: F('Real distance', 'المسافة الحقيقية'),
      bad: F('Use a positive measured length', 'استخدم طولاً مقاساً موجباً'),
    },
    options: [
      { name: 'scale', type: 'number', value: '50000', label: F('Scale, 1 to', 'المقياس، 1 إلى') },
      { name: 'unit', type: 'select', value: 'cm', label: F('Unit', 'الوحدة'), options: [{ value: 'cm', label: F('Centimetres', 'سنتيمترات') }, { value: 'mm', label: F('Millimetres', 'ملليمترات') }] },
    ],
    run(text, o, ctx) {
      const measured = Number(String(text).trim());
      if (!Number.isFinite(measured) || measured <= 0) throw new Error(ctx.s('bad'));
      const scale = Number(o.scale || 50000);
      const realCm = o.unit === 'mm' ? (measured * scale) / 10 : measured * scale;
      return out(`${trim(realCm / 100000)} km`, ctx.s('real'), {
        name: 'scale.txt',
        kv: [[ctx.s('km'), trim(realCm / 100000)], [ctx.s('m'), trim(realCm / 100)], [ctx.s('cm'), trim(realCm)]],
      });
    },
  }),

  'prime-factorise': textTool({
    input: { rows: 2, placeholder: '360' },
    strings: {
      label: F('A whole number from 2 to a million', 'عدد صحيح من 2 إلى مليون'),
      factors: F('Prime factors', 'العوامل الأولية'),
      count: F('Factors', 'العوامل'),
      bad: F('Use a whole number between 2 and 1000000', 'استخدم عدداً صحيحاً بين 2 و1000000'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim());
      if (!Number.isInteger(n) || n < 2 || n > 1000000) throw new Error(ctx.s('bad'));
      let rest = n;
      const factors = [];
      for (let p = 2; p * p <= rest; p++) {
        while (rest % p === 0) { factors.push(p); rest /= p; }
      }
      if (rest > 1) factors.push(rest);
      const counts = new Map();
      for (const f of factors) counts.set(f, (counts.get(f) || 0) + 1);
      const pretty = [...counts.entries()].map(([f, c]) => (c > 1 ? `${f}^${c}` : String(f))).join(' x ');
      return out(pretty, ctx.s('factors'), {
        name: 'factors.txt', kv: [[ctx.s('factors'), pretty], [ctx.s('count'), String(factors.length)]],
      });
    },
  }),

  'divisors-list': textTool({
    input: { rows: 2, placeholder: '36' },
    strings: {
      label: F('A whole number', 'عدد صحيح'),
      divisors: F('Divisors', 'القواسم'),
      count: F('Count', 'العدد'),
      sum: F('Sum', 'المجموع'),
      perfect: F('Perfect number', 'عدد تام'),
      yes: F('Yes', 'نعم'),
      no: F('No', 'لا'),
      bad: F('Use a whole number between 1 and 10000000', 'استخدم عدداً صحيحاً بين 1 و10000000'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim());
      if (!Number.isInteger(n) || n < 1 || n > 10000000) throw new Error(ctx.s('bad'));
      const divs = [];
      for (let i = 1; i * i <= n; i++) {
        if (n % i === 0) { divs.push(i); if (i !== n / i) divs.push(n / i); }
      }
      divs.sort((a, b) => a - b);
      const sum = divs.reduce((a, b) => a + b, 0);
      const proper = sum - n;
      return out(divs.join(', '), ctx.s('divisors'), {
        name: 'divisors.txt',
        kv: [[ctx.s('count'), String(divs.length)], [ctx.s('sum'), String(sum)], [ctx.s('perfect'), proper === n ? ctx.s('yes') : ctx.s('no')]],
      });
    },
  }),

  modulo: textTool({
    input: { rows: 2, placeholder: '17 5' },
    strings: {
      label: F('Two whole numbers: a and b', 'عددان صحيحان: a و b'),
      remainder: F('Remainder', 'الباقي'),
      quotient: F('Quotient', 'حاصل القسمة'),
      positive: F('Positive remainder', 'الباقي الموجب'),
      bad: F('Use two whole numbers like 17 5', 'استخدم عددين صحيحين مثل 17 5'),
      zero: F('The second number cannot be zero', 'الرقم الثاني لا يمكن أن يكون صفراً'),
    },
    run(text, o, ctx) {
      const p = String(text).trim().split(/[\s,]+/).map(Number);
      if (p.length !== 2 || p.some((n) => !Number.isInteger(n))) throw new Error(ctx.s('bad'));
      const [a, b] = p;
      if (!b) throw new Error(ctx.s('zero'));
      const rem = a % b;
      const pos = ((a % b) + b) % b;
      return out(String(rem), ctx.s('remainder'), {
        name: 'modulo.txt',
        kv: [[ctx.s('remainder'), String(rem)], [ctx.s('positive'), String(pos)], [ctx.s('quotient'), String(Math.trunc(a / b))]],
      });
    },
  }),
};

export default tools;
