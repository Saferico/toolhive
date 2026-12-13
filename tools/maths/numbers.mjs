/* tools/maths/numbers.mjs — the arithmetic people actually reach for. */
import { textTool, F, out } from '../_kit.mjs';

const nums = (text) => text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
  const n = Number(s);
  if (!Number.isFinite(n)) throw new Error(`not a number: ${s}`);
  return n;
});
const fmt = (n) => String(Math.round(n * 1e10) / 1e10);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

export const tools = {
  percentage: textTool({
    strings: { label: F('Two numbers: the percent, then the value', 'رقمان: النسبة ثم القيمة'), done: F('Calculated', 'تم الحساب'), bad: F('Need two numbers', 'تحتاج رقمين') },
    input: { rows: 2, placeholder: '15\n240' },
    run: (text, o, ctx) => {
      const [p, v] = nums(text);
      if (p === undefined || v === undefined) throw new Error(ctx.s('bad'));
      const part = (p / 100) * v;
      return out(fmt(part), `${ctx.s('done')} · ${fmt(p)}% of ${fmt(v)} = ${fmt(part)}`, {
        name: 'percentage.txt',
        kv: [['Result', fmt(part)], ['Value plus it', fmt(v + part)], ['Value minus it', fmt(v - part)]],
      });
    },
  }),
  'percentage-change': textTool({
    strings: { label: F('Two numbers: from, then to', 'رقمان: من ثم إلى'), done: F('Calculated', 'تم الحساب'), bad: F('Need two numbers, the first not zero', 'تحتاج رقمين، الأول ليس صفراً') },
    input: { rows: 2, placeholder: '200\n250' },
    run: (text, o, ctx) => {
      const [a, b] = nums(text);
      if (!a || b === undefined) throw new Error(ctx.s('bad'));
      const change = ((b - a) / Math.abs(a)) * 100;
      const sign = change > 0 ? '+' : '';
      return out(`${sign}${fmt(change)}%`, `${ctx.s('done')} · ${sign}${fmt(change)}%`, {
        name: 'change.txt',
        kv: [['Change', `${sign}${fmt(change)}%`], ['From', fmt(a)], ['To', fmt(b)]],
      });
    },
  }),
  average: textTool({
    strings: { label: F('Numbers, separated by spaces, commas or new lines', 'أرقام مفصولة بمسافات أو فواصل'), done: F('Calculated', 'تم الحساب'), bad: F('Need at least one number', 'تحتاج رقماً واحداً على الأقل') },
    input: { rows: 4, placeholder: '2 4 4 4 5 5 7 9' },
    run: (text, o, ctx) => {
      const v = nums(text);
      if (!v.length) throw new Error(ctx.s('bad'));
      const sorted = [...v].sort((a, b) => a - b);
      const sum = v.reduce((a, b) => a + b, 0);
      const mean = sum / v.length;
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      return out(`mean ${fmt(mean)}, median ${fmt(median)}`, `${ctx.s('done')} · ${v.length} numbers`, {
        name: 'stats.txt',
        kv: [['Count', String(v.length)], ['Sum', fmt(sum)], ['Mean', fmt(mean)], ['Median', fmt(median)], ['Min', fmt(sorted[0])], ['Max', fmt(sorted[sorted.length - 1])]],
      });
    },
  }),
  'round-number': textTool({
    strings: { label: F('A number', 'رقم'), done: F('Rounded', 'تم التقريب') },
    input: { rows: 2, placeholder: '3.14159' },
    options: [{ name: 'places', type: 'number', value: 2, label: F('Decimal places', 'المنازل العشرية') }],
    run: (text, o, ctx) => {
      const n = nums(text)[0];
      const p = Number(o.places ?? 2);
      const r = Number(n.toFixed(p));
      return out(fmt(r), `${ctx.s('done')} · ${p} dp`, {
        name: 'rounded.txt',
        kv: [['Rounded', fmt(r)], ['Up', fmt(Math.ceil(n * 10 ** p) / 10 ** p)], ['Down', fmt(Math.floor(n * 10 ** p) / 10 ** p)]],
      });
    },
  }),
  'ratio-simplify': textTool({
    strings: { label: F('A ratio, like 1920:1080', 'نسبة مثل 1920:1080'), done: F('Simplified', 'تم التبسيط'), bad: F('Expected two whole numbers separated by a colon', 'توقعت عددين صحيحين يفصلهما نقطتان') },
    input: { rows: 2, placeholder: '1920:1080' },
    run: (text, o, ctx) => {
      const m = text.trim().match(/^(-?\d+)\s*[:/]\s*(-?\d+)$/);
      if (!m) throw new Error(ctx.s('bad'));
      const a = Number(m[1]), b = Number(m[2]);
      if (!a || !b) throw new Error(ctx.s('bad'));
      const g = gcd(a, b);
      const r = `${a / g}:${b / g}`;
      return out(r, `${ctx.s('done')} · ${r}`, { name: 'ratio.txt', kv: [['Simplified', r], ['As decimal', fmt(a / b)], ['Greatest common divisor', String(g)]] });
    },
  }),
};

export default tools;
