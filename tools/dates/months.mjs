/* tools/dates/months.mjs — add or subtract whole months from a date. */
import { mountTextTool, blobFromText, lang } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

export function addMonths(y, m, d, months) {
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = ((total % 12) + 12) % 12 + 1;
  const nd = Math.min(d, daysInMonth(ny, nm));
  return { y: ny, m: nm, d: nd };
}

export const tools = {
  'add-months': {
    strings: {
      label: F('A date, like 2026-01-31', 'تاريخ مثل 2026-01-31'),
      run: F('Add the months', 'أضف الأشهر'),
      done: F('Done', 'تم'),
      months: F('Months to add', 'الأشهر المضافة'),
      result: F('Result', 'الناتج'),
      weekday: F('Weekday', 'يوم الأسبوع'),
      clamped: F('Day adjusted', 'تعديل اليوم'),
      yes: F('Yes, that month is shorter', 'نعم، ذلك الشهر أقصر'),
      no: F('No', 'لا'),
      bad: F('Use a date as YYYY-MM-DD', 'استخدم تاريخاً بصيغة YYYY-MM-DD'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026-01-31', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'months', type: 'number', value: 1, label: ctx.s('months'), help: '-1200 – 1200' }],
        run: (text, o) => {
          const m = text.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
          if (!m) throw new Error(ctx.s('bad'));
          const [, y, mo, da] = m.map(Number);
          const date = new Date(Date.UTC(y, mo - 1, da));
          if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== da) throw new Error(ctx.s('bad'));
          const months = Math.max(-1200, Math.min(1200, Math.trunc(Number(o.months)) || 0));
          const r = addMonths(y, mo, da, months);
          const stamp = `${r.y}-${String(r.m).padStart(2, '0')}-${String(r.d).padStart(2, '0')}`;
          const wd = new Date(Date.UTC(r.y, r.m - 1, r.d)).getUTCDay();
          const weekday = lang === 'ar' ? DAYS_AR[wd] : DAYS[wd];
          const clamped = r.d !== da;
          const body = `${text.trim()} ${months >= 0 ? '+' : ''}${months} → ${stamp} (${weekday})`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(stamp, 'text/plain;charset=utf-8'), name: 'date.txt' }],
            kv: [
              [ctx.s('result'), stamp],
              [ctx.s('weekday'), weekday],
              [ctx.s('clamped'), clamped ? ctx.s('yes') : ctx.s('no')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
