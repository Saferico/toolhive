/* tools/dates/misc2.mjs — weeks, zodiac signs and the calendar's small curiosities. */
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

const ZODIAC = [
  [1, 20, 'Aquarius'], [2, 19, 'Pisces'], [3, 21, 'Aries'], [4, 20, 'Taurus'],
  [5, 21, 'Gemini'], [6, 21, 'Cancer'], [7, 23, 'Leo'], [8, 23, 'Virgo'],
  [9, 23, 'Libra'], [10, 23, 'Scorpio'], [11, 22, 'Sagittarius'], [12, 22, 'Capricorn'],
];

export const tools = {
  'date-add-weeks': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date, as 2026-12-15', 'تاريخ بالشكل 2026-12-15'),
      weeks: F('Weeks to add', 'الأسابيع المضافة'),
      result: F('Result', 'النتيجة'),
      weekday: F('Weekday', 'يوم الأسبوع'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    options: [{ name: 'weeks', type: 'number', value: 1, min: -5200, max: 5200, label: F('Weeks to add', 'الأسابيع المضافة') }],
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      d.setUTCDate(d.getUTCDate() + (Number(o.weeks) || 0) * 7);
      const day = DAYS[d.getUTCDay()];
      return out(iso(d), ctx.s('result') + ': ' + iso(d), { name: 'date.txt', kv: [[ctx.s('result'), iso(d)], [ctx.s('weekday'), day]] });
    },
  }),

  'zodiac-sign': textTool({
    input: { rows: 2, placeholder: '1992-10-01' },
    strings: {
      label: F('A birth date, as 1992-10-01', 'تاريخ ميلاد بالشكل 1992-10-01'),
      sign: F('Sign', 'البرج'),
      bad: F('Use a real date like 1992-10-01', 'استخدم تاريخاً حقيقياً مثل 1992-10-01'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const m = d.getUTCMonth() + 1, day = d.getUTCDate();
      const start = ZODIAC.find(([mo]) => mo === m);
      let sign;
      if (day < start[1]) sign = ZODIAC[(m + 10) % 12][2];
      else sign = start[2];
      return out(sign, ctx.s('sign') + ': ' + sign, { name: 'zodiac.txt', kv: [[ctx.s('sign'), sign]] });
    },
  }),

  'chinese-zodiac': textTool({
    input: { rows: 2, placeholder: '1992' },
    strings: {
      label: F('A year, as 1992', 'سنة، مثل 1992'),
      animal: F('Animal', 'الحيوان'),
      element: F('Element', 'العنصر'),
      bad: F('Use a year from 1900 to 2100', 'استخدم سنة من 1900 إلى 2100'),
    },
    run(text, o, ctx) {
      const y = Number(String(text).trim());
      if (!Number.isInteger(y) || y < 1900 || y > 2100) throw new Error(ctx.s('bad'));
      const animals = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
      const elements = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
      const animal = animals[((y - 4) % 12 + 12) % 12];
      const element = elements[Math.floor((((y - 4) % 10 + 10) % 10) / 2)];
      return out(`${element} ${animal}`, `${ctx.s('element')}: ${element}`, {
        name: 'chinese-zodiac.txt',
        kv: [[ctx.s('animal'), animal], [ctx.s('element'), element]],
      });
    },
  }),

  'friday-the-13th': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('Start from a date, as 2026-12-15', 'ابدأ من تاريخ بالشكل 2026-12-15'),
      count: F('How many to list', 'كم تاريخاً'),
      found: F('Dates', 'التواريخ'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    options: [{ name: 'count', type: 'number', value: 5, min: 1, max: 50, label: F('How many to list', 'كم تاريخاً') }],
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const want = Math.max(1, Number(o.count) || 5);
      const found = [];
      const cursor = new Date(d.getTime());
      while (found.length < want) {
        if (cursor.getUTCDay() === 5 && cursor.getUTCDate() === 13) found.push(iso(cursor));
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      return out(found.join('\n'), ctx.s('found') + ': ' + found.length, { name: 'friday-13.txt', kv: [[ctx.s('found'), String(found.length)]] });
    },
  }),

  'date-week-of-month': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date, as 2026-12-15', 'تاريخ بالشكل 2026-12-15'),
      week: F('Week of the month', 'أسبوع الشهر'),
      weekday: F('Weekday', 'يوم الأسبوع'),
      quarter: F('Quarter', 'الربع'),
      bad: F('Use a real date like 2026-12-15', 'استخدم تاريخاً حقيقياً مثل 2026-12-15'),
    },
    run(text, o, ctx) {
      const d = parseDate(text, ctx);
      const week = Math.ceil(d.getUTCDate() / 7);
      const quarter = Math.floor(d.getUTCMonth() / 3) + 1;
      return out(String(week), ctx.s('week') + ': ' + week, {
        name: 'week-of-month.txt',
        kv: [[ctx.s('week'), String(week)], [ctx.s('weekday'), DAYS[d.getUTCDay()]], [ctx.s('quarter'), `Q${quarter}`]],
      });
    },
  }),
};
