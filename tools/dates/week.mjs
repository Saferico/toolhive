/* tools/dates/week.mjs — ISO week number and the week's edges. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

function isoWeek(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return { week, year: d.getUTCFullYear(), weekday: day };
}

export const tools = {
  'week-number': {
    strings: {
      label: F('A date, like 2026-12-11', 'تاريخ مثل 2026-12-11'),
      run: F('Find the week', 'اعرف الأسبوع'),
      done: F('Found', 'تم'),
      bad: F('Use a date as YYYY-MM-DD', 'استخدم تاريخاً بصيغة YYYY-MM-DD'),
      week: F('ISO week', 'أسبوع ISO'),
      weekday: F('Weekday', 'يوم الأسبوع'),
      monday: F('Monday of that week', 'الاثنين من ذلك الأسبوع'),
      sunday: F('Sunday of that week', 'الأحد من ذلك الأسبوع'),
      year: F('ISO week-year', 'سنة أسبوع ISO'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026-12-11', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const m = text.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
          if (!m) throw new Error(ctx.s('bad'));
          const [, y, mo, da] = m.map(Number);
          const date = new Date(Date.UTC(y, mo - 1, da));
          if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== da) throw new Error(ctx.s('bad'));
          const { week, year, weekday } = isoWeek(date);
          const monday = new Date(date);
          monday.setUTCDate(date.getUTCDate() - (weekday - 1));
          const sunday = new Date(monday);
          sunday.setUTCDate(monday.getUTCDate() + 6);
          const fmt = (d) => d.toISOString().slice(0, 10);
          const body = `${ctx.s('week')}: ${year}-W${String(week).padStart(2, '0')}\n${ctx.s('monday')}: ${fmt(monday)}\n${ctx.s('sunday')}: ${fmt(sunday)}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'week-number.txt' }],
            kv: [
              [ctx.s('week'), `W${String(week).padStart(2, '0')}`],
              [ctx.s('year'), String(year)],
              [ctx.s('monday'), fmt(monday)],
              [ctx.s('sunday'), fmt(sunday)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
