/* tools/dev/cron.mjs — when a cron expression will next fire. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const NAMES = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6,
};

function value(token, names) {
  const t = String(token).trim().toLowerCase();
  if (names && names[t] !== undefined) return names[t];
  if (!/^\d+$/.test(t)) throw new Error('BAD_TOKEN');
  return Number(t);
}

function parseField(src, min, max, names) {
  const out = new Set();
  const text = String(src).trim();
  if (!text) throw new Error('EMPTY_FIELD');
  for (const raw of text.split(',')) {
    const part = raw.trim();
    if (!part) throw new Error('EMPTY_FIELD');
    let body = part, step = 1;
    const slash = part.indexOf('/');
    if (slash >= 0) {
      body = part.slice(0, slash);
      step = value(part.slice(slash + 1), null);
      if (step < 1) throw new Error('BAD_STEP');
    }
    let lo, hi;
    if (body === '*') { lo = min; hi = max; }
    else if (body.includes('-')) {
      const [a, b] = body.split('-');
      lo = value(a, names); hi = value(b, names);
      if (lo > hi) throw new Error('BAD_RANGE');
    } else {
      lo = value(body, names);
      hi = slash >= 0 ? max : lo;
    }
    if (lo < min || hi > max || lo > max) throw new Error('OUT_OF_RANGE');
    for (let v = lo; v <= hi; v += step) out.add(v);
  }
  return out;
}

export function parseCron(expr) {
  const fields = String(expr).trim().split(/\s+/).filter(Boolean);
  if (fields.length !== 5) throw new Error('FIELDS');
  const minute = parseField(fields[0], 0, 59, null);
  const hour = parseField(fields[1], 0, 23, null);
  const dom = parseField(fields[2], 1, 31, null);
  const month = parseField(fields[3], 1, 12, NAMES);
  const dowRaw = parseField(fields[4], 0, 7, NAMES);
  const dow = new Set([...dowRaw].map((d) => (d === 7 ? 0 : d)));
  return {
    minute, hour, dom, month, dow,
    domStar: fields[2].trim() === '*',
    dowStar: fields[4].trim() === '*',
  };
}

const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;

export function nextRuns(expr, fromMs, count = 5) {
  const c = parseCron(expr);
  const minutes = [...c.minute].sort((a, b) => a - b);
  const hours = [...c.hour].sort((a, b) => a - b);
  const out = [];
  const start = new Date(fromMs);
  let day = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  for (let i = 0; i < 4000 && out.length < count; i++) {
    const d = new Date(day);
    const monthOk = c.month.has(d.getUTCMonth() + 1);
    const domOk = c.dom.has(d.getUTCDate());
    const dowOk = c.dow.has(d.getUTCDay());
    let dayOk;
    if (!c.domStar && !c.dowStar) dayOk = domOk || dowOk;
    else if (!c.domStar) dayOk = domOk;
    else if (!c.dowStar) dayOk = dowOk;
    else dayOk = true;
    if (monthOk && dayOk) {
      for (const h of hours) {
        for (const m of minutes) {
          const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m);
          if (t > fromMs && out.length < count) out.push(t);
        }
        if (out.length >= count) break;
      }
    }
    day += 86400000;
  }
  return out;
}

export const tools = {
  'cron-next': {
    strings: {
      label: F('A cron expression (5 fields)', 'تعبير cron (خمسة حقول)'),
      run: F('Show the next runs', 'اعرض التشغيلات القادمة'),
      done: F('{n} upcoming runs', '{n} تشغيلة قادمة'),
      from: F('Count from (UTC)', 'احسب من (UTC)'),
      count: F('How many runs', 'عدد التشغيلات'),
      bad: F('That is not a cron expression: use five fields, like 0 9 * * 1-5', 'هذا ليس تعبير cron: استخدم خمسة حقول مثل 0 9 * * 1-5'),
      range: F('A value is out of range for its field', 'قيمة خارج نطاق حقلها'),
      rangeBad: F('The end of a range is before its start', 'نهاية النطاق قبل بدايته'),
      fields: F('Fields', 'الحقول'),
      next: F('Next run', 'التشغيلة القادمة'),
      perDay: F('Runs per day', 'تشغيلات في اليوم'),
      utc: F('Times are UTC', 'الأوقات بتوقيت UTC'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '0 9 * * 1-5', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'from', type: 'text', value: '2026-01-01T00:00:00Z', label: ctx.s('from') },
          { name: 'count', type: 'number', value: 5, min: 1, max: 50, label: ctx.s('count') },
        ],
        run: (text, o) => {
          const expr = text.trim();
          if (!expr) throw new Error(ctx.s('bad'));
          const fromRaw = String(o.from || '').trim();
          const fromMs = fromRaw ? Date.parse(fromRaw) : Date.now();
          if (!Number.isFinite(fromMs)) throw new Error(ctx.s('bad'));
          const count = Math.max(1, Math.min(50, Number(o.count) || 5));
          let runs;
          try { runs = nextRuns(expr, fromMs, count); }
          catch (e) {
            if (e.message === 'BAD_RANGE') throw new Error(ctx.s('rangeBad'));
            if (e.message === 'OUT_OF_RANGE' || e.message === 'BAD_STEP' || e.message === 'BAD_TOKEN') throw new Error(ctx.s('range'));
            throw new Error(ctx.s('bad'));
          }
          if (!runs.length) throw new Error(ctx.s('bad'));
          const lines = runs.map((t) => stamp(new Date(t)));
          const perDay = new Set(lines.map((l) => l.slice(0, 10))).size;
          return {
            text: lines.join('\n'),
            note: ctx.s('done', { n: lines.length }),
            downloads: [{ blob: blobFromText(`${expr}\n${lines.join('\n')}\n`, 'text/plain;charset=utf-8'), name: 'cron-next.txt' }],
            kv: [
              [ctx.s('next'), lines[0]],
              [ctx.s('fields'), String(expr.trim().split(/\s+/).length)],
              [ctx.s('perDay'), String(Math.round(lines.length / perDay))],
              [ctx.s('utc'), 'UTC'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
