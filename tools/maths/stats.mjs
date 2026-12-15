/* tools/maths/stats.mjs — the numbers behind a list of numbers. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const round = (n, d = 4) => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};

export function stats(values) {
  const n = values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  const top = Math.max(...counts.values());
  const modes = top > 1 ? [...counts.entries()].filter(([, c]) => c === top).map(([v]) => v).sort((a, b) => a - b) : [];
  const variance = n > 1 ? values.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1) : 0;
  const q = (p) => {
    const pos = (n - 1) * p;
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  };
  return {
    n, sum, mean, median, modes, variance, stdev: Math.sqrt(variance),
    min: sorted[0], max: sorted[n - 1], q1: q(0.25), q3: q(0.75),
  };
}

export const tools = {
  statistics: {
    strings: {
      label: F('Numbers, separated by commas, spaces or new lines', 'أرقام مفصولة بفواصل أو مسافات أو أسطر'),
      run: F('Work it out', 'احسب'),
      done: F('{n} numbers', '{n} عدداً'),
      bad: F('Enter at least two numbers', 'أدخل رقمين على الأقل'),
      count: F('Count', 'العدد'),
      sum: F('Sum', 'المجموع'),
      mean: F('Mean', 'المتوسط'),
      median: F('Median', 'الوسيط'),
      mode: F('Mode', 'المنوال'),
      min: F('Smallest', 'الأصغر'),
      max: F('Largest', 'الأكبر'),
      range: F('Range', 'المدى'),
      variance: F('Variance', 'التباين'),
      stdev: F('Standard deviation', 'الانحراف المعياري'),
      q1: F('Lower quartile', 'الربيع الأول'),
      q3: F('Upper quartile', 'الربيع الثالث'),
      none: F('none', 'لا يوجد'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: '1, 2, 3, 4', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const values = (text.match(/-?\d+(\.\d+)?/g) || []).map(Number).filter((v) => Number.isFinite(v));
          if (values.length < 2) throw new Error(ctx.s('bad'));
          const s = stats(values);
          const body = `mean ${round(s.mean)}\nmedian ${round(s.median)}\nstdev ${round(s.stdev)}`;
          return {
            text: body,
            note: ctx.s('done', { n: s.n }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'stats.txt' }],
            kv: [
              [ctx.s('count'), String(s.n)],
              [ctx.s('sum'), String(round(s.sum))],
              [ctx.s('mean'), String(round(s.mean))],
              [ctx.s('median'), String(round(s.median))],
              [ctx.s('mode'), s.modes.length ? s.modes.join(', ') : ctx.s('none')],
              [ctx.s('min'), String(s.min)],
              [ctx.s('max'), String(s.max)],
              [ctx.s('range'), String(round(s.max - s.min))],
              [ctx.s('variance'), String(round(s.variance))],
              [ctx.s('stdev'), String(round(s.stdev))],
              [ctx.s('q1'), String(round(s.q1))],
              [ctx.s('q3'), String(round(s.q3))],
            ],
          };
        },
      });
    },
  },
};

export default tools;
