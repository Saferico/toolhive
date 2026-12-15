/* tools/maths/stats4.mjs — averages, spread, angles, bearings, polar and time arithmetic. */
import { textTool, out, F } from '../_kit.mjs';

const nums = (t) => String(t).split(/[\s,]+/).filter(Boolean).map(Number);
const num = (t) => Number(String(t).trim().replace(/[,\s]/g, ''));
const fmt = (n) => String(Math.round(n * 1e6) / 1e6);
const round2 = (n) => Math.round(n * 100) / 100;

const listTool = (spec) => textTool({
  input: { rows: 4, placeholder: spec.placeholder },
  strings: {
    label: F('Numbers, separated by spaces or commas', 'أرقام مفصولة بمسافات أو فواصل'),
    result: F(spec.resultEn, spec.resultAr),
    count: F('Numbers', 'الأرقام'),
    bad: F('Write at least one number', 'اكتب رقماً واحداً على الأقل'),
    positive: F('Every number must be above zero', 'كل الأرقام يجب أن تكون أكبر من صفر'),
  },
  run(text, o, ctx) {
    const list = nums(text);
    if (!list.length || list.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
    if (spec.positive && list.some((n) => n <= 0)) throw new Error(ctx.s('positive'));
    const r = spec.fn(list);
    return out(fmt(round2(r)), ctx.s('result') + ': ' + fmt(round2(r)), {
      name: `${spec.slug}.txt`,
      kv: [[ctx.s('result'), fmt(round2(r))], [ctx.s('count'), String(list.length)]],
    });
  },
});

export const tools = {
  'mean-absolute-deviation': listTool({
    slug: 'mad', placeholder: '1 2 3 4',
    resultEn: 'Mean absolute deviation', resultAr: 'متوسط الانحراف المطلق',
    fn: (list) => {
      const mean = list.reduce((a, b) => a + b, 0) / list.length;
      return list.reduce((a, b) => a + Math.abs(b - mean), 0) / list.length;
    },
  }),

  'geometric-mean': listTool({
    slug: 'geometric-mean', placeholder: '2 8', positive: true,
    resultEn: 'Geometric mean', resultAr: 'المتوسط الهندسي',
    fn: (list) => Math.exp(list.reduce((a, b) => a + Math.log(b), 0) / list.length),
  }),

  'harmonic-mean': listTool({
    slug: 'harmonic-mean', placeholder: '40 60', positive: true,
    resultEn: 'Harmonic mean', resultAr: 'المتوسط التوافقي',
    fn: (list) => list.length / list.reduce((a, b) => a + 1 / b, 0),
  }),

  'mean-vs-median': textTool({
    input: { rows: 4, placeholder: '1 2 3 100' },
    strings: {
      label: F('Numbers, separated by spaces or commas', 'أرقام مفصولة بمسافات أو فواصل'),
      mean: F('Mean', 'المتوسط'),
      median: F('Median', 'الوسيط'),
      skew: F('The mean sits', 'المتوسط يقع'),
      above: F('Above the median, so a few large values pull it up', 'أعلى من الوسيط، فقيم كبيرة قليلة تسحبه لأعلى'),
      below: F('Below the median, so a few small values pull it down', 'أقل من الوسيط، فقيم صغيرة قليلة تسحبه لأسفل'),
      same: F('Level with the median', 'مستوٍ مع الوسيط'),
      bad: F('Write at least one number', 'اكتب رقماً واحداً على الأقل'),
    },
    run(text, o, ctx) {
      const list = nums(text);
      if (!list.length || list.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const sorted = [...list].sort((a, b) => a - b);
      const mid = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      const mean = list.reduce((a, b) => a + b, 0) / list.length;
      const skew = Math.abs(mean - mid) < 1e-9 ? ctx.s('same') : mean > mid ? ctx.s('above') : ctx.s('below');
      return out(fmt(round2(mean)), `${ctx.s('mean')}: ${fmt(round2(mean))}`, {
        name: 'mean-median.txt',
        kv: [[ctx.s('mean'), fmt(round2(mean))], [ctx.s('median'), fmt(round2(mid))], [ctx.s('skew'), skew]],
      });
    },
  }),

  'percentage-points': textTool({
    input: { rows: 2, placeholder: '12 15' },
    strings: {
      label: F('Two percentages, like 12 15', 'نسبتان مئويتان، مثل 12 15'),
      points: F('Difference in points', 'الفرق بالنقاط'),
      relative: F('Relative change (%)', 'التغير النسبي (%)'),
      bad: F('Write two percentages, like 12 15', 'اكتب نسبتين، مثل 12 15'),
      zero: F('The first percentage cannot be zero', 'النسبة الأولى لا يمكن أن تكون صفراً'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [a, b] = parts;
      if (a === 0) throw new Error(ctx.s('zero'));
      const points = b - a;
      const relative = ((b - a) / Math.abs(a)) * 100;
      return out(fmt(round2(points)), ctx.s('points') + ': ' + fmt(round2(points)), {
        name: 'points.txt',
        kv: [[ctx.s('points'), fmt(round2(points))], [ctx.s('relative'), fmt(round2(relative))]],
      });
    },
  }),

  'time-add-minutes': textTool({
    input: { rows: 2, placeholder: '09:30' },
    strings: {
      label: F('A time, as 09:30', 'وقت بالشكل 09:30'),
      minutes: F('Minutes to add', 'الدقائق المضافة'),
      result: F('Result', 'النتيجة'),
      day: F('Days later', 'أيام لاحقاً'),
      bad: F('Use a time like 09:30', 'استخدم وقتاً مثل 09:30'),
    },
    options: [{ name: 'minutes', type: 'number', value: 45, min: -100000, max: 100000, label: F('Minutes to add', 'الدقائق المضافة') }],
    run(text, o, ctx) {
      const m = String(text).trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!m) throw new Error(ctx.s('bad'));
      const start = Number(m[1]) * 60 + Number(m[2]);
      if (Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(ctx.s('bad'));
      const total = start + (Number(o.minutes) || 0);
      const days = Math.floor(total / 1440);
      const inDay = ((total % 1440) + 1440) % 1440;
      const hh = String(Math.floor(inDay / 60)).padStart(2, '0');
      const mm = String(inDay % 60).padStart(2, '0');
      const body = `${hh}:${mm}`;
      return out(body, ctx.s('result') + ': ' + body, { name: 'time.txt', kv: [[ctx.s('result'), body], [ctx.s('day'), String(days)]] });
    },
  }),

  'angle-normalize': textTool({
    input: { rows: 2, placeholder: '400' },
    strings: {
      label: F('An angle in degrees', 'زاوية بالدرجات'),
      normal: F('Between 0 and 360', 'بين 0 و360'),
      signed: F('Between -180 and 180', 'بين -180 و180'),
      bad: F('Use a number of degrees', 'استخدم عدداً من الدرجات'),
    },
    run(text, o, ctx) {
      const deg = num(text);
      if (Number.isNaN(deg)) throw new Error(ctx.s('bad'));
      const normal = ((deg % 360) + 360) % 360;
      const signed = ((normal + 180) % 360) - 180;
      return out(fmt(normal), ctx.s('normal') + ': ' + fmt(normal), {
        name: 'angle.txt',
        kv: [[ctx.s('normal'), fmt(normal)], [ctx.s('signed'), fmt(signed)]],
      });
    },
  }),

  'bearing-between-points': textTool({
    input: { rows: 3, placeholder: '31.2 29.9\n30.0 31.2' },
    strings: {
      label: F('Two points, one per line: latitude longitude', 'نقطتان، سطر لكل نقطة: خط العرض وخط الطول'),
      bearing: F('Bearing', 'الاتجاه'),
      distance: F('Distance (km)', 'المسافة (كم)'),
      bad: F('Write two points, like 31.2 29.9 and 30.0 31.2', 'اكتب نقطتين، مثل 31.2 29.9 و 30.0 31.2'),
      range: F('Latitude must be within 90 and longitude within 180', 'خط العرض داخل 90 وخط الطول داخل 180'),
    },
    run(text, o, ctx) {
      const pts = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[\s,]+/).filter(Boolean).map(Number));
      if (pts.length !== 2 || pts.some((p) => p.length < 2 || p.some((n) => Number.isNaN(n)))) throw new Error(ctx.s('bad'));
      const [[lat1, lon1], [lat2, lon2]] = pts;
      if (Math.abs(lat1) > 90 || Math.abs(lat2) > 90 || Math.abs(lon1) > 180 || Math.abs(lon2) > 180) throw new Error(ctx.s('range'));
      const rad = Math.PI / 180;
      const φ1 = lat1 * rad, φ2 = lat2 * rad, Δλ = (lon2 - lon1) * rad;
      const y = Math.sin(Δλ) * Math.cos(φ2);
      const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
      const bearing = (Math.atan2(y, x) / rad + 360) % 360;
      const R = 6371;
      const d = 2 * R * Math.asin(Math.sqrt(Math.sin((φ2 - φ1) / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2));
      return out(fmt(round2(bearing)), ctx.s('bearing') + ': ' + fmt(round2(bearing)), {
        name: 'bearing.txt',
        kv: [[ctx.s('bearing'), fmt(round2(bearing))], [ctx.s('distance'), fmt(round2(d))]],
      });
    },
  }),

  'rectangular-to-polar': textTool({
    input: { rows: 2, placeholder: '3 4' },
    strings: {
      label: F('x and y, like 3 4', 'س و ص، مثل 3 4'),
      r: F('Radius', 'نصف القطر'),
      theta: F('Angle (degrees)', 'الزاوية (درجات)'),
      bad: F('Write two numbers, like 3 4', 'اكتب رقمين، مثل 3 4'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [x, y] = parts;
      const r = Math.hypot(x, y);
      const theta = (Math.atan2(y, x) * 180) / Math.PI;
      return out(`${fmt(round2(r))}, ${fmt(round2(theta))}`, ctx.s('r') + ': ' + fmt(round2(r)), {
        name: 'polar.txt',
        kv: [[ctx.s('r'), fmt(round2(r))], [ctx.s('theta'), fmt(round2(theta))]],
      });
    },
  }),

  'polar-to-rectangular': textTool({
    input: { rows: 2, placeholder: '5 53.13' },
    strings: {
      label: F('Radius and angle in degrees, like 5 53.13', 'نصف القطر والزاوية بالدرجات، مثل 5 53.13'),
      x: F('x', 'س'),
      y: F('y', 'ص'),
      bad: F('Write a radius and an angle, like 5 53.13', 'اكتب نصف قطر وزاوية، مثل 5 53.13'),
    },
    run(text, o, ctx) {
      const parts = nums(text);
      if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) throw new Error(ctx.s('bad'));
      const [r, deg] = parts;
      const rad = (deg * Math.PI) / 180;
      const x = r * Math.cos(rad), y = r * Math.sin(rad);
      return out(`${fmt(round2(x))}, ${fmt(round2(y))}`, ctx.s('x') + ': ' + fmt(round2(x)), {
        name: 'rectangular.txt',
        kv: [[ctx.s('x'), fmt(round2(x))], [ctx.s('y'), fmt(round2(y))]],
      });
    },
  }),
};
