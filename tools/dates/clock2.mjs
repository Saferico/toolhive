/* tools/dates/clock2.mjs — durations, ranges, names and time zones. */
import { textTool, out, F } from '../_kit.mjs';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function parse(text) {
  const m = String(text).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return null;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)));
  if (Number.isNaN(dt.getTime())) return null;
  if (dt.getUTCMonth() !== Number(m[2]) - 1 || dt.getUTCDate() !== Number(m[3])) return null;
  return dt;
}

const iso = (d) => `${String(d.getUTCFullYear()).padStart(4, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const ZONES = [
  ['UTC', 'UTC'], ['Africa/Cairo', 'Cairo'], ['Europe/London', 'London'], ['Europe/Paris', 'Paris'],
  ['Europe/Istanbul', 'Istanbul'], ['Asia/Dubai', 'Dubai'], ['Asia/Riyadh', 'Riyadh'], ['Asia/Karachi', 'Karachi'],
  ['Asia/Kolkata', 'Kolkata'], ['Asia/Singapore', 'Singapore'], ['Asia/Tokyo', 'Tokyo'], ['Australia/Sydney', 'Sydney'],
  ['America/New_York', 'New York'], ['America/Chicago', 'Chicago'], ['America/Denver', 'Denver'], ['America/Los_Angeles', 'Los Angeles'],
];

export const tools = {
  'timezone-offsets': textTool({
    input: { rows: 2, placeholder: '2026-12-15 12:00' },
    strings: {
      label: F('A moment in UTC, YYYY-MM-DD HH:MM (blank for now)', 'لحظة بتوقيت UTC، YYYY-MM-DD HH:MM (اتركه فارغاً للآن)'),
      zones: F('Zones', 'المناطق'),
      bad: F('Use a time like 2026-12-15 12:00', 'استخدم وقتاً مثل 2026-12-15 12:00'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim();
      const when = raw ? parse(raw) : new Date();
      if (!when) throw new Error(ctx.s('bad'));
      const rows = ZONES.map(([zone, label]) => {
        const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short', weekday: 'short', hour12: false });
        return [label, fmt.format(when)];
      });
      return out(rows.map(([k, v]) => `${k.padEnd(12)} ${v}`).join('\n'), ctx.s('zones', { n: rows.length }), {
        name: 'timezones.txt', kv: [[ctx.s('zones'), String(rows.length)]],
      });
    },
  }),

  'duration-between': textTool({
    input: { rows: 4, placeholder: '2026-01-05 09:00\n2026-03-08 17:30' },
    strings: {
      label: F('Two moments, one per line', 'لحظتان، واحدة في كل سطر'),
      human: F('Duration', 'المدة'),
      days: F('Days', 'الأيام'),
      hours: F('Hours', 'الساعات'),
      minutes: F('Minutes', 'الدقائق'),
      workdays: F('Working days', 'أيام العمل'),
      bad: F('Write two moments like 2026-01-05 09:00', 'اكتب لحظتين مثل 2026-01-05 09:00'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (rows.length !== 2) throw new Error(ctx.s('bad'));
      const a = parse(rows[0]), b = parse(rows[1]);
      if (!a || !b) throw new Error(ctx.s('bad'));
      const ms = Math.abs(b - a);
      const days = Math.floor(ms / 86400000);
      const hours = Math.floor((ms % 86400000) / 3600000);
      const minutes = Math.floor((ms % 3600000) / 60000);
      let workdays = 0;
      const start = new Date(Math.min(a, b)), end = new Date(Math.max(a, b));
      const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
      while (cursor < end) {
        const d = cursor.getUTCDay();
        if (d !== 0 && d !== 6) workdays++;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      const human = `${plural(days, 'day', 'days')}, ${plural(hours, 'hour', 'hours')}, ${plural(minutes, 'minute', 'minutes')}`;
      return out(human, ctx.s('human'), {
        name: 'duration.txt',
        kv: [[ctx.s('days'), String(days)], [ctx.s('hours'), String(hours)], [ctx.s('minutes'), String(minutes)], [ctx.s('workdays'), String(workdays)]],
      });
    },
  }),

  'date-truncate': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date as YYYY-MM-DD', 'تاريخ بصيغة YYYY-MM-DD'),
      what: F('Round down to', 'قرّب إلى'),
      day: F('The day itself', 'اليوم نفسه'),
      week: F('Start of the week (Monday)', 'بداية الأسبوع (الاثنين)'),
      month: F('Start of the month', 'بداية الشهر'),
      quarter: F('Start of the quarter', 'بداية الربع'),
      year: F('Start of the year', 'بداية السنة'),
      result: F('Result', 'النتيجة'),
      bad: F('Use a date like 2026-12-15', 'استخدم تاريخاً مثل 2026-12-15'),
    },
    options: [{
      name: 'what', type: 'select', value: 'week', label: F('Round down to', 'قرّب إلى'),
      options: [
        { value: 'day', label: F('The day itself', 'اليوم نفسه') },
        { value: 'week', label: F('Start of the week', 'بداية الأسبوع') },
        { value: 'month', label: F('Start of the month', 'بداية الشهر') },
        { value: 'quarter', label: F('Start of the quarter', 'بداية الربع') },
        { value: 'year', label: F('Start of the year', 'بداية السنة') },
      ],
    }],
    run(text, o, ctx) {
      const d = parse(text);
      if (!d) throw new Error(ctx.s('bad'));
      const what = o.what || 'week';
      let r = new Date(d);
      if (what === 'week') {
        const day = (d.getUTCDay() + 6) % 7;
        r = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
      } else if (what === 'month') r = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
      else if (what === 'quarter') r = new Date(Date.UTC(d.getUTCFullYear(), Math.floor(d.getUTCMonth() / 3) * 3, 1));
      else if (what === 'year') r = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
      return out(iso(r), ctx.s('result'), {
        name: 'truncated.txt', kv: [[ctx.s('result'), iso(r)], [ctx.s('what'), what]],
      });
    },
  }),

  'date-to-words': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date as YYYY-MM-DD', 'تاريخ بصيغة YYYY-MM-DD'),
      long: F('Written out', 'مكتوباً'),
      weekday: F('Day of week', 'يوم الأسبوع'),
      short: F('Short form', 'صيغة قصيرة'),
      bad: F('Use a date like 2026-12-15', 'استخدم تاريخاً مثل 2026-12-15'),
    },
    run(text, o, ctx) {
      const d = parse(text);
      if (!d) throw new Error(ctx.s('bad'));
      const weekday = d.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
      const long = `${weekday}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      const short = `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`;
      return out(long, ctx.s('long'), {
        name: 'date.txt', kv: [[ctx.s('weekday'), weekday], [ctx.s('short'), short], [ctx.s('long'), long]],
      });
    },
  }),

  'date-validate': textTool({
    input: { rows: 2, placeholder: '2026-02-30' },
    strings: {
      label: F('A date to check', 'تاريخ للتحقق'),
      valid: F('A real date', 'تاريخ صحيح'),
      invalid: F('Not a real date', 'ليس تاريخاً صحيحاً'),
      day: F('Day of week', 'يوم الأسبوع'),
      daysLeft: F('Days left in the month', 'الأيام المتبقية في الشهر'),
      bad: F('Type a date like 2026-12-15 or 15/12/2026', 'اكتب تاريخاً مثل 2026-12-15 أو 15/12/2026'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim();
      const a = parse(raw);
      const b = raw.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
      const fromSlash = b ? parse(`${b[3]}-${b[2]}-${b[1]}`) : null;
      if (!a && !fromSlash) {
        if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(raw) || /^\d{1,2}[/.]\d{1,2}[/.]\d{4}$/.test(raw)) {
          return out(ctx.s('invalid'), ctx.s('invalid'), { ok: false, kv: [[ctx.s('valid'), ctx.s('invalid')]] });
        }
        throw new Error(ctx.s('bad'));
      }
      const d = a || fromSlash;
      const daysInMonth = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      return out(ctx.s('valid'), ctx.s('valid'), {
        name: 'check.txt',
        kv: [
          [ctx.s('valid'), ctx.s('valid')],
          [ctx.s('day'), d.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })],
          [ctx.s('daysLeft'), String(daysInMonth - d.getUTCDate())],
        ],
      });
    },
  }),

  'sort-dates': textTool({
    input: { rows: 8, placeholder: '2026-12-15\n2025-01-02\n15/03/2026' },
    strings: {
      label: F('One date per line, any common format', 'تاريخ في كل سطر، بأي صيغة شائعة'),
      order: F('Order', 'الترتيب'),
      asc: F('Oldest first', 'الأقدم أولاً'),
      desc: F('Newest first', 'الأحدث أولاً'),
      count: F('Dates', 'التواريخ'),
      bad: F('Could not read one of those dates', 'لم أستطع قراءة أحد التواريخ'),
      empty: F('No dates found', 'لم أجد تواريخ'),
    },
    options: [{ name: 'order', type: 'select', value: 'asc', label: F('Order', 'الترتيب'), options: [{ value: 'asc', label: F('Oldest first', 'الأقدم أولاً') }, { value: 'desc', label: F('Newest first', 'الأحدث أولاً') }] }],
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const parsed = rows.map((r) => {
        const direct = parse(r);
        if (direct) return { raw: r, d: direct };
        const m = r.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
        const alt = m ? parse(`${m[3]}-${m[2]}-${m[1]}`) : null;
        if (!alt) throw new Error(ctx.s('bad'));
        return { raw: r, d: alt };
      });
      parsed.sort((x, y) => x.d - y.d);
      if ((o.order || 'asc') === 'desc') parsed.reverse();
      return out(parsed.map((p) => p.raw).join('\n'), ctx.s('count', { n: parsed.length }), { name: 'sorted.txt', kv: [[ctx.s('count'), String(parsed.length)]] });
    },
  }),

  'date-range-list': textTool({
    input: { rows: 2, placeholder: '2026-12-01..2026-12-05' },
    strings: {
      label: F('A range as start..end', 'مدى بالشكل بداية..نهاية'),
      step: F('Step in days', 'الخطوة بالأيام'),
      dates: F('Dates', 'التواريخ'),
      weekdays: F('Weekdays only', 'أيام العمل فقط'),
      bad: F('Write a range like 2026-12-01..2026-12-05', 'اكتب مدى مثل 2026-12-01..2026-12-05'),
      wide: F('That range is too long: keep it under 3660 dates', 'هذا المدى طويل جداً: اجعله أقل من 3660 تاريخاً'),
    },
    options: [
      { name: 'step', type: 'number', value: '1', label: F('Step in days', 'الخطوة بالأيام') },
      { name: 'weekdays', type: 'checkbox', value: false, label: F('Weekdays only', 'أيام العمل فقط') },
    ],
    run(text, o, ctx) {
      const m = String(text).trim().match(/^(\S+)\s*(?:\.\.|to|–)\s*(\S+)$/);
      const a = m ? parse(m[1]) : null;
      const b = m ? parse(m[2]) : null;
      if (!a || !b) throw new Error(ctx.s('bad'));
      const step = Math.max(1, Number(o.step || 1));
      const list = [];
      const cursor = new Date(Math.min(a, b));
      const end = new Date(Math.max(a, b));
      while (cursor <= end) {
        if (!o.weekdays || (cursor.getUTCDay() !== 0 && cursor.getUTCDay() !== 6)) list.push(iso(cursor));
        cursor.setUTCDate(cursor.getUTCDate() + step);
        if (list.length > 3660) throw new Error(ctx.s('wide'));
      }
      return out(list.join('\n'), ctx.s('dates', { n: list.length }), { name: 'dates.txt', kv: [[ctx.s('dates'), String(list.length)]] });
    },
  }),

  'leap-years': textTool({
    input: { rows: 2, placeholder: '2024' },
    strings: {
      label: F('A starting year', 'سنة البداية'),
      count: F('How many years to list', 'كم سنة لعرضها'),
      leap: F('Leap', 'كبيسة'),
      no: F('Not leap', 'غير كبيسة'),
      next: F('Next leap year', 'السنة الكبيسة التالية'),
      list: F('Leap years', 'السنوات الكبيسة'),
      bad: F('Use a year between 1583 and 4099', 'استخدم سنة بين 1583 و4099'),
    },
    options: [{ name: 'count', type: 'number', value: '12', label: F('How many years to list', 'كم سنة لعرضها') }],
    run(text, o, ctx) {
      const y = Number(String(text).trim());
      if (!Number.isInteger(y) || y < 1583 || y > 4099) throw new Error(ctx.s('bad'));
      const span = Math.min(100, Math.max(1, Number(o.count || 12)));
      const isLeap = (n) => (n % 4 === 0 && n % 100 !== 0) || n % 400 === 0;
      const list = [];
      let n = y;
      while (list.length < span && n < 4099) { if (isLeap(n)) list.push(n); n++; }
      return out(list.join(', '), ctx.s('leap'), {
        name: 'leap-years.txt',
        kv: [[ctx.s('leap'), isLeap(y) ? ctx.s('leap') : ctx.s('no')], [ctx.s('next'), String(list[0] || '—')], [ctx.s('list'), list.join(', ')]],
      });
    },
  }),
};

export default tools;
