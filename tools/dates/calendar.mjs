/* tools/dates/calendar.mjs — a month as a grid, and ISO week numbers. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push('');
  for (let d = 1; d <= days; d++) cells.push(String(d));
  while (cells.length % 7) cells.push('');
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return { days, rows };
}

export function isoWeek(ms) {
  const d = new Date(ms);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  return { year: t.getUTCFullYear(), week: Math.ceil(((t - yearStart) / 86400000 + 1) / 7) };
}

export const tools = {
  'calendar-month': {
    strings: {
      label: F('A month, like 2026-02', 'شهر مثل 2026-02'),
      run: F('Draw it', 'ارسمه'),
      done: F('{m} {y}, {n} days', '{m} {y}، {n} يوماً'),
      bad: F('Use a month like 2026-02', 'استخدم شهراً مثل 2026-02'),
      days: F('Days', 'الأيام'),
      start: F('Starts on', 'يبدأ في'),
      weeks: F('Weeks shown', 'الأسابيع المعروضة'),
      title: F('Month', 'الشهر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026-02', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const m = String(text).trim().match(/^(\d{4})-(\d{1,2})$/);
          if (!m) throw new Error(ctx.s('bad'));
          const year = Number(m[1]), month = Number(m[2]);
          if (month < 1 || month > 12) throw new Error(ctx.s('bad'));
          const { days, rows } = monthGrid(year, month);
          const head = 'Mo Tu We Th Fr Sa Su';
          const body = [head, ...rows.map((r) => r.map((c) => (c ? c.padStart(2, ' ') : '  ')).join(' '))].join('\n');
          const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
          return {
            text: body,
            note: ctx.s('done', { m: MONTHS[month - 1], y: year, n: days }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'month.txt' }],
            kv: [
              [ctx.s('title'), `${MONTHS[month - 1]} ${year}`],
              [ctx.s('days'), String(days)],
              [ctx.s('start'), ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][firstDow]],
              [ctx.s('weeks'), String(rows.length)],
            ],
          };
        },
      });
    },
  },
  'iso-week-date': {
    strings: {
      label: F('An ISO week like 2026-W02, or a date to find its week', 'أسبوع ISO مثل 2026-W02، أو تاريخ لمعرفة أسبوعه'),
      run: F('Work it out', 'احسب'),
      done: F('{w}', '{w}'),
      bad: F('Use 2026-W02, or a date like 2026-01-05', 'استخدم 2026-W02 أو تاريخاً مثل 2026-01-05'),
      week: F('ISO week', 'أسبوع ISO'),
      monday: F('Monday', 'الاثنين'),
      sunday: F('Sunday', 'الأحد'),
      year: F('Week year', 'سنة الأسبوع'),
      days: F('Days in the week', 'أيام الأسبوع'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026-W02', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = String(text).trim();
          const w = raw.match(/^(\d{4})-?W(\d{1,2})$/i);
          let mondayMs, label;
          if (w) {
            const year = Number(w[1]), week = Number(w[2]);
            if (week < 1 || week > 53) throw new Error(ctx.s('bad'));
            const jan4 = Date.UTC(year, 0, 4);
            const dow = new Date(jan4).getUTCDay() || 7;
            mondayMs = jan4 - (dow - 1) * 86400000 + (week - 1) * 7 * 86400000;
            label = `${year}-W${pad(week)}`;
          } else {
            const d = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (!d) throw new Error(ctx.s('bad'));
            const ms = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]));
            const info = isoWeek(ms);
            label = `${info.year}-W${pad(info.week)}`;
            const dow = new Date(ms).getUTCDay() || 7;
            mondayMs = ms - (dow - 1) * 86400000;
          }
          const iso = (ms) => {
            const d = new Date(ms);
            return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
          };
          const sunday = mondayMs + 6 * 86400000;
          const body = `${label}: ${iso(mondayMs)} to ${iso(sunday)}`;
          return {
            text: body,
            note: ctx.s('done', { w: label }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'iso-week.txt' }],
            kv: [
              [ctx.s('week'), label],
              [ctx.s('monday'), iso(mondayMs)],
              [ctx.s('sunday'), iso(sunday)],
              [ctx.s('year'), label.slice(0, 4)],
              [ctx.s('days'), '7'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
