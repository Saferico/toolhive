/* tools/dates/misc4.mjs — fiscal years, business days, weekends and quarters. */
import { textTool, out, F } from '../_kit.mjs';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (d) => d.toISOString().slice(0, 10);

function parseDate(text, ctx) {
  const m = String(text).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) throw new Error(ctx.s('bad'));
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(y, mo - 1, da));
  if (d.getUTCFullYear() !== y || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== da) throw new Error(ctx.s('bad'));
  return d;
}
const isWeekend = (d) => d.getUTCDay() === 0 || d.getUTCDay() === 6;

export const tools = {
  'fiscal-year': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date, as 2026-12-15', 'تاريخ بالشكل 2026-12-15'),
      start: F('Fiscal year starts in month (1-12)', 'تبدأ السنة المالية في الشهر (1-12)'),
      year: F('Fiscal year', 'السنة المالية'),
      from: F('Starts', 'تبدأ'),
      to: F('Ends', 'تنتهي'),
      day: F('Day of it', 'يومها'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    options: [{ name: 'start', type: 'number', value: 7, min: 1, max: 12, label: F('Fiscal year starts in month', 'تبدأ السنة المالية في الشهر') }],
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const startMonth = Math.min(12, Math.max(1, Number(o.start) || 7));
      const year = d.getUTCMonth() + 1 >= startMonth ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
      const from = new Date(Date.UTC(year, startMonth - 1, 1));
      const to = new Date(Date.UTC(year + 1, startMonth - 1, 0));
      const day = Math.round((d - from) / 86400000) + 1;
      const label = `FY${year}-${String(year + 1).slice(2)}`;
      return out(label, ctx.s('year') + ': ' + label, {
        name: 'fiscal.txt',
        kv: [[ctx.s('year'), label], [ctx.s('from'), iso(from)], [ctx.s('to'), iso(to)], [ctx.s('day'), String(day)]],
      });
    },
  }),

  'business-days-between': textTool({
    input: { rows: 3, placeholder: '2026-12-01\n2026-12-31' },
    strings: {
      label: F('Two dates, one per line', 'تاريخان، سطر لكل واحد'),
      business: F('Working days', 'أيام العمل'),
      weekend: F('Weekend days', 'أيام العطلة'),
      total: F('Days apart', 'إجمالي الأيام'),
      bad: F('Write two dates like 2026-12-01 and 2026-12-31', 'اكتب تاريخين مثل 2026-12-01 و 2026-12-31'),
    },
    run(text, o, ctx) {
      const list = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (list.length < 2) throw new Error(ctx.s('bad'));
      const a = parseDate(list[0], ctx), b = parseDate(list[1], ctx);
      const from = a <= b ? a : b, to = a <= b ? b : a;
      let business = 0, weekend = 0;
      const cursor = new Date(from.getTime());
      while (cursor <= to) {
        if (isWeekend(cursor)) weekend++;
        else business++;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      const total = business + weekend;
      return out(String(business), ctx.s('business') + ': ' + business, {
        name: 'business-days.txt',
        kv: [[ctx.s('business'), String(business)], [ctx.s('weekend'), String(weekend)], [ctx.s('total'), String(total)]],
      });
    },
  }),

  'weekend-dates': textTool({
    input: { rows: 2, placeholder: '2026-12' },
    strings: {
      label: F('A month, as 2026-12', 'شهر بالشكل 2026-12'),
      days: F('Weekend days', 'أيام العطلة'),
      count: F('How many', 'كم يوماً'),
      bad: F('Use a month like 2026-12', 'استخدم شهراً مثل 2026-12'),
    },
    run(text, o, ctx) {
      const m = String(text).trim().match(/^(\d{4})-(\d{1,2})$/);
      if (!m) throw new Error(ctx.s('bad'));
      const y = Number(m[1]), mo = Number(m[2]);
      if (mo < 1 || mo > 12) throw new Error(ctx.s('bad'));
      const found = [];
      const cursor = new Date(Date.UTC(y, mo - 1, 1));
      while (cursor.getUTCMonth() === mo - 1) {
        if (isWeekend(cursor)) found.push(`${iso(cursor)} ${DAYS[cursor.getUTCDay()].slice(0, 3)}`);
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      return out(found.join('\n'), ctx.s('count') + ': ' + found.length, { name: 'weekends.txt', kv: [[ctx.s('count'), String(found.length)]] });
    },
  }),

  'quarter-dates': textTool({
    input: { rows: 2, placeholder: '2026' },
    strings: {
      label: F('A year, as 2026', 'سنة، مثل 2026'),
      quarter: F('Quarter {n}', 'الربع {n}'),
      bad: F('Use a year from 1900 to 2200', 'استخدم سنة من 1900 إلى 2200'),
    },
    run(text, o, ctx) {
      const y = Number(String(text).trim());
      if (!Number.isInteger(y) || y < 1900 || y > 2200) throw new Error(ctx.s('bad'));
      const kv = [];
      const lines = [];
      for (let q = 1; q <= 4; q++) {
        const from = new Date(Date.UTC(y, (q - 1) * 3, 1));
        const to = new Date(Date.UTC(y, q * 3, 0));
        const label = `${MONTHS[from.getUTCMonth()].slice(0, 3)} ${from.getUTCDate()} – ${MONTHS[to.getUTCMonth()].slice(0, 3)} ${to.getUTCDate()}`;
        kv.push([ctx.s('quarter', { n: q }), label]);
        lines.push(`Q${q}: ${iso(from)} → ${iso(to)}`);
      }
      return out(lines.join('\n'), ctx.s('quarter', { n: 4 }) + ': ' + iso(new Date(Date.UTC(y, 12, 0))), { name: 'quarters.txt', kv });
    },
  }),
};
