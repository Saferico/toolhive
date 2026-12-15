/* tools/dates/misc3.mjs — quarters, month names, weekends, ages and the year's tail. */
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
const dayOfYear = (d) => Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;

export const tools = {
  'date-quarter-end': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date, as 2026-12-15', 'تاريخ بالشكل 2026-12-15'),
      quarter: F('Quarter', 'الربع'),
      end: F('Quarter ends', 'ينتهي الربع'),
      days: F('Days left in it', 'الأيام المتبقية فيه'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const q = Math.floor(d.getUTCMonth() / 3) + 1;
      const end = new Date(Date.UTC(d.getUTCFullYear(), q * 3, 0));
      const left = Math.round((end - d) / 86400000);
      return out(iso(end), ctx.s('end') + ': ' + iso(end), {
        name: 'quarter.txt',
        kv: [[ctx.s('quarter'), `Q${q} ${d.getUTCFullYear()}`], [ctx.s('end'), iso(end)], [ctx.s('days'), String(left)]],
      });
    },
  }),

  'date-month-name': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date, as 2026-12-15', 'تاريخ بالشكل 2026-12-15'),
      month: F('Month', 'الشهر'),
      short: F('Short', 'مختصر'),
      day: F('Day of the year', 'يوم السنة'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const month = MONTHS[d.getUTCMonth()];
      return out(month, ctx.s('month') + ': ' + month, {
        name: 'month.txt',
        kv: [[ctx.s('month'), month], [ctx.s('short'), month.slice(0, 3)], [ctx.s('day'), String(dayOfYear(d))], ['Weekday', DAYS[d.getUTCDay()]]],
      });
    },
  }),

  'date-is-weekend': textTool({
    input: { rows: 2, placeholder: '2026-12-19' },
    strings: {
      label: F('A date, as 2026-12-19', 'تاريخ بالشكل 2026-12-19'),
      answer: F('Weekend?', 'عطلة؟'),
      yes: F('Yes, it is a weekend', 'نعم، يوم عطلة'),
      no: F('No, it is a working day', 'لا، يوم عمل'),
      weekday: F('Weekday', 'يوم الأسبوع'),
      days: F('Days to the weekend', 'أيام حتى العطلة'),
      bad: F('Use a real date like 2026-12-19', 'استخدم تاريخاً حقيقياً مثل 2026-12-19'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const wd = d.getUTCDay();
      const weekend = wd === 0 || wd === 6;
      const toWeekend = weekend ? 0 : 6 - wd;
      return out(weekend ? ctx.s('yes') : ctx.s('no'), ctx.s('weekday') + ': ' + DAYS[wd], {
        name: 'weekend.txt',
        kv: [[ctx.s('answer'), weekend ? ctx.s('yes') : ctx.s('no')], [ctx.s('weekday'), DAYS[wd]], [ctx.s('days'), String(toWeekend)]],
      });
    },
  }),

  'date-age-in-months': textTool({
    input: { rows: 3, placeholder: '1992-10-01\n2026-12-15' },
    strings: {
      label: F('Birth date, then the date to measure to', 'تاريخ الميلاد ثم التاريخ المطلوب القياس إليه'),
      months: F('Months', 'الأشهر'),
      weeks: F('Weeks', 'الأسابيع'),
      days: F('Days', 'الأيام'),
      years: F('Years', 'السنوات'),
      bad: F('Write two dates like 1992-10-01 and 2026-12-15', 'اكتب تاريخين مثل 1992-10-01 و 2026-12-15'),
      order: F('The second date must come after the first', 'التاريخ الثاني يجب أن يكون بعد الأول'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (parts.length < 2) throw new Error(ctx.s('bad'));
      const from = parseDate(parts[0], ctx);
      const to = parseDate(parts[1], ctx);
      if (to < from) throw new Error(ctx.s('order'));
      const days = Math.round((to - from) / 86400000);
      let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
      if (to.getUTCDate() < from.getUTCDate()) months--;
      return out(String(months), ctx.s('months') + ': ' + months, {
        name: 'age.txt',
        kv: [[ctx.s('months'), String(months)], [ctx.s('years'), String(Math.floor(months / 12))], [ctx.s('weeks'), String(Math.floor(days / 7))], [ctx.s('days'), String(days)]],
      });
    },
  }),

  'date-first-last-day': textTool({
    input: { rows: 2, placeholder: '2026-02-10' },
    strings: {
      label: F('A date in the month, as 2026-02-10', 'تاريخ داخل الشهر، مثل 2026-02-10'),
      first: F('First day', 'أول يوم'),
      last: F('Last day', 'آخر يوم'),
      days: F('Days in the month', 'أيام الشهر'),
      bad: F('Use a real date like 2026-02-10', 'استخدم تاريخاً حقيقياً مثل 2026-02-10'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const y = d.getUTCFullYear(), m = d.getUTCMonth();
      const first = new Date(Date.UTC(y, m, 1));
      const last = new Date(Date.UTC(y, m + 1, 0));
      const days = last.getUTCDate();
      return out(`${iso(first)} → ${iso(last)}`, ctx.s('days') + ': ' + days, {
        name: 'month-bounds.txt',
        kv: [[ctx.s('first'), iso(first)], [ctx.s('last'), iso(last)], [ctx.s('days'), String(days)]],
      });
    },
  }),

  'date-same-week': textTool({
    input: { rows: 3, placeholder: '2026-12-15\n2026-12-18' },
    strings: {
      label: F('Two dates, one per line', 'تاريخان، سطر لكل واحد'),
      answer: F('Same week?', 'نفس الأسبوع؟'),
      yes: F('Yes, same week', 'نعم، نفس الأسبوع'),
      no: F('No, different weeks', 'لا، أسبوعان مختلفان'),
      week: F('Week {n}', 'أسبوع {n}'),
      bad: F('Write two dates like 2026-12-15 and 2026-12-18', 'اكتب تاريخين مثل 2026-12-15 و 2026-12-18'),
      gap: F('Days apart', 'فرق الأيام'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (parts.length < 2) throw new Error(ctx.s('bad'));
      const a = parseDate(parts[0], ctx);
      const b = parseDate(parts[1], ctx);
      const monday = (d) => {
        const copy = new Date(d.getTime());
        const wd = (copy.getUTCDay() + 6) % 7;
        copy.setUTCDate(copy.getUTCDate() - wd);
        return iso(copy);
      };
      const wa = monday(a), wb = monday(b);
      const same = wa === wb;
      const gap = Math.round(Math.abs(b - a) / 86400000);
      return out(same ? ctx.s('yes') : ctx.s('no'), ctx.s('answer') + ': ' + (same ? ctx.s('yes') : ctx.s('no')), {
        name: 'same-week.txt',
        kv: [[ctx.s('answer'), same ? ctx.s('yes') : ctx.s('no')], [ctx.s('week', { n: 1 }), wa], [ctx.s('week', { n: 2 }), wb], [ctx.s('gap'), String(gap)]],
      });
    },
  }),

  'date-days-left-in-year': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date, as 2026-12-15', 'تاريخ بالشكل 2026-12-15'),
      left: F('Days left in the year', 'الأيام المتبقية في السنة'),
      done: F('Year through (%)', 'نسبة ما مضى من السنة (%)'),
      total: F('Days in the year', 'أيام السنة'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const y = d.getUTCFullYear();
      const total = Math.round((Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / 86400000);
      const gone = dayOfYear(d);
      const left = total - gone;
      const pct = Math.round((gone / total) * 1000) / 10;
      return out(String(left), ctx.s('left') + ': ' + left, {
        name: 'year-left.txt',
        kv: [[ctx.s('left'), String(left)], [ctx.s('total'), String(total)], [ctx.s('done'), String(pct)]],
      });
    },
  }),
};
