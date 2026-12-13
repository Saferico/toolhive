/* tools/dates/dates.mjs — date arithmetic that does not drift with the timezone. */
import { textTool, F, out } from '../_kit.mjs';

const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const parse = (s) => {
  const m = String(s).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error('expected YYYY-MM-DD');
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (new Date(ms).toISOString().slice(0, 10) !== String(s).trim()) throw new Error('not a real date');
  return ms;
};
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function isoWeek(ms) {
  const d = new Date(ms);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const fday = (first.getUTCDay() + 6) % 7;
  first.setUTCDate(first.getUTCDate() - fday + 3);
  return String(1 + Math.round((d - first) / (7 * DAY))).padStart(2, '0') + ' of ' + d.getUTCFullYear();
}

export const tools = {
  'date-difference': textTool({
    strings: { label: F('Two dates, one per line', 'تاريخان، واحد في كل سطر'), done: F('Counted', 'تم الحساب'), bad: F('Need two dates as YYYY-MM-DD', 'تحتاج تاريخين بصيغة YYYY-MM-DD') },
    input: { rows: 3, placeholder: '2024-01-01\n2024-03-01' },
    run: (text, o, ctx) => {
      const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) throw new Error(ctx.s('bad'));
      const a = parse(lines[0]), b = parse(lines[1]);
      const days = Math.round(Math.abs(b - a) / DAY);
      const weeks = Math.floor(days / 7), rem = days % 7;
      return out(String(days), `${ctx.s('done')} · ${days} days`, {
        name: 'days.txt',
        kv: [['Days', String(days)], ['Weeks', `${weeks} weeks ${rem} days`], ['Working days', String(Math.round((days * 5) / 7))], ['From', iso(Math.min(a, b))], ['To', iso(Math.max(a, b))]],
      });
    },
  }),
  'add-days': textTool({
    strings: { label: F('A date, then a number of days', 'تاريخ ثم عدد أيام'), done: F('Added', 'تمت الإضافة'), bad: F('First line YYYY-MM-DD, second line a whole number of days', 'السطر الأول تاريخ، والثاني عدد أيام') },
    input: { rows: 3, placeholder: '2024-02-28\n1' },
    run: (text, o, ctx) => {
      const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
      if (!lines[1] || !/^-?\d+$/.test(lines[1])) throw new Error(ctx.s('bad'));
      const d = parse(lines[0]) + Number(lines[1]) * DAY;
      return out(iso(d), `${ctx.s('done')} · ${iso(d)}`, { name: 'date.txt', kv: [['Result', iso(d)], ['Weekday', WEEKDAYS[new Date(d).getUTCDay()]]] });
    },
  }),
  'age-calculator': textTool({
    strings: { label: F('Birth date, then the date to measure to', 'تاريخ الميلاد ثم التاريخ المطلوب'), done: F('Calculated', 'تم الحساب'), bad: F('Need a birth date as YYYY-MM-DD', 'تحتاج تاريخ ميلاد بصيغة YYYY-MM-DD') },
    input: { rows: 3, placeholder: '1992-10-01\n2026-12-11' },
    run: (text, o, ctx) => {
      const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
      const born = lines[0];
      const asOf = lines[1] || iso(Date.now());
      const b = new Date(parse(born)), a = new Date(parse(asOf));
      if (a < b) throw new Error('the second date is before the first');
      let years = a.getUTCFullYear() - b.getUTCFullYear();
      let months = a.getUTCMonth() - b.getUTCMonth();
      let days = a.getUTCDate() - b.getUTCDate();
      if (days < 0) { months--; days += new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 0)).getUTCDate(); }
      if (months < 0) { years--; months += 12; }
      const totalDays = Math.round((parse(asOf) - parse(born)) / DAY);
      return out(`${years} years, ${months} months, ${days} days`, `${ctx.s('done')} · ${years}y ${months}m ${days}d`, {
        name: 'age.txt',
        kv: [['Years', String(years)], ['Months', String(months)], ['Days', String(days)], ['Total days', String(totalDays)], ['As of', asOf]],
      });
    },
  }),
  'day-of-week': textTool({
    strings: { label: F('A date (YYYY-MM-DD)', 'تاريخ'), done: F('Found', 'تم') },
    input: { rows: 2, placeholder: '2026-12-11' },
    run: (text, o, ctx) => {
      const ms = parse(text.split(/\n/)[0]);
      const i = new Date(ms).getUTCDay();
      return out(WEEKDAYS[i], `${ctx.s('done')} · ${WEEKDAYS[i]}`, { name: 'weekday.txt', kv: [['Weekday', WEEKDAYS[i]], ['Arabic', WEEKDAYS_AR[i]], ['ISO week', isoWeek(ms)]] });
    },
  }),
};

export default tools;
