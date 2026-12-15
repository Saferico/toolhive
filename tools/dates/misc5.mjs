/* tools/dates/misc5.mjs — weekday counts, the next leap day and month ends. */
import { textTool, out, F } from '../_kit.mjs';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const iso = (d) => d.toISOString().slice(0, 10);

function parseDate(text, ctx) {
  const m = String(text).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) throw new Error(ctx.s('bad'));
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(y, mo - 1, da));
  if (d.getUTCFullYear() !== y || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== da) throw new Error(ctx.s('bad'));
  return d;
}
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export const tools = {
  'weekday-count': textTool({
    input: { rows: 3, placeholder: '2026-12-01\n2026-12-31' },
    strings: {
      label: F('Two dates, one per line', 'تاريخان، سطر لكل واحد'),
      days: F('Days', 'الأيام'),
      bad: F('Write two dates like 2026-12-01 and 2026-12-31', 'اكتب تاريخين مثل 2026-12-01 و 2026-12-31'),
    },
    run(text, o, ctx) {
      const list = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (list.length < 2) throw new Error(ctx.s('bad'));
      const a = parseDate(list[0], ctx), b = parseDate(list[1], ctx);
      const from = a <= b ? a : b, to = a <= b ? b : a;
      const counts = [0, 0, 0, 0, 0, 0, 0];
      const cursor = new Date(from.getTime());
      while (cursor <= to) {
        counts[cursor.getUTCDay()]++;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      const body = DAYS.map((d, i) => `${d.padEnd(10)} ${counts[i]}`).join('\n');
      const kv = DAYS.map((d, i) => [d, String(counts[i])]);
      return out(body, ctx.s('days') + ': ' + counts.reduce((x, y) => x + y, 0), { name: 'weekdays.txt', kv });
    },
  }),

  'next-leap-day': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date, as 2026-12-15', 'تاريخ بالشكل 2026-12-15'),
      next: F('Next leap day', 'اليوم الكبيس القادم'),
      year: F('In the year', 'في السنة'),
      days: F('Days away', 'الأيام المتبقية'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      let y = d.getUTCFullYear();
      let target = new Date(Date.UTC(y, 1, 29));
      while (target <= d || !isLeap(y)) {
        y++;
        target = new Date(Date.UTC(y, 1, 29));
      }
      const days = Math.round((target - d) / 86400000);
      return out(iso(target), ctx.s('next') + ': ' + iso(target), {
        name: 'leap-day.txt',
        kv: [[ctx.s('next'), iso(target)], [ctx.s('year'), String(y)], [ctx.s('days'), String(days)]],
      });
    },
  }),

  'date-month-ends': textTool({
    input: { rows: 2, placeholder: '2026' },
    strings: {
      label: F('A year, as 2026', 'سنة، مثل 2026'),
      months: F('Months', 'الأشهر'),
      february: F('February has', 'فبراير فيه'),
      days: F('days', 'يوماً'),
      bad: F('Use a year from 1900 to 2200', 'استخدم سنة من 1900 إلى 2200'),
    },
    run(text, o, ctx) {
      const y = Number(String(text).trim());
      if (!Number.isInteger(y) || y < 1900 || y > 2200) throw new Error(ctx.s('bad'));
      const rows = [];
      for (let m = 1; m <= 12; m++) {
        const end = new Date(Date.UTC(y, m, 0));
        rows.push(`${String(m).padStart(2, '0')}  ${iso(end)}`);
      }
      const feb = new Date(Date.UTC(y, 2, 0)).getUTCDate();
      return out(rows.join('\n'), `${ctx.s('february')} ${feb} ${ctx.s('days')}`, {
        name: 'month-ends.txt',
        kv: [[ctx.s('months'), '12'], [ctx.s('february'), String(feb)]],
      });
    },
  }),
};
