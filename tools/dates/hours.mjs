/* tools/dates/hours.mjs — working hours between two moments, and readable durations. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export function workingHours(fromMs, toMs, startHour, endHour, weekend = [0, 6]) {
  if (toMs <= fromMs) return 0;
  const perDay = (endHour - startHour) * 3600000;
  let total = 0;
  const day = new Date(fromMs);
  day.setHours(0, 0, 0, 0);
  for (let i = 0; i < 3660; i++) {
    const t0 = day.getTime();
    if (t0 > toMs) break;
    const dow = new Date(t0).getDay();
    if (!weekend.includes(dow)) {
      const open = t0 + startHour * 3600000;
      const close = t0 + endHour * 3600000;
      const lo = Math.max(open, fromMs);
      const hi = Math.min(close, toMs);
      if (hi > lo) total += hi - lo;
    }
    day.setDate(day.getDate() + 1);
  }
  return { ms: total, days: total / perDay };
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const units = [
    ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1],
  ];
  const parts = [];
  let left = s;
  for (const [name, size] of units) {
    const n = Math.floor(left / size);
    if (n) {
      parts.push(`${n} ${name}${n === 1 ? '' : 's'}`);
      left -= n * size;
    }
  }
  return parts.length ? parts.join(' ') : '0 seconds';
}

export const tools = {
  'working-hours-between': {
    strings: {
      label: F('Two date-times, one per line', 'تاريخان ووقتان، واحد في كل سطر'),
      run: F('Count the working hours', 'احسب ساعات العمل'),
      done: F('{h} working hours', '{h} ساعة عمل'),
      bad: F('Use two date-times like 2026-01-05T09:00 and 2026-01-06T17:00', 'استخدم تاريخين ووقتين مثل 2026-01-05T09:00 و2026-01-06T17:00'),
      order: F('The second moment is before the first', 'اللحظة الثانية قبل الأولى'),
      start: F('Working day starts (hour)', 'بداية يوم العمل (الساعة)'),
      end: F('Working day ends (hour)', 'نهاية يوم العمل (الساعة)'),
      hours: F('Working hours', 'ساعات العمل'),
      days: F('Working days', 'أيام العمل'),
      total: F('Clock time between', 'الوقت الكلي بينهما'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '2026-01-05T09:00\n2026-01-06T17:00', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'start', type: 'number', value: 9, min: 0, max: 23, label: ctx.s('start') },
          { name: 'end', type: 'number', value: 17, min: 1, max: 24, label: ctx.s('end') },
        ],
        run: (text, o) => {
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (lines.length < 2) throw new Error(ctx.s('bad'));
          const a = Date.parse(lines[0]);
          const b = Date.parse(lines[1]);
          if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error(ctx.s('bad'));
          if (b < a) throw new Error(ctx.s('order'));
          const startHour = Math.max(0, Math.min(23, Number(o.start) ?? 9));
          const endHour = Math.max(startHour + 1, Math.min(24, Number(o.end) ?? 17));
          const r = workingHours(a, b, startHour, endHour);
          const hours = round(r.ms / 3600000, 2);
          const body = `${hours}`;
          return {
            text: body,
            note: ctx.s('done', { h: hours }),
            downloads: [{ blob: blobFromText(`${hours}\n`, 'text/plain;charset=utf-8'), name: 'working-hours.txt' }],
            kv: [
              [ctx.s('hours'), String(hours)],
              [ctx.s('days'), String(round(r.days, 2))],
              [ctx.s('total'), formatDuration((b - a) / 1000)],
            ],
          };
        },
      });
    },
  },
  'duration-format': {
    strings: {
      label: F('A number of seconds', 'عدد الثواني'),
      run: F('Write it out', 'اكتبه'),
      done: F('{d}', '{d}'),
      bad: F('Enter a whole number of seconds', 'أدخل عدداً صحيحاً من الثواني'),
      human: F('In words', 'بالكلمات'),
      iso: F('ISO 8601', 'ISO 8601'),
      clock: F('Clock', 'ساعة'),
      hours: F('Hours', 'الساعات'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '90061', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = String(text).trim().replace(/[,_ ]/g, '');
          if (!/^\d+$/.test(raw)) throw new Error(ctx.s('bad'));
          const s = Number(raw);
          const human = formatDuration(s);
          const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
          const iso = `PT${hh ? `${hh}H` : ''}${mm ? `${mm}M` : ''}${ss || (!hh && !mm) ? `${ss}S` : ''}`;
          const clock = `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
          return {
            text: human,
            note: ctx.s('done', { d: human }),
            downloads: [{ blob: blobFromText(`${human}\n`, 'text/plain;charset=utf-8'), name: 'duration.txt' }],
            kv: [
              [ctx.s('human'), human],
              [ctx.s('iso'), iso],
              [ctx.s('clock'), clock],
              [ctx.s('hours'), String(round(s / 3600, 2))],
            ],
          };
        },
      });
    },
  },
};

export default tools;
