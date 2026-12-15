/* tools/dates/calendar2.mjs — other calendars and the arithmetic around dates. */
import { textTool, out, F } from '../_kit.mjs';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HIJRI_MONTHS = ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah'];

function parseDate(text) {
  const m = String(text).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?$/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const hh = m[4] === undefined ? 0 : Number(m[4]), mi = m[5] === undefined ? 0 : Number(m[5]);
  const dt = new Date(Date.UTC(y, mo - 1, d, hh, mi));
  if (y >= 0 && y < 100) dt.setUTCFullYear(y);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return { y, mo, d, hh, mi, dt };
}

const iso = (y, mo, d) => `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export function gregToJd(y, m, d) {
  const a = Math.trunc((m - 14) / 12);
  return Math.trunc((1461 * (y + 4800 + a)) / 4)
    + Math.trunc((367 * (m - 2 - 12 * a)) / 12)
    - Math.trunc((3 * Math.trunc((y + 4900 + a) / 100)) / 4) + d - 32075;
}

export function jdToGreg(jd) {
  let l = jd + 68569;
  const n = Math.floor((4 * l) / 146097);
  l -= Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l + 1)) / 1461001);
  l = l - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l) / 2447);
  const d = l - Math.floor((2447 * j) / 80);
  l = Math.floor(j / 11);
  const m = j + 2 - 12 * l;
  const y = 100 * (n - 49) + i + l;
  return { y, m, d };
}

export function jdToHijri(jd) {
  const l0 = jd - 1948440 + 10632;
  const n = Math.floor((l0 - 1) / 10631);
  let l = l0 - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { y: year, m: month, d: day };
}

export function hijriToJd(y, m, d) {
  return Math.floor((11 * y + 3) / 30) + 354 * y + 30 * m - Math.floor((m - 1) / 2) + d + 1948440 - 385;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const tools = {
  'gregorian-to-hijri': textTool({
    input: { rows: 2, placeholder: '2026-12-15' },
    strings: {
      label: F('A date as YYYY-MM-DD', 'تاريخ بصيغة YYYY-MM-DD'),
      hijri: F('Hijri date', 'التاريخ الهجري'),
      month: F('Hijri month', 'الشهر الهجري'),
      dayOfWeek: F('Day of week', 'يوم الأسبوع'),
      note: F('Tabular Islamic calendar, within a day of local moon sighting', 'التقويم الهجري الحسابي، بفارق يوم عن رؤية الهلال المحلية'),
      bad: F('Use a date like 2026-12-15', 'استخدم تاريخاً مثل 2026-12-15'),
    },
    run(text, o, ctx) {
      const p = parseDate(text);
      if (!p) throw new Error(ctx.s('bad'));
      const jd = gregToJd(p.y, p.mo, p.d);
      const h = jdToHijri(jd);
      const label = `${h.d} ${HIJRI_MONTHS[h.m - 1] || h.m} ${h.y} AH`;
      return out(`${iso(h.y, h.m, h.d)}\n${label}`, ctx.s('note'), {
        name: 'hijri.txt',
        kv: [[ctx.s('hijri'), iso(h.y, h.m, h.d)], [ctx.s('month'), HIJRI_MONTHS[h.m - 1] || String(h.m)], [ctx.s('dayOfWeek'), p.dt.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })]],
      });
    },
  }),

  'hijri-to-gregorian': textTool({
    input: { rows: 2, placeholder: '1447-06-05' },
    strings: {
      label: F('A Hijri date as YYYY-MM-DD', 'تاريخ هجري بصيغة YYYY-MM-DD'),
      greg: F('Gregorian date', 'التاريخ الميلادي'),
      month: F('Month', 'الشهر'),
      note: F('Tabular Islamic calendar, within a day of local moon sighting', 'التقويم الهجري الحسابي، بفارق يوم عن رؤية الهلال المحلية'),
      bad: F('Use a date like 1447-06-05', 'استخدم تاريخاً مثل 1447-06-05'),
    },
    run(text, o, ctx) {
      const p = parseDate(text);
      if (!p) throw new Error(ctx.s('bad'));
      if (p.mo < 1 || p.mo > 12) throw new Error(ctx.s('bad'));
      const g = jdToGreg(hijriToJd(p.y, p.mo, p.d));
      return out(iso(g.y, g.m, g.d), ctx.s('note'), {
        name: 'gregorian.txt',
        kv: [[ctx.s('greg'), iso(g.y, g.m, g.d)], [ctx.s('month'), MONTHS[g.m - 1]]],
      });
    },
  }),

  'julian-day': textTool({
    input: { rows: 2, placeholder: '2000-01-01' },
    strings: {
      label: F('A date as YYYY-MM-DD', 'تاريخ بصيغة YYYY-MM-DD'),
      jd: F('Julian day number', 'رقم اليوم اليولياني'),
      mjd: F('Modified Julian day', 'اليوم اليولياني المعدل'),
      unixDays: F('Days since 1970-01-01', 'أيام منذ 1970-01-01'),
      bad: F('Use a date like 2000-01-01', 'استخدم تاريخاً مثل 2000-01-01'),
    },
    run(text, o, ctx) {
      const p = parseDate(text);
      if (!p) throw new Error(ctx.s('bad'));
      const jd = gregToJd(p.y, p.mo, p.d);
      const mjd = jd - 2400000.5;
      const days = Math.floor(p.dt.getTime() / 86400000);
      return out(`JD ${jd}`, ctx.s('jd'), {
        name: 'julian-day.txt',
        kv: [[ctx.s('jd'), String(jd)], [ctx.s('mjd'), String(mjd)], [ctx.s('unixDays'), String(days)]],
      });
    },
  }),

  'relative-time': textTool({
    input: { rows: 2, placeholder: '2026-12-15 12:00' },
    strings: {
      label: F('A date and time, YYYY-MM-DD HH:MM', 'تاريخ ووقت بصيغة YYYY-MM-DD HH:MM'),
      now: F('Compare with (blank for now)', 'قارن بـ (اتركه فارغاً للآن)'),
      result: F('That was', 'الفرق'),
      days: F('Days', 'الأيام'),
      bad: F('Use a date and time like 2026-12-15 12:00', 'استخدم تاريخاً ووقتاً مثل 2026-12-15 12:00'),
    },
    options: [{ name: 'now', type: 'text', value: '', label: F('Compare with (blank for now)', 'قارن بـ (اتركه فارغاً للآن)') }],
    run(text, o, ctx) {
      const p = parseDate(text);
      if (!p) throw new Error(ctx.s('bad'));
      const ref = String(o.now || '').trim() ? parseDate(o.now) : { dt: new Date() };
      if (!ref) throw new Error(ctx.s('bad'));
      const diff = ref.dt.getTime() - p.dt.getTime();
      const mins = Math.round(Math.abs(diff) / 60000);
      const hours = Math.round(Math.abs(diff) / 3600000);
      const days = Math.round(Math.abs(diff) / 86400000);
      let human;
      if (mins < 1) human = 'just now';
      else if (mins < 60) human = `${plural(mins, 'minute', 'minutes')} ${diff >= 0 ? 'ago' : 'from now'}`;
      else if (hours < 48) human = `${plural(hours, 'hour', 'hours')} ${diff >= 0 ? 'ago' : 'from now'}`;
      else if (days < 60) human = `${plural(days, 'day', 'days')} ${diff >= 0 ? 'ago' : 'from now'}`;
      else if (days < 730) human = `${plural(Math.round(days / 30.44), 'month', 'months')} ${diff >= 0 ? 'ago' : 'from now'}`;
      else human = `${plural(Math.round(days / 365.25), 'year', 'years')} ${diff >= 0 ? 'ago' : 'from now'}`;
      return out(human, ctx.s('result'), { name: 'relative.txt', kv: [[ctx.s('result'), human], [ctx.s('days'), String(days)]] });
    },
  }),

  countdown: textTool({
    input: { rows: 2, placeholder: '2027-01-01 00:00' },
    strings: {
      label: F('The target date and time, YYYY-MM-DD HH:MM', 'التاريخ والوقت المستهدف، YYYY-MM-DD HH:MM'),
      now: F('From (blank for now)', 'من (اتركه فارغاً للآن)'),
      left: F('Time left', 'الوقت المتبقي'),
      days: F('Days', 'الأيام'),
      hours: F('Hours', 'الساعات'),
      minutes: F('Minutes', 'الدقائق'),
      past: F('That date has passed', 'هذا التاريخ مضى'),
      bad: F('Use a date and time like 2027-01-01 00:00', 'استخدم تاريخاً ووقتاً مثل 2027-01-01 00:00'),
    },
    options: [{ name: 'now', type: 'text', value: '', label: F('From (blank for now)', 'من (اتركه فارغاً للآن)') }],
    run(text, o, ctx) {
      const p = parseDate(text);
      if (!p) throw new Error(ctx.s('bad'));
      const ref = String(o.now || '').trim() ? parseDate(o.now) : { dt: new Date() };
      if (!ref) throw new Error(ctx.s('bad'));
      const ms = p.dt.getTime() - ref.dt.getTime();
      if (ms < 0) {
        return out(ctx.s('past'), ctx.s('past'), { name: 'countdown.txt', kv: [[ctx.s('left'), ctx.s('past')]] });
      }
      const d = Math.floor(ms / 86400000);
      const h = Math.floor((ms % 86400000) / 3600000);
      const mi = Math.floor((ms % 3600000) / 60000);
      const human = `${plural(d, 'day', 'days')}, ${plural(h, 'hour', 'hours')}, ${plural(mi, 'minute', 'minutes')}`;
      return out(human, ctx.s('left'), {
        name: 'countdown.txt',
        kv: [[ctx.s('days'), String(d)], [ctx.s('hours'), String(h)], [ctx.s('minutes'), String(mi)]],
      });
    },
  }),

  'date-overlap': textTool({
    input: { rows: 4, placeholder: '2026-01-01..2026-01-10\n2026-01-05..2026-01-20' },
    strings: {
      label: F('Two ranges, one per line, as start..end', 'مدىَان، واحد في كل سطر، بالشكل بداية..نهاية'),
      overlaps: F('Overlaps', 'متداخلان'),
      yes: F('Yes', 'نعم'),
      no: F('No', 'لا'),
      days: F('Days shared', 'الأيام المشتركة'),
      from: F('Shared from', 'من'),
      to: F('Shared to', 'إلى'),
      bad: F('Write two ranges like 2026-01-01..2026-01-10', 'اكتب مدىَين مثل 2026-01-01..2026-01-10'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsed = rows.map((line) => {
        const m = line.match(/^(\d{4}-\d{1,2}-\d{1,2})\s*(?:\.\.|to|–|-)\s*(\d{4}-\d{1,2}-\d{1,2})$/i);
        if (!m) return null;
        const a = parseDate(m[1]), b = parseDate(m[2]);
        if (!a || !b) return null;
        return [Math.min(a.dt.getTime(), b.dt.getTime()), Math.max(a.dt.getTime(), b.dt.getTime())];
      });
      if (parsed.length !== 2 || parsed.some((x) => !x)) throw new Error(ctx.s('bad'));
      const start = Math.max(parsed[0][0], parsed[1][0]);
      const end = Math.min(parsed[0][1], parsed[1][1]);
      const days = end >= start ? Math.round((end - start) / 86400000) + 1 : 0;
      const yes = days > 0;
      const fmt = (ms) => new Date(ms).toISOString().slice(0, 10);
      return out(yes ? `${ctx.s('yes')}: ${plural(days, 'day', 'days')}` : ctx.s('no'), ctx.s('overlaps'), {
        name: 'overlap.txt',
        kv: [[ctx.s('overlaps'), yes ? ctx.s('yes') : ctx.s('no')], [ctx.s('days'), String(days)], [ctx.s('from'), yes ? fmt(start) : '—'], [ctx.s('to'), yes ? fmt(end) : '—']],
      });
    },
  }),

  'fiscal-quarter': textTool({
    input: { rows: 2, placeholder: '2026-05-15' },
    strings: {
      label: F('A date as YYYY-MM-DD', 'تاريخ بصيغة YYYY-MM-DD'),
      start: F('Fiscal year starts in month', 'تبدأ السنة المالية في شهر'),
      quarter: F('Quarter', 'الربع'),
      year: F('Fiscal year', 'السنة المالية'),
      range: F('Quarter runs', 'الربع يمتد'),
      bad: F('Use a date like 2026-05-15', 'استخدم تاريخاً مثل 2026-05-15'),
    },
    options: [{
      name: 'start', type: 'select', value: '1', label: F('Fiscal year starts in month', 'تبدأ السنة المالية في شهر'),
      options: MONTHS.map((m, i) => ({ value: String(i + 1), label: m })),
    }],
    run(text, o, ctx) {
      const p = parseDate(text);
      if (!p) throw new Error(ctx.s('bad'));
      const startMonth = Math.min(12, Math.max(1, Number(o.start || 1)));
      const monthsIn = ((p.mo - startMonth) % 12 + 12) % 12;
      const q = Math.floor(monthsIn / 3) + 1;
      const startYear = p.mo >= startMonth ? p.y : p.y - 1;
      const fy = startMonth === 1 ? startYear : startYear + 1;
      const qStartMonth = ((startMonth - 1 + (q - 1) * 3) % 12) + 1;
      const qStartYear = qStartMonth >= startMonth ? startYear : startYear + 1;
      const qEndMonth = ((qStartMonth - 1 + 2) % 12) + 1;
      const qEndYear = qEndMonth >= qStartMonth ? qStartYear : qStartYear + 1;
      const lastDay = new Date(Date.UTC(qEndYear, qEndMonth, 0)).getUTCDate();
      const range = `${iso(qStartYear, qStartMonth, 1)} to ${iso(qEndYear, qEndMonth, lastDay)}`;
      return out(`Q${q} FY${fy}`, ctx.s('quarter'), {
        name: 'quarter.txt',
        kv: [[ctx.s('quarter'), `Q${q}`], [ctx.s('year'), `FY${fy}`], [ctx.s('range'), range]],
      });
    },
  }),

  'iso-duration-parse': textTool({
    input: { rows: 2, placeholder: 'P1Y2M3DT4H5M6S' },
    strings: {
      label: F('An ISO 8601 duration', 'مدة بصيغة ISO 8601'),
      years: F('Years', 'السنوات'),
      months: F('Months', 'الأشهر'),
      days: F('Days', 'الأيام'),
      hours: F('Hours', 'الساعات'),
      minutes: F('Minutes', 'الدقائق'),
      seconds: F('Seconds', 'الثواني'),
      totalDays: F('Total days (about)', 'مجموع الأيام (تقريباً)'),
      bad: F('Use a duration like P1Y2M3DT4H5M6S', 'استخدم مدة مثل P1Y2M3DT4H5M6S'),
    },
    run(text, o, ctx) {
      const m = String(text).trim().match(/^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i);
      if (!m) throw new Error(ctx.s('bad'));
      const [y, mo, w, d, h, mi, s] = m.slice(1).map((v) => Number(v || 0));
      const totalDays = y * 365 + mo * 30 + w * 7 + d;
      return out(`${ctx.s('years')}: ${y}, ${ctx.s('months')}: ${mo}, ${ctx.s('days')}: ${d + w * 7}, ${ctx.s('hours')}: ${h}`, ctx.s('days'), {
        name: 'duration.txt',
        kv: [[ctx.s('years'), String(y)], [ctx.s('months'), String(mo)], [ctx.s('days'), String(d + w * 7)], [ctx.s('hours'), String(h)], [ctx.s('minutes'), String(mi)], [ctx.s('seconds'), String(s)], [ctx.s('totalDays'), `${totalDays} (about)`]],
      });
    },
  }),

  'date-add-duration': textTool({
    input: { rows: 2, placeholder: '2026-01-31' },
    strings: {
      label: F('A start date as YYYY-MM-DD', 'تاريخ بداية بصيغة YYYY-MM-DD'),
      duration: F('Duration to add (P1M, P10D, -P3D)', 'المدة المضافة (P1M أو P10D أو -P3D)'),
      result: F('New date', 'التاريخ الجديد'),
      day: F('Day of week', 'يوم الأسبوع'),
      bad: F('Use a date like 2026-01-31 and a duration like P1M', 'استخدم تاريخاً مثل 2026-01-31 ومدة مثل P1M'),
    },
    options: [{ name: 'duration', type: 'text', value: 'P1M', label: F('Duration to add (P1M, P10D, -P3D)', 'المدة المضافة (P1M أو P10D أو -P3D)') }],
    run(text, o, ctx) {
      const p = parseDate(text);
      const raw = String(o.duration || 'P1M').trim();
      const neg = raw.startsWith('-');
      const m = raw.replace(/^-/, '').match(/^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?$/i);
      if (!p || !m) throw new Error(ctx.s('bad'));
      const [y, mo, w, d] = m.slice(1).map((v) => Number(v || 0));
      const sign = neg ? -1 : 1;
      const dt = new Date(Date.UTC(p.y + sign * y, p.mo - 1 + sign * mo, 1));
      const lastDay = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
      dt.setUTCDate(Math.min(p.d, lastDay));
      dt.setUTCDate(dt.getUTCDate() + sign * (d + w * 7));
      const res = iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
      return out(res, ctx.s('result'), {
        name: 'new-date.txt',
        kv: [[ctx.s('result'), res], [ctx.s('day'), dt.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })]],
      });
    },
  }),

  'age-at-date': textTool({
    input: { rows: 2, placeholder: '1992-10-01' },
    strings: {
      label: F('Date of birth as YYYY-MM-DD', 'تاريخ الميلاد بصيغة YYYY-MM-DD'),
      at: F('Age on this date (blank for today)', 'العمر في هذا التاريخ (اتركه فارغاً لليوم)'),
      years: F('Years', 'السنوات'),
      months: F('Months', 'الأشهر'),
      days: F('Days', 'الأيام'),
      totalDays: F('Days alive', 'الأيام'),
      bad: F('Use a date like 1992-10-01', 'استخدم تاريخاً مثل 1992-10-01'),
      early: F('The birth date is after that date', 'تاريخ الميلاد بعد هذا التاريخ'),
    },
    options: [{ name: 'at', type: 'text', value: '', label: F('Age on this date (blank for today)', 'العمر في هذا التاريخ (اتركه فارغاً لليوم)') }],
    run(text, o, ctx) {
      const birth = parseDate(text);
      const ref = String(o.at || '').trim() ? parseDate(o.at) : { dt: new Date() };
      if (!birth || !ref) throw new Error(ctx.s('bad'));
      if (ref.dt.getTime() < birth.dt.getTime()) throw new Error(ctx.s('early'));
      let years = ref.dt.getUTCFullYear() - birth.y;
      let months = ref.dt.getUTCMonth() - (birth.mo - 1);
      let days = ref.dt.getUTCDate() - birth.d;
      if (days < 0) {
        months -= 1;
        const prevMonth = new Date(Date.UTC(ref.dt.getUTCFullYear(), ref.dt.getUTCMonth(), 0)).getUTCDate();
        days += prevMonth;
      }
      if (months < 0) { years -= 1; months += 12; }
      const total = Math.floor((ref.dt.getTime() - birth.dt.getTime()) / 86400000);
      return out(`${years} years, ${months} months, ${days} days`, ctx.s('years'), {
        name: 'age.txt',
        kv: [[ctx.s('years'), String(years)], [ctx.s('months'), String(months)], [ctx.s('days'), String(days)], [ctx.s('totalDays'), String(total)]],
      });
    },
  }),
};

export default tools;
