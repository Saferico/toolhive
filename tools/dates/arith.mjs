/* tools/dates/arith.mjs — date and time arithmetic.
 *
 * Dates are handled in UTC internally so a daylight-saving change can never
 * shift a day count by one, and every tool validates the date it is given
 * instead of silently rolling 2024-02-31 into March.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { L } from '../_labels.mjs';

const F = (en, ar) => ({ en, ar });
const DAY = 86400000;
const WD = [
  { en: 'Sunday', ar: 'الأحد' }, { en: 'Monday', ar: 'الاثنين' }, { en: 'Tuesday', ar: 'الثلاثاء' },
  { en: 'Wednesday', ar: 'الأربعاء' }, { en: 'Thursday', ar: 'الخميس' }, { en: 'Friday', ar: 'الجمعة' }, { en: 'Saturday', ar: 'السبت' },
];

const S = {
  run: F('Calculate', 'احسب'),
  done: F('Done', 'تم'),
  bad: F('Enter a real date as YYYY-MM-DD', 'أدخل تاريخاً صحيحاً بصيغة YYYY-MM-DD'),
  result: F('Result', 'النتيجة'),
  weekday: F('Day of week', 'يوم الأسبوع'),
};

function parseDate(text) {
  const s = String(text).trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:?\d{2})?)?$/);
  if (!m) throw new Error('bad');
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const hh = Number(m[4] || 0), mi = Number(m[5] || 0), ss = Number(m[6] || 0);
  const tz = m[7];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || hh > 23 || mi > 59 || ss > 59) throw new Error('bad');
  let ms = Date.UTC(y, mo - 1, d, hh, mi, ss);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) throw new Error('bad');
  if (tz && tz !== 'Z') {
    const sign = tz[0] === '-' ? -1 : 1;
    const digits = tz.slice(1).replace(':', '');
    const oh = Number(digits.slice(0, 2));
    const om = Number(digits.slice(2, 4));
    ms -= sign * (oh * 60 + om) * 60000;
  }
  return { y, mo, d, hh, mi, ss, ms };
}

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const isoFull = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');
const todayUTC = () => {
  const n = new Date();
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
};
const dowOf = (ms) => new Date(ms).getUTCDay();
const wdName = (ms, lang) => WD[dowOf(ms)][lang === 'ar' ? 'ar' : 'en'];
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysInMonth = (y, mo) => new Date(Date.UTC(y, mo, 0)).getUTCDate();

function addMonthsClamped(ms, months) {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const mo = d.getUTCMonth();
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(y, mo + months, 1));
  const last = daysInMonth(target.getUTCFullYear(), target.getUTCMonth() + 1);
  return Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(day, last));
}

function monthsBetween(aMs, bMs) {
  const a = new Date(aMs), b = new Date(bMs);
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  let anchor = addMonthsClamped(aMs, months);
  if (anchor > bMs) {
    months -= 1;
    anchor = addMonthsClamped(aMs, months);
  }
  return { months, days: Math.round((bMs - anchor) / DAY) };
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function dateTool({ label, placeholder, options, run, extraStrings = {} }) {
  return {
    strings: { ...S, label, ...extraStrings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder, dir: 'ltr' },
        action: ctx.s('run'),
        options: typeof options === 'function' ? options(ctx) : options,
        run: (text, o) => {
          try {
            return run(text, o, ctx);
          } catch (err) {
            if (err.message === 'bad') throw new Error(ctx.s('bad'));
            throw err;
          }
        },
      });
    },
  };
}

const dl = (text, out, ctx, kv, name) => ({
  text: out,
  note: ctx.s('done'),
  downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name }],
  kv,
});

const WEEKDAY_OPTS = (ctx) => WD.map((w, i) => ({ value: String(i), label: w[ctx.lang === 'ar' ? 'ar' : 'en'] }));

const tools = {
  'subtract-days': dateTool({
    label: F('A date', 'تاريخ'),
    placeholder: '2024-03-01',
    extraStrings: { days: F('Days to subtract', 'عدد الأيام المطروحة') },
    options: [{ name: 'days', type: 'number', value: 1, min: 0, max: 100000, label: F('Days to subtract', 'عدد الأيام المطروحة') }],
    run: (text, o, ctx) => {
      const { ms } = parseDate(text);
      const n = Math.max(0, Math.round(Number(o.days) || 0));
      const out = iso(ms - n * DAY);
      return dl(text, out, ctx, [[ctx.s('result'), out], [ctx.s('weekday'), wdName(ms - n * DAY, ctx.lang)]], 'subtract-days.txt');
    },
  }),
  'days-until': dateTool({
    label: F('The target date', 'التاريخ المستهدف'),
    placeholder: '2027-01-01',
    extraStrings: { from: F('Count from', 'احسب من') },
    options: [{ name: 'from', type: 'text', value: '', label: F('Count from (blank means today)', 'احسب من (فارغ يعني اليوم)'), dir: 'ltr' }],
    run: (text, o, ctx) => {
      const target = parseDate(text).ms;
      const start = o.from && String(o.from).trim() ? parseDate(o.from).ms : todayUTC();
      const days = Math.round((target - start) / DAY);
      const out = days === 0 ? 'today' : `${plural(Math.abs(days), 'day', 'days')} ${days > 0 ? 'from' : 'before'} ${iso(start)}`;
      const weeks = Math.floor(Math.abs(days) / 7);
      const rest = Math.abs(days) % 7;
      return dl(text, out, ctx, [
        [ctx.s('from'), iso(start)],
        [ctx.s('result'), iso(target)],
        [L(ctx, 'weeks'), `${weeks} weeks ${rest} days`],
      ], 'days-until.txt');
    },
  }),
  'leap-year-check': dateTool({
    label: F('A year or a date', 'سنة أو تاريخ'),
    placeholder: '2024',
    extraStrings: { yes: F('Leap year', 'سنة كبيسة'), no: F('Not a leap year', 'ليست سنة كبيسة') },
    run: (text, o, ctx) => {
      const raw = String(text).trim();
      const year = /^\d{4}$/.test(raw) ? Number(raw) : parseDate(raw).y;
      const leap = isLeap(year);
      const out = leap
        ? `${year} is a leap year, with 366 days`
        : `${year} is not a leap year, with 365 days`;
      let next = year + 1;
      while (!isLeap(next)) next++;
      return dl(text, out, ctx, [
        [ctx.s('result'), leap ? ctx.s('yes') : ctx.s('no')],
        [L(ctx, 'daysInFebruary'), String(leap ? 29 : 28)],
        [L(ctx, 'nextLeapYear'), String(next)],
      ], 'leap-year.txt');
    },
  }),
  'days-in-month': dateTool({
    label: F('A month or a date', 'شهر أو تاريخ'),
    placeholder: '2024-02',
    extraStrings: { first: F('First day', 'أول يوم') },
    run: (text, o, ctx) => {
      const raw = String(text).trim();
      let y, mo;
      if (/^\d{4}-\d{1,2}$/.test(raw)) {
        const [a, b] = raw.split('-').map(Number);
        y = a; mo = b;
        if (mo < 1 || mo > 12) throw new Error('bad');
      } else {
        const p = parseDate(raw);
        y = p.y; mo = p.mo;
      }
      const days = daysInMonth(y, mo);
      const out = `${days} days`;
      return dl(text, out, ctx, [
        [L(ctx, 'month'), `${y}-${String(mo).padStart(2, '0')}`],
        [ctx.s('first'), wdName(Date.UTC(y, mo - 1, 1), ctx.lang)],
        [L(ctx, 'lastDay'), `${y}-${String(mo).padStart(2, '0')}-${days}`],
      ], 'days-in-month.txt');
    },
  }),
  'day-of-year': dateTool({
    label: F('A date', 'تاريخ'),
    placeholder: '2024-03-01',
    extraStrings: { left: F('Days left in the year', 'الأيام المتبقية في السنة') },
    run: (text, o, ctx) => {
      const p = parseDate(text);
      const start = Date.UTC(p.y, 0, 1);
      const n = Math.round((Date.UTC(p.y, p.mo - 1, p.d) - start) / DAY) + 1;
      const total = isLeap(p.y) ? 366 : 365;
      return dl(text, String(n), ctx, [
        [ctx.s('result'), String(n)],
        [ctx.s('left'), String(total - n)],
        [L(ctx, 'daysInYear'), String(total)],
      ], 'day-of-year.txt');
    },
  }),
  'week-start-date': dateTool({
    label: F('A date', 'تاريخ'),
    placeholder: '2024-05-15',
    extraStrings: { start: F('Week starts on', 'يبدأ الأسبوع يوم'), end: F('Week ends on', 'ينتهي الأسبوع يوم') },
    options: (ctx) => [{ name: 'start', type: 'select', value: '1', label: F('Week starts on', 'يبدأ الأسبوع يوم'), options: WEEKDAY_OPTS(ctx) }],
    run: (text, o, ctx) => {
      const { ms } = parseDate(text);
      const startDow = Number(o.start);
      const offset = (dowOf(ms) - startDow + 7) % 7;
      const from = ms - offset * DAY;
      const to = from + 6 * DAY;
      const out = iso(from);
      return dl(text, out, ctx, [
        [ctx.s('start'), iso(from)],
        [ctx.s('end'), iso(to)],
        [ctx.s('weekday'), wdName(ms, ctx.lang)],
      ], 'week-start.txt');
    },
  }),
  'quarter-of-year': dateTool({
    label: F('A date', 'تاريخ'),
    placeholder: '2024-05-15',
    extraStrings: { qs: F('Quarter starts', 'بداية الربع'), qe: F('Quarter ends', 'نهاية الربع'), qd: F('Day of the quarter', 'اليوم في الربع') },
    run: (text, o, ctx) => {
      const p = parseDate(text);
      const q = Math.floor((p.mo - 1) / 3) + 1;
      const startMo = (q - 1) * 3 + 1;
      const start = Date.UTC(p.y, startMo - 1, 1);
      const end = Date.UTC(p.y, startMo + 1, daysInMonth(p.y, startMo + 2));
      const out = `Q${q} ${p.y}`;
      return dl(text, out, ctx, [
        [ctx.s('qs'), iso(start)],
        [ctx.s('qe'), iso(end)],
        [ctx.s('qd'), String(Math.round((Date.UTC(p.y, p.mo - 1, p.d) - start) / DAY) + 1)],
      ], 'quarter.txt');
    },
  }),
  'months-between': dateTool({
    label: F('Two dates, one per line', 'تاريخان، واحد في كل سطر'),
    placeholder: '2024-01-15\n2024-07-20',
    run: (text, o, ctx) => {
      const [a, b] = String(text).trim().split(/\s*[\n,]\s*/);
      const from = parseDate(a).ms;
      const to = parseDate(b).ms;
      const forward = to >= from;
      const { months, days } = monthsBetween(forward ? from : to, forward ? to : from);
      const out = `${months} ${months === 1 ? 'month' : 'months'} ${days} ${days === 1 ? 'day' : 'days'}`;
      return dl(text, out, ctx, [
        [L(ctx, 'months'), String(months)],
        [L(ctx, 'days'), String(days)],
        [L(ctx, 'totalDays'), String(Math.abs(Math.round((to - from) / DAY)))],
      ], 'months-between.txt');
    },
  }),
  'seconds-to-hms': dateTool({
    label: F('A number of seconds', 'عدد الثواني'),
    placeholder: '3661',
    extraStrings: { clock: F('Clock form', 'صيغة الساعة') },
    run: (text, o, ctx) => {
      const raw = String(text).trim().replace(/,/g, '');
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) throw new Error('bad');
      const total = Math.round(n);
      const h = Math.floor(total / 3600);
      const m = Math.floor((total % 3600) / 60);
      const s = total % 60;
      const out = `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      return dl(text, out, ctx, [
        [ctx.s('clock'), out],
        [L(ctx, 'days'), String(Math.floor(total / 86400))],
        [L(ctx, 'minutes'), String(Math.floor(total / 60))],
      ], 'hms.txt');
    },
  }),
  'hms-to-seconds': dateTool({
    label: F('A time as h:mm:ss', 'وقت بصيغة h:mm:ss'),
    placeholder: '1:01:01',
    run: (text, o, ctx) => {
      const parts = String(text).trim().split(':').map((x) => Number(x.trim()));
      if (parts.some((x) => !Number.isFinite(x) || x < 0) || parts.length < 2 || parts.length > 3) throw new Error('bad');
      const [h, m, s] = parts.length === 3 ? parts : [0, parts[0], parts[1]];
      if (m > 59 || s > 59) throw new Error('bad');
      const total = h * 3600 + m * 60 + s;
      return dl(text, String(total), ctx, [
        [L(ctx, 'seconds'), String(total)],
        [L(ctx, 'minutes'), (total / 60).toFixed(2)],
        [L(ctx, 'hours'), (total / 3600).toFixed(4)],
      ], 'seconds.txt');
    },
  }),
  'next-weekday': dateTool({
    label: F('A date', 'تاريخ'),
    placeholder: '2024-05-15',
    extraStrings: { which: F('Which weekday', 'أي يوم من الأسبوع') },
    options: (ctx) => [{ name: 'wd', type: 'select', value: '5', label: F('Which weekday', 'أي يوم من الأسبوع'), options: WEEKDAY_OPTS(ctx) }],
    run: (text, o, ctx) => {
      const { ms } = parseDate(text);
      const target = Number(o.wd);
      const delta = ((target - dowOf(ms) + 7) % 7) || 7;
      const out = iso(ms + delta * DAY);
      return dl(text, out, ctx, [
        [ctx.s('result'), out],
        [L(ctx, 'daysAhead'), String(delta)],
        [ctx.s('weekday'), wdName(ms + delta * DAY, ctx.lang)],
      ], 'next-weekday.txt');
    },
  }),
  'add-business-days': dateTool({
    label: F('A starting date', 'تاريخ البداية'),
    placeholder: '2024-05-15',
    extraStrings: { days: F('Business days to add', 'أيام العمل المضافة') },
    options: [{ name: 'days', type: 'number', value: 3, label: F('Business days to add (negative to go back)', 'أيام العمل المضافة (سالب للرجوع)') }],
    run: (text, o, ctx) => {
      const { ms } = parseDate(text);
      const n = Math.round(Number(o.days) || 0);
      const step = n < 0 ? -1 : 1;
      let left = Math.abs(n);
      let at = ms;
      let guard = 0;
      while (left > 0 && guard++ < 100000) {
        at += step * DAY;
        const w = dowOf(at);
        if (w !== 0 && w !== 6) left--;
      }
      const out = iso(at);
      return dl(text, out, ctx, [
        [ctx.s('result'), out],
        [ctx.s('weekday'), wdName(at, ctx.lang)],
        [L(ctx, 'calendarDays'), String(Math.round((at - ms) / DAY))],
      ], 'business-days-add.txt');
    },
  }),
  'date-to-unix': dateTool({
    label: F('A date and time', 'تاريخ ووقت'),
    placeholder: '2024-01-01T00:00:00Z',
    extraStrings: { seconds: F('Unix seconds', 'ثواني يونكس') },
    run: (text, o, ctx) => {
      const { ms } = parseDate(text);
      const secs = Math.floor(ms / 1000);
      return dl(text, String(secs), ctx, [
        [ctx.s('seconds'), String(secs)],
        [L(ctx, 'milliseconds'), String(ms)],
        [L(ctx, 'iso'), isoFull(ms)],
      ], 'unix.txt');
    },
  }),
  'unix-to-date': dateTool({
    label: F('A Unix timestamp', 'طابع يونكس'),
    placeholder: '1704067200',
    extraStrings: { date: F('Date and time (UTC)', 'التاريخ والوقت (UTC)') },
    run: (text, o, ctx) => {
      const raw = String(text).trim().replace(/,/g, '');
      const n = Number(raw);
      if (!Number.isFinite(n)) throw new Error('bad');
      const ms = Math.abs(n) >= 1e11 ? n : n * 1000;
      const out = isoFull(ms);
      return dl(text, out, ctx, [
        [ctx.s('date'), out],
        [ctx.s('weekday'), wdName(ms, ctx.lang)],
        [L(ctx, 'dateOnly'), iso(ms)],
      ], 'unix-date.txt');
    },
  }),
};

export { tools };
export default tools;
