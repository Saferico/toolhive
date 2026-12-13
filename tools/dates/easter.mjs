/* tools/dates/easter.mjs — Easter Sunday in both calendars. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function westernEaster(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

export function orthodoxEaster(y) {
  const a = y % 4, b = y % 7, c = y % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  // Julian calendar date; add the 13-day gap for 1900-2099.
  const julian = new Date(Date.UTC(y, month - 1, day));
  julian.setUTCDate(julian.getUTCDate() + 13);
  return { month: julian.getUTCMonth() + 1, day: julian.getUTCDate(), year: julian.getUTCFullYear() };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const tools = {
  easter: {
    strings: {
      label: F('A year', 'سنة'),
      run: F('Find Easter', 'اعرف عيد الفصح'),
      done: F('Found', 'تم'),
      western: F('Western Easter', 'عيد الفصح الغربي'),
      orthodox: F('Orthodox Easter', 'عيد الفصح الأرثوذكسي'),
      gap: F('Weeks apart', 'الفارق بالأسابيع'),
      bad: F('Use a year between 1583 and 4099', 'استخدم سنة بين 1583 و4099'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const y = Number(text.trim());
          if (!Number.isInteger(y) || y < 1583 || y > 4099) throw new Error(ctx.s('bad'));
          const w = westernEaster(y);
          const o = orthodoxEaster(y);
          const fmt = (d) => `${d.year || y}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
          const wDate = new Date(Date.UTC(y, w.month - 1, w.day));
          const oDate = new Date(Date.UTC(o.year, o.month - 1, o.day));
          const weeks = Math.round((oDate - wDate) / (7 * 86400000));
          const body = `${ctx.s('western')}: ${fmt(w)} (${MONTHS[w.month - 1]} ${w.day})\n${ctx.s('orthodox')}: ${fmt(o)} (${MONTHS[o.month - 1]} ${o.day})`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'easter.txt' }],
            kv: [
              [ctx.s('western'), `${MONTHS[w.month - 1]} ${w.day}`],
              [ctx.s('orthodox'), `${MONTHS[o.month - 1]} ${o.day}`],
              [ctx.s('gap'), String(weeks)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
