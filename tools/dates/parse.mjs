/* tools/dates/parse.mjs — read a date, and write one out in your own pattern. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function parseDate(text) {
  const raw = String(text).trim();
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?(Z|[+-]\d{2}:?\d{2})?$/);
  if (m) {
    const [, y, mo, d, h = '0', mi = '0', s = '0', zone] = m;
    if (!zone) return Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
    return Date.parse(raw);
  }
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : null;
}

export function isoWeek(ms) {
  const d = new Date(ms);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  return { year: t.getUTCFullYear(), week };
}

const pad = (n) => String(n).padStart(2, '0');

export function formatWith(ms, pattern) {
  const d = new Date(ms);
  const map = {
    YYYY: String(d.getUTCFullYear()),
    YY: String(d.getUTCFullYear()).slice(2),
    MMMM: MONTHS[d.getUTCMonth()],
    MMM: MONTHS[d.getUTCMonth()].slice(0, 3),
    MM: pad(d.getUTCMonth() + 1),
    M: String(d.getUTCMonth() + 1),
    DD: pad(d.getUTCDate()),
    D: String(d.getUTCDate()),
    dddd: DAYS[d.getUTCDay()],
    ddd: DAYS[d.getUTCDay()].slice(0, 3),
    HH: pad(d.getUTCHours()),
    H: String(d.getUTCHours()),
    mm: pad(d.getUTCMinutes()),
    m: String(d.getUTCMinutes()),
    ss: pad(d.getUTCSeconds()),
    s: String(d.getUTCSeconds()),
  };
  return String(pattern).replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|HH|H|mm|m|ss|s/g, (k) => map[k]);
}

export const tools = {
  'date-parse': {
    strings: {
      label: F('A date, like 2026-01-05 or 5 January 2026', 'تاريخ مثل 2026-01-05 أو 5 يناير 2026'),
      run: F('Read it', 'اقرأه'),
      done: F('Read as {d}', 'قُرئ كـ {d}'),
      bad: F('That date could not be read', 'لم يمكن قراءة هذا التاريخ'),
      iso: F('ISO date', 'تاريخ ISO'),
      weekday: F('Day of week', 'يوم الأسبوع'),
      unix: F('Unix seconds', 'ثواني يونكس'),
      week: F('ISO week', 'أسبوع ISO'),
      doy: F('Day of the year', 'يوم السنة'),
      month: F('Month', 'الشهر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026-01-05', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const ms = parseDate(text);
          if (ms === null) throw new Error(ctx.s('bad'));
          const d = new Date(ms);
          const iso = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
          const w = isoWeek(ms);
          const start = Date.UTC(d.getUTCFullYear(), 0, 1);
          const doy = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - start) / 86400000) + 1;
          const body = iso;
          return {
            text: body,
            note: ctx.s('done', { d: iso }),
            downloads: [{ blob: blobFromText(`${iso}\n`, 'text/plain;charset=utf-8'), name: 'date.txt' }],
            kv: [
              [ctx.s('iso'), iso],
              [ctx.s('weekday'), DAYS[d.getUTCDay()]],
              [ctx.s('unix'), String(Math.floor(ms / 1000))],
              [ctx.s('week'), `${w.year}-W${pad(w.week)}`],
              [ctx.s('doy'), String(doy)],
              [ctx.s('month'), MONTHS[d.getUTCMonth()]],
            ],
          };
        },
      });
    },
  },
  'date-format-tokens': {
    strings: {
      label: F('A date, like 2026-01-05', 'تاريخ مثل 2026-01-05'),
      run: F('Format it', 'نسّقه'),
      done: F('{d}', '{d}'),
      bad: F('That date could not be read', 'لم يمكن قراءة هذا التاريخ'),
      pattern: F('Pattern', 'النمط'),
      tokens: F('Tokens: YYYY YY MMMM MMM MM M DD D dddd ddd HH H mm m ss s', 'الرموز: YYYY YY MMMM MMM MM M DD D dddd ddd HH H mm m ss s'),
      result: F('Formatted', 'المنسّق'),
      iso: F('ISO date', 'تاريخ ISO'),
      short: F('Short', 'قصير'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026-01-05', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'pattern', type: 'text', value: 'dddd, D MMMM YYYY', label: ctx.s('pattern'), help: ctx.s('tokens') }],
        run: (text, o) => {
          const ms = parseDate(text);
          if (ms === null) throw new Error(ctx.s('bad'));
          const pattern = String(o.pattern || 'YYYY-MM-DD');
          const body = formatWith(ms, pattern);
          return {
            text: body,
            note: ctx.s('done', { d: body }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'formatted-date.txt' }],
            kv: [
              [ctx.s('result'), body],
              [ctx.s('pattern'), pattern],
              [ctx.s('iso'), formatWith(ms, 'YYYY-MM-DD')],
              [ctx.s('short'), formatWith(ms, 'D MMM YYYY')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
