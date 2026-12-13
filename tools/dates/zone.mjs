/* tools/dates/zone.mjs — move a wall-clock time between time zones. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const ZONES = ['UTC', 'Africa/Cairo', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney'];

function partsIn(instant, zone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const out = {};
  for (const p of fmt.formatToParts(new Date(instant))) if (p.type !== 'literal') out[p.type] = Number(p.value);
  return out;
}

function offsetAt(instant, zone) {
  const p = partsIn(instant, zone);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant / 1000) * 1000;
}

export function convertWall(wallUtcMs, from, to) {
  let instant = wallUtcMs - offsetAt(wallUtcMs, from);
  instant = wallUtcMs - offsetAt(instant, from);
  const p = partsIn(instant, to);
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${p.year}-${pad(p.month)}-${pad(p.day)} ${pad(p.hour)}:${pad(p.minute)}`;
  return { instant, stamp, offsetFrom: offsetAt(instant, from) / 3600000, offsetTo: offsetAt(instant, to) / 3600000 };
}

export const tools = {
  'timezone-convert': {
    strings: {
      label: F('Date and time, like 2026-12-11 09:00', 'تاريخ ووقت مثل 2026-12-11 09:00'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      from: F('From', 'من'),
      to: F('To', 'إلى'),
      result: F('Converted time', 'الوقت المحوَّل'),
      diff: F('Time difference', 'فرق التوقيت'),
      utc: F('In UTC', 'بتوقيت UTC'),
      bad: F('Use a date and time as YYYY-MM-DD HH:MM', 'استخدم تاريخاً ووقتاً بصيغة YYYY-MM-DD HH:MM'),
    },
    mount(root, ctx) {
      const opts = ZONES.map((z) => ({ value: z, label: z }));
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '2026-12-11 09:00', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'from', type: 'select', value: 'Africa/Cairo', label: ctx.s('from'), options: opts },
          { name: 'to', type: 'select', value: 'America/New_York', label: ctx.s('to'), options: opts },
        ],
        run: (text, o) => {
          const m = text.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})$/);
          if (!m) throw new Error(ctx.s('bad'));
          const [, y, mo, da, hh, mi] = m.map(Number);
          const wall = Date.UTC(y, mo - 1, da, hh, mi, 0);
          const check = new Date(wall);
          if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== da || hh > 23 || mi > 59) throw new Error(ctx.s('bad'));
          const from = ZONES.includes(o.from) ? o.from : 'UTC';
          const to = ZONES.includes(o.to) ? o.to : 'UTC';
          const r = convertWall(wall, from, to);
          const diff = r.offsetTo - r.offsetFrom;
          const diffText = `${diff >= 0 ? '+' : ''}${diff} h`;
          const utc = new Date(r.instant).toISOString().slice(0, 16).replace('T', ' ');
          const body = `${from}: ${text.trim().replace('T', ' ')}\n${to}: ${r.stamp}\n${ctx.s('diff')}: ${diffText}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'timezone-convert.txt' }],
            kv: [
              [ctx.s('from'), `${from} (UTC${r.offsetFrom >= 0 ? '+' : ''}${r.offsetFrom})`],
              [ctx.s('to'), `${to} (UTC${r.offsetTo >= 0 ? '+' : ''}${r.offsetTo})`],
              [ctx.s('result'), r.stamp],
              [ctx.s('diff'), diffText],
              [ctx.s('utc'), utc],
            ],
          };
        },
      });
    },
  },
};

export default tools;
