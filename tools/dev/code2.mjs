/* tools/dev/code2.mjs — literals, CSS, HTML, cron and permissions. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);
const nonEmpty = (t) => linesOf(t).filter((l) => l.trim() !== '');
const hex4 = (n) => Math.floor(Math.random() * n);

function uuidV1() {
  const gregorian = Date.now() * 10000 + 122192928000000000;
  const low = gregorian % 4294967296;
  const mid = Math.floor(gregorian / 4294967296) % 65536;
  const hi = 0x1000 | (Math.floor(gregorian / 281474976710656) % 0x0fff);
  const clock = 16384 + hex4(16384);
  const node = [1, ...Array.from({ length: 5 }, () => hex4(256))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const h = (n, w) => n.toString(16).padStart(w, '0');
  return `${h(low, 8)}-${h(mid, 4)}-${h(hi, 4)}-${h(clock, 4)}-${node}`;
}

/** Walk a JS or Python literal and rewrite it as strict JSON. */
function literalToJson(src, py) {
  const s = String(src);
  let i = 0, out = '';
  const stack = [];
  let keyNext = false;
  const readString = (q) => {
    let v = '';
    i++;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') { const n = s[i + 1]; v += n === 'n' ? '\n' : n === 't' ? '\t' : n === 'r' ? '\r' : n; i += 2; continue; }
      if (c === q) { i++; break; }
      v += c;
      i++;
    }
    return v;
  };
  while (i < s.length) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') { out += JSON.stringify(readString(c)); keyNext = false; continue; }
    if (c === '{' || c === '[') { stack.push(c === '{' ? 'obj' : 'arr'); out += c; i++; keyNext = c === '{'; continue; }
    if (c === '}' || c === ']') { stack.pop(); out += c; i++; keyNext = false; continue; }
    if (c === ',') { out += c; i++; keyNext = stack[stack.length - 1] === 'obj'; continue; }
    if (c === ':') { out += c; i++; keyNext = false; continue; }
    if (/\s/.test(c)) { out += c; i++; continue; }
    if (/[A-Za-z_$]/.test(c)) {
      let w = '';
      while (i < s.length && /[A-Za-z0-9_$]/.test(s[i])) { w += s[i]; i++; }
      let j = i;
      while (j < s.length && /\s/.test(s[j])) j++;
      if (keyNext && s[j] === ':') out += JSON.stringify(w);
      else if (w === 'true' || w === 'false') out += w;
      else if (w === 'null') out += 'null';
      else if (py && (w === 'True' || w === 'False')) out += w.toLowerCase();
      else if (py && w === 'None') out += 'null';
      else if (!py && w === 'undefined') out += 'null';
      else out += JSON.stringify(w);
      keyNext = false;
      continue;
    }
    out += c;
    i++;
    keyNext = false;
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

const specOf = (sel) => {
  let a = 0, b = 0, c = 0;
  const clean = sel.replace(/"[^"]*"|'[^']*'/g, 'X');
  const ids = clean.match(/#[\w-]+/g);
  const classes = clean.match(/\.[\w-]+/g);
  const pseudos = clean.match(/::[\w-]+/g);
  const single = clean.match(/:(?!:)[\w-]+/g);
  const attrs = clean.match(/\[[^\]]*\]/g);
  a += ids ? ids.length : 0;
  b += (classes ? classes.length : 0) + (attrs ? attrs.length : 0) + (single ? single.length : 0);
  c += (pseudos ? pseudos.length : 0);
  const stripped = clean
    .replace(/#[\w-]+/g, ' ')
    .replace(/\.[\w-]+/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/::?[\w-]+(\([^)]*\))?/g, ' ')
    .replace(/[>+~*,]/g, ' ');
  c += stripped.split(/\s+/).filter((t) => /^[A-Za-z][\w-]*$/.test(t)).length;
  return [a, b, c];
};

export const tools = {
  'uuid-v1-generate': textTool({
    input: { rows: 2, placeholder: 'How many' },
    strings: {
      label: F('How many UUIDs', 'كم معرّفاً'),
      count: F('UUIDs', 'المعرّفات'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => uuidV1());
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'uuids.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'env-example': textTool({
    input: { rows: 10, placeholder: 'DB_URL=postgres://...\n# a comment\nPORT=3000' },
    strings: {
      label: F('Paste a .env file', 'الصق ملف .env'),
      keys: F('Keys kept', 'المفاتيح المحفوظة'),
      empty: F('No KEY=value lines found', 'لم أجد أسطر KEY=value'),
    },
    run(text, o, ctx) {
      const lines = linesOf(text);
      let n = 0;
      const done = [];
      for (const line of lines) {
        const t = line.trim();
        if (!t) { done.push(''); continue; }
        if (t.startsWith('#')) { done.push(line); continue; }
        const m = t.match(/^([A-Za-z_][A-Za-z0-9_.]*)\s*=/);
        if (!m) continue;
        done.push(`${m[1]}=`);
        n++;
      }
      if (!n) throw new Error(ctx.s('empty'));
      return out(done.join('\n').replace(/\n{3,}/g, '\n\n'), ctx.s('keys') + ': ' + n, { name: '.env.example', kv: [[ctx.s('keys'), String(n)]] });
    },
  }),

  'css-specificity': textTool({
    input: { rows: 8, placeholder: '.card > h2, #main .card a:hover' },
    strings: {
      label: F('Paste CSS selectors, comma separated', 'الصق محددات CSS مفصولة بفواصل'),
      order: F('Sort by weight', 'رتّب حسب القوة'),
      selectors: F('Selectors', 'المحددات'),
      empty: F('No selectors found', 'لم أجد محددات'),
    },
    options: [{ name: 'order', type: 'checkbox', value: true, label: F('Sort by weight', 'رتّب حسب القوة') }],
    run(text, o, ctx) {
      const list = String(text).split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean);
      if (!list.length) throw new Error(ctx.s('empty'));
      const rows = list.map((sel) => ({ sel, s: specOf(sel) }));
      if (o.order) rows.sort((x, y) => y.s[0] - x.s[0] || y.s[1] - x.s[1] || y.s[2] - x.s[2]);
      const body = rows.map((r) => `${r.s.join(',')}  ${r.sel}`).join('\n');
      return out(body, ctx.s('selectors') + ': ' + rows.length, { name: 'specificity.txt', kv: [[ctx.s('selectors'), String(rows.length)]] });
    },
  }),

  'css-variables-extract': textTool({
    input: { rows: 10, placeholder: ':root { --brand: #0f766e; --gap: 8px; }' },
    strings: {
      label: F('Paste CSS', 'الصق CSS'),
      vars: F('Variables', 'المتغيرات'),
      empty: F('No custom properties found', 'لم أجد خصائص مخصصة'),
    },
    run(text, o, ctx) {
      const found = [];
      const re = /(--[\w-]+)\s*:\s*([^;{}]+)/g;
      let m;
      while ((m = re.exec(String(text)))) found.push(`${m[1].trim()}: ${m[2].trim()};`);
      if (!found.length) throw new Error(ctx.s('empty'));
      return out(found.join('\n'), ctx.s('vars') + ': ' + found.length, { name: 'variables.css', kv: [[ctx.s('vars'), String(found.length)]] });
    },
  }),

  'html-tag-count': textTool({
    input: { rows: 8, placeholder: '<div><p>Hi</p><p>There</p></div>' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      tags: F('Tags', 'الوسوم'),
      empty: F('No tags found', 'لم أجد وسوماً'),
    },
    run(text, o, ctx) {
      const counts = new Map();
      const re = /<\s*([A-Za-z][\w-]*)/g;
      let m;
      while ((m = re.exec(String(text)))) {
        const tag = m[1].toLowerCase();
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
      if (!counts.size) throw new Error(ctx.s('empty'));
      const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const body = rows.map(([t, n]) => `${t.padEnd(12)} ${n}`).join('\n');
      return out(body, ctx.s('tags') + ': ' + rows.length, { name: 'tags.txt', kv: [[ctx.s('tags'), String(rows.length)]] });
    },
  }),

  'html-attribute-extract': textTool({
    input: { rows: 8, placeholder: '<a href="/one">x</a><a href="/two">y</a>' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      tag: F('Tag', 'الوسم'),
      attr: F('Attribute', 'الخاصية'),
      found: F('Values', 'القيم'),
      empty: F('No values found for that tag and attribute', 'لم أجد قيماً لهذا الوسم وهذه الخاصية'),
    },
    options: [
      { name: 'tag', type: 'text', value: 'a', label: F('Tag', 'الوسم') },
      { name: 'attr', type: 'text', value: 'href', label: F('Attribute', 'الخاصية') },
    ],
    run(text, o, ctx) {
      const tag = String(o.tag || 'a').trim().toLowerCase();
      const attr = String(o.attr || 'href').trim();
      const re = new RegExp(`<\\s*${tag}\\b[^>]*?\\b${attr}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'gi');
      const values = [];
      let m;
      while ((m = re.exec(String(text)))) values.push(m[2] ?? m[3] ?? m[4] ?? '');
      if (!values.length) throw new Error(ctx.s('empty'));
      return out(values.join('\n'), ctx.s('found') + ': ' + values.length, { name: 'values.txt', kv: [[ctx.s('found'), String(values.length)]] });
    },
  }),

  'js-object-to-json': textTool({
    input: { rows: 10, placeholder: "{ name: 'Ali', age: 30, tags: ['a', 'b'], }" },
    strings: {
      label: F('Paste a JavaScript object', 'الصق كائناً من JavaScript'),
      size: F('Characters', 'الأحرف'),
      bad: F('That is not a JavaScript object', 'هذا ليس كائناً صالحاً'),
    },
    run(text, o, ctx) {
      const body = literalToJson(text, false);
      try { JSON.parse(body); } catch { throw new Error(ctx.s('bad')); }
      const pretty = JSON.stringify(JSON.parse(body), null, 2);
      return out(pretty, ctx.s('size') + ': ' + pretty.length, { name: 'object.json', kv: [[ctx.s('size'), String(pretty.length)]] });
    },
  }),

  'python-dict-to-json': textTool({
    input: { rows: 10, placeholder: "{'name': 'Ali', 'active': True, 'note': None}" },
    strings: {
      label: F('Paste a Python dict or list', 'الصق قاموساً أو قائمة من Python'),
      size: F('Characters', 'الأحرف'),
      bad: F('That is not a Python dict or list', 'هذا ليس قاموساً أو قائمة صالحة'),
    },
    run(text, o, ctx) {
      const body = literalToJson(text, true);
      try { JSON.parse(body); } catch { throw new Error(ctx.s('bad')); }
      const pretty = JSON.stringify(JSON.parse(body), null, 2);
      return out(pretty, ctx.s('size') + ': ' + pretty.length, { name: 'dict.json', kv: [[ctx.s('size'), String(pretty.length)]] });
    },
  }),

  'query-string-build': textTool({
    input: { rows: 8, placeholder: 'q=coffee shop\npage=2' },
    strings: {
      label: F('One key=value per line', 'مفتاح=قيمة في كل سطر'),
      prefix: F('Start with ?', 'ابدأ بـ ؟'),
      sort: F('Sort keys', 'رتّب المفاتيح'),
      params: F('Parameters', 'المعاملات'),
      empty: F('No key=value lines found', 'لم أجد أسطر مفتاح=قيمة'),
    },
    options: [
      { name: 'prefix', type: 'checkbox', value: true, label: F('Start with ?', 'ابدأ بـ ؟') },
      { name: 'sort', type: 'checkbox', value: false, label: F('Sort keys', 'رتّب المفاتيح') },
    ],
    run(text, o, ctx) {
      let pairs = nonEmpty(text).map((l) => {
        const idx = l.indexOf('=');
        return idx < 0 ? [l.trim(), ''] : [l.slice(0, idx).trim(), l.slice(idx + 1).trim()];
      }).filter(([k]) => k);
      if (!pairs.length) throw new Error(ctx.s('empty'));
      if (o.sort) pairs = [...pairs].sort((a, b) => a[0].localeCompare(b[0]));
      const qs = pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
      const body = (o.prefix ? '?' : '') + qs;
      return out(body, ctx.s('params') + ': ' + pairs.length, { name: 'query.txt', kv: [[ctx.s('params'), String(pairs.length)]] });
    },
  }),

  'cron-build': textTool({
    input: { rows: 2, placeholder: 'Leave empty and set the five fields below' },
    strings: {
      label: F('Optional note to yourself', 'ملاحظة اختيارية لنفسك'),
      minute: F('Minute', 'الدقيقة'),
      hour: F('Hour', 'الساعة'),
      dom: F('Day of month', 'يوم الشهر'),
      month: F('Month', 'الشهر'),
      dow: F('Day of week', 'يوم الأسبوع'),
      line: F('Cron line', 'سطر cron'),
      fields: F('Fields', 'الحقول'),
    },
    options: [
      { name: 'minute', type: 'text', value: '0', label: F('Minute', 'الدقيقة') },
      { name: 'hour', type: 'text', value: '9', label: F('Hour', 'الساعة') },
      { name: 'dom', type: 'text', value: '*', label: F('Day of month', 'يوم الشهر') },
      { name: 'month', type: 'text', value: '*', label: F('Month', 'الشهر') },
      { name: 'dow', type: 'text', value: '1-5', label: F('Day of week', 'يوم الأسبوع') },
    ],
    run(text, o, ctx) {
      const fields = [o.minute, o.hour, o.dom, o.month, o.dow].map((v) => String(v === undefined || v === '' ? '*' : v).trim());
      const line = fields.join(' ');
      return out(line, ctx.s('line') + ': ' + line, { name: 'crontab.txt', kv: [[ctx.s('fields'), '5']] });
    },
  }),

  'chmod-calculator': textTool({
    input: { rows: 2, placeholder: '755' },
    strings: {
      label: F('Octal like 755 or symbolic like rwxr-xr-x', 'ثماني مثل 755 أو رمزي مثل rwxr-xr-x'),
      octal: F('Octal', 'ثماني'),
      symbolic: F('Symbolic', 'رمزي'),
      owner: F('Owner', 'المالك'),
      group: F('Group', 'المجموعة'),
      other: F('Others', 'الآخرون'),
      bad: F('Use 755, 0644 or rwxr-xr-x', 'استخدم 755 أو 0644 أو rwxr-xr-x'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim();
      const sym = (n) => `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}`;
      let octal, symbolic;
      if (/^[0-7]{3,4}$/.test(raw)) {
        const digits = raw.slice(-3);
        octal = raw;
        symbolic = [...digits].map((d) => sym(Number(d))).join('');
      } else if (/^[rwx-]{9}$/.test(raw)) {
        symbolic = raw;
        octal = raw.match(/.{3}/g).map((g) => String(g.split('').reduce((a, c, i) => a + (c !== '-' ? [4, 2, 1][i] : 0), 0))).join('');
      } else throw new Error(ctx.s('bad'));
      const tri = symbolic.match(/.{3}/g);
      return out(`${octal}  ${symbolic}`, ctx.s('symbolic') + ': ' + symbolic, {
        name: 'chmod.txt',
        kv: [[ctx.s('octal'), octal], [ctx.s('symbolic'), symbolic], [ctx.s('owner'), tri[0]], [ctx.s('group'), tri[1]], [ctx.s('other'), tri[2]]],
      });
    },
  }),

  'ipv6-expand': textTool({
    input: { rows: 2, placeholder: '2001:db8::1' },
    strings: {
      label: F('Paste an IPv6 address', 'الصق عنوان IPv6'),
      full: F('Full form', 'الصيغة الكاملة'),
      groups: F('Groups', 'المجموعات'),
      bad: F('That is not an IPv6 address', 'هذا ليس عنوان IPv6'),
    },
    run(text, o, ctx) {
      let s = String(text).trim().toLowerCase();
      if (!s || /[^0-9a-f:.]/.test(s)) throw new Error(ctx.s('bad'));
      const halves = s.split('::');
      if (halves.length > 2) throw new Error(ctx.s('bad'));
      const split = (part) => (part ? part.split(':').filter((x) => x !== '') : []);
      const left = split(halves[0]);
      const right = halves.length === 2 ? split(halves[1]) : [];
      const missing = 8 - left.length - right.length;
      if (halves.length === 1 && left.length !== 8) throw new Error(ctx.s('bad'));
      if (halves.length === 2 && missing < 0) throw new Error(ctx.s('bad'));
      const groups = [...left, ...Array(Math.max(0, missing)).fill('0'), ...right];
      if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) throw new Error(ctx.s('bad'));
      const full = groups.map((g) => g.padStart(4, '0')).join(':');
      return out(full, ctx.s('groups') + ': 8', { name: 'ipv6.txt', kv: [[ctx.s('full'), full], [ctx.s('groups'), '8']] });
    },
  }),
};
