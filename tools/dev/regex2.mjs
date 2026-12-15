/* tools/dev/regex2.mjs — read a pattern or a cron line out loud, plus two small builders. */
import { textTool, out, F } from '../_kit.mjs';

const CLASSES = {
  d: 'a digit 0-9', D: 'anything but a digit', w: 'a word character (letter, digit, _)', W: 'anything but a word character',
  s: 'a space or newline', S: 'anything but a space', b: 'a word boundary', B: 'not a word boundary',
  n: 'a newline', t: 'a tab', r: 'a carriage return',
};

export function explain(pattern) {
  const src = String(pattern);
  const rows = [];
  let i = 0;
  const literal = (ch) => `the character "${ch}"`;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '^') { rows.push([i, '^', 'start of the text']); i++; continue; }
    if (ch === '$') { rows.push([i, '$', 'end of the text']); i++; continue; }
    if (ch === '\\') {
      const nx = src[i + 1] || '';
      if (CLASSES[nx]) { rows.push([i, `\\${nx}`, CLASSES[nx]]); i += 2; continue; }
      if (nx === 'u' || nx === 'x') {
        const n = nx === 'u' ? 4 : 2;
        rows.push([i, src.slice(i, i + 2 + n), `the character U+${src.slice(i + 2, i + 2 + n)}`]); i += 2 + n; continue;
      }
      rows.push([i, `\\${nx}`, `a literal "${nx}"`]); i += 2; continue;
    }
    if (ch === '[') {
      const end = src.indexOf(']', i + 1);
      const body = end < 0 ? src.slice(i + 1) : src.slice(i + 1, end);
      const neg = body.startsWith('^');
      const what = body.replace(/^\^/, '').replace(/\\(.)/g, '$1');
      rows.push([i, src.slice(i, (end < 0 ? src.length : end + 1)), `${neg ? 'anything but' : 'one of'}: ${what}`]);
      i = end < 0 ? src.length : end + 1; continue;
    }
    if (ch === '(') {
      const named = src.slice(i).match(/^\(\?<([A-Za-z0-9_]+)>/);
      const nonCap = src.startsWith('(?:', i);
      const look = src.startsWith('(?=', i) ? 'a lookahead that must match' : src.startsWith('(?!', i) ? 'a lookahead that must not match' : null;
      if (named) { rows.push([i, named[0], `start of a group named ${named[1]}`]); i += named[0].length; continue; }
      rows.push([i, nonCap ? '(?:' : '(', nonCap ? 'start of a group that is not captured' : (look || 'start of a captured group')]);
      i += nonCap ? 3 : (look ? 3 : 1); continue;
    }
    if (ch === ')') { rows.push([i, ')', 'end of the group']); i++; continue; }
    if (ch === '|') { rows.push([i, '|', 'or']); i++; continue; }
    if ('*+?'.includes(ch)) {
      const lazy = src[i + 1] === '?';
      const word = ch === '*' ? 'zero or more times' : ch === '+' ? 'one or more times' : 'zero or one time';
      rows.push([i, ch + (lazy ? '?' : ''), `${word}${lazy ? ', as few as possible' : ''}`]);
      i += lazy ? 2 : 1; continue;
    }
    if (ch === '{') {
      const m = src.slice(i).match(/^\{(\d+)(,(\d*))?\}(\?)?/);
      if (m) {
        const what = m[3] === undefined && !m[2] ? `exactly ${m[1]} times` : (m[3] === '' ? `at least ${m[1]} times` : `${m[1]} to ${m[3]} times`);
        rows.push([i, m[0], what]); i += m[0].length; continue;
      }
    }
    if (ch === '.') { rows.push([i, '.', 'any single character']); i++; continue; }
    rows.push([i, ch, literal(ch)]); i++;
  }
  return rows;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function describeField(field, names, unit) {
  if (field === '*') return null;
  const plural = `${unit}s`;
  const nameOf = (v) => (names ? names[Number(v)] || v : v);
  const parts = field.split(',');
  const bits = parts.map((p) => {
    const [range, step] = p.split('/');
    const stepN = step ? Number(step) : 1;
    if (range === '*') return step ? `every ${stepN} ${plural}` : null;
    const [a, b] = range.split('-');
    if (b !== undefined) {
      const head = step ? `every ${stepN} ${plural}` : `every ${unit}`;
      return `${head} from ${nameOf(a)} to ${nameOf(b)}`;
    }
    if (step) return `every ${stepN} ${plural} starting at ${nameOf(a)}`;
    return `${unit} ${nameOf(a)}`;
  }).filter(Boolean);
  return bits.length ? bits.join(', ') : null;
}

export const tools = {
  'regex-explain': textTool({
    input: { rows: 2, placeholder: '^\\d{3}-\\d{4}$' },
    strings: {
      label: F('A regular expression', 'تعبير نمطي'),
      parts: F('Parts', 'الأجزاء'),
      empty: F('Type a pattern to see what it does', 'اكتب نمطاً لترى ما يفعله'),
      bad: F('That pattern is not valid', 'هذا النمط غير صالح'),
      test: F('Try it on text', 'جرّبه على نص'),
      noMatch: F('No match', 'لا يوجد تطابق'),
    },
    run(text, o, ctx) {
      const src = String(text);
      if (!src) throw new Error(ctx.s('empty'));
      try { new RegExp(src); } catch { throw new Error(ctx.s('bad')); }
      const rows = explain(src);
      const body = rows.map(([pos, token, what]) => `${String(pos).padStart(3)}  ${token.padEnd(10)} ${what}`).join('\n');
      return out(body, ctx.s('parts', { n: rows.length }), {
        name: 'regex.txt',
        kv: [[ctx.s('parts'), String(rows.length)]],
      });
    },
  }),

  'cron-describe': textTool({
    input: { rows: 2, placeholder: '*/15 9-17 * * 1-5' },
    strings: {
      label: F('A five-field cron expression', 'تعبير cron من خمسة حقول'),
      every: F('Runs', 'يعمل'),
      count: F('Runs per day', 'مرات التشغيل يومياً'),
      bad: F('A cron expression needs five fields: minute hour day month weekday', 'تعبير cron يحتاج خمسة حقول: الدقيقة الساعة اليوم الشهر يوم الأسبوع'),
      any: F('every minute', 'كل دقيقة'),
    },
    run(text, o, ctx) {
      const fields = String(text).trim().split(/\s+/);
      if (fields.length !== 5) throw new Error(ctx.s('bad'));
      const [min, hour, dom, mon, dow] = fields;
      const pieces = [];
      const minTxt = min === '*' ? ctx.s('any') : (describeField(min, null, 'minute') || ctx.s('any'));
      const hourTxt = describeField(hour, null, 'hour');
      const domTxt = describeField(dom, null, 'day of the month');
      const monTxt = describeField(mon, MONTHS, 'month');
      const dowTxt = describeField(dow, DAYS, 'weekday');
      pieces.push(minTxt ? minTxt : null);
      if (hourTxt) pieces.push(hourTxt);
      if (domTxt) pieces.push(domTxt);
      if (monTxt) pieces.push(monTxt);
      if (dowTxt) pieces.push(dowTxt);
      const sentence = pieces.filter(Boolean).join(', ');
      const perDay = (min === '*' || min.startsWith('*/')) ? 'many' : String(min.split(',').length);
      return out(sentence.charAt(0).toUpperCase() + sentence.slice(1), ctx.s('every'), {
        name: 'cron.txt',
        kv: [[ctx.s('every'), sentence], [ctx.s('count'), perDay]],
      });
    },
  }),

  'sql-in-clause': textTool({
    input: { rows: 8, placeholder: 'ali\nsara\nomar' },
    strings: {
      label: F('One value per line', 'قيمة في كل سطر'),
      quote: F('Quote with', 'علامة الاقتباس'),
      single: F('Single quotes', 'علامات مفردة'),
      double: F('Double quotes', 'علامات مزدوجة'),
      none: F('Numbers, no quotes', 'أرقام بدون علامات'),
      values: F('Values', 'القيم'),
      dedupe: F('Drop duplicates', 'احذف المكرر'),
      empty: F('No values found', 'لم أجد قيماً'),
    },
    options: [
      {
        name: 'quote', type: 'select', value: 'single', label: F('Quote with', 'علامة الاقتباس'),
        options: [{ value: 'single', label: F('Single quotes', 'علامات مفردة') }, { value: 'double', label: F('Double quotes', 'علامات مزدوجة') }, { value: 'none', label: F('Numbers, no quotes', 'أرقام بدون علامات') }],
      },
      { name: 'dedupe', type: 'checkbox', value: true, label: F('Drop duplicates', 'احذف المكرر') },
    ],
    run(text, o, ctx) {
      let values = String(text).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (!values.length) throw new Error(ctx.s('empty'));
      if (o.dedupe !== false) values = [...new Set(values)];
      const q = o.quote || 'single';
      const quote = q === 'single' ? "'" : q === 'double' ? '"' : '';
      const esc = q === 'single' ? (s) => s.replace(/'/g, "''") : q === 'double' ? (s) => s.replace(/"/g, '""') : (s) => s;
      const list = values.map((v) => `${quote}${esc(v)}${quote}`).join(', ');
      const body = `IN (${list})`;
      return out(body, ctx.s('values', { n: values.length }), { name: 'in-clause.sql', kv: [[ctx.s('values'), String(values.length)]] });
    },
  }),

  'http-cookie-builder': textTool({
    input: { rows: 2, placeholder: 'session=abc123' },
    strings: {
      label: F('A name=value pair', 'زوج name=value'),
      domain: F('Domain', 'النطاق'),
      path: F('Path', 'المسار'),
      maxAge: F('Max-Age in seconds (blank for session)', 'Max-Age بالثواني (اتركه فارغاً للجلسة)'),
      secure: F('Secure only (HTTPS)', 'HTTPS فقط'),
      httpOnly: F('Hide from JavaScript (HttpOnly)', 'إخفاء عن JavaScript (HttpOnly)'),
      sameSite: F('SameSite', 'SameSite'),
      header: F('Set-Cookie header', 'ترويسة Set-Cookie'),
      bad: F('Use name=value, like session=abc123', 'استخدم name=value مثل session=abc123'),
    },
    options: [
      { name: 'domain', type: 'text', value: '', label: F('Domain', 'النطاق') },
      { name: 'path', type: 'text', value: '/', label: F('Path', 'المسار') },
      { name: 'maxAge', type: 'number', value: '', label: F('Max-Age in seconds (blank for session)', 'Max-Age بالثواني (اتركه فارغاً للجلسة)') },
      {
        name: 'sameSite', type: 'select', value: 'Lax', label: F('SameSite', 'SameSite'),
        options: [{ value: 'Lax', label: F('Lax', 'Lax') }, { value: 'Strict', label: F('Strict', 'Strict') }, { value: 'None', label: F('None', 'None') }, { value: '', label: F('Not set', 'بدون') }],
      },
      { name: 'secure', type: 'checkbox', value: true, label: F('Secure only (HTTPS)', 'HTTPS فقط') },
      { name: 'httpOnly', type: 'checkbox', value: true, label: F('Hide from JavaScript (HttpOnly)', 'إخفاء عن JavaScript (HttpOnly)') },
    ],
    run(text, o, ctx) {
      const pair = String(text).trim();
      if (!/^[^\s=;]+=[^\s;]*$/.test(pair)) throw new Error(ctx.s('bad'));
      const bits = [pair];
      if (String(o.domain || '').trim()) bits.push(`Domain=${String(o.domain).trim()}`);
      if (String(o.path || '').trim()) bits.push(`Path=${String(o.path).trim()}`);
      if (o.maxAge !== null && o.maxAge !== '' && Number.isFinite(Number(o.maxAge))) bits.push(`Max-Age=${Math.floor(Number(o.maxAge))}`);
      if (o.sameSite) bits.push(`SameSite=${o.sameSite}`);
      if (o.secure) bits.push('Secure');
      if (o.httpOnly) bits.push('HttpOnly');
      const header = `Set-Cookie: ${bits.join('; ')}`;
      return out(header, ctx.s('header'), { name: 'cookie.txt' });
    },
  }),
};

export default tools;
