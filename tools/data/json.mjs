/* tools/data/json.mjs — JSON and CSV conversions, all local. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const LBL = { label: F('Paste your data', 'الصق بياناتك'), run: F('Run', 'تشغيل'), done: F('Done', 'تم') };

function textTool({ strings = {}, options = [], input = {}, run }) {
  return {
    strings: { ...LBL, ...strings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: input.rows || 12, placeholder: input.placeholder || '', dir: 'ltr' },
        action: ctx.s('run'),
        options: options.map((o) => ({
          ...o,
          label: typeof o.label === 'object' ? o.label[ctx.lang] : o.label,
          options: o.options ? o.options.map((x) => ({ value: x.value, label: typeof x.label === 'object' ? x.label[ctx.lang] : x.label })) : undefined,
        })),
        run: (text, o) => run(text, o, ctx),
      });
    },
  };
}

/* A real CSV parser: quotes, escaped quotes, embedded newlines, CRLF. */
export function parseCsv(text, delimiter = ',') {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delimiter) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c === '\r') { /* skip */ }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

export function toCsv(rows, delimiter = ',') {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /["\n\r]|[,\t;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(delimiter)).join('\n');
}

function parseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (err) {
    const m = String(err.message).match(/position (\d+)/);
    let where = '';
    if (m) {
      const pos = Number(m[1]);
      const before = text.slice(0, pos);
      const line = before.split('\n').length;
      const col = pos - before.lastIndexOf('\n');
      where = ` (line ${line}, column ${col})`;
    }
    return { ok: false, error: String(err.message) + where };
  }
}

export const tools = {
  'json-format': textTool({
    strings: { done: F('Formatted', 'تم التنسيق'), indent: F('Indent', 'المسافة البادئة'), sort: F('Sort keys alphabetically', 'ترتيب المفاتيح أبجدياً'), bad: F('Invalid JSON', 'JSON غير صالح') },
    options: [
      { name: 'indent', type: 'select', value: '2', label: F('Indent', 'المسافة البادئة'), options: [
        { value: '2', label: '2' }, { value: '4', label: '4' }, { value: '\t', label: F('Tab', 'جدولة') }] },
      { name: 'sort', type: 'checkbox', value: false, label: F('Sort keys alphabetically', 'ترتيب المفاتيح أبجدياً') },
    ],
    run: (text, o, ctx) => {
      const res = parseJson(text);
      if (!res.ok) throw new Error(`${ctx.s('bad')}: ${res.error}`);
      const sort = (v) => Array.isArray(v) ? v.map(sort) : v && typeof v === 'object'
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v;
      const value = o.sort ? sort(res.value) : res.value;
      const out = JSON.stringify(value, null, o.indent === '\t' ? '\t' : Number(o.indent));
      return { text: out, note: `${ctx.s('done')} · ${out.split('\n').length} lines`, downloads: [{ blob: blobFromText(out, 'application/json'), name: 'formatted.json' }] };
    },
  }),
  'json-minify': textTool({
    strings: { done: F('Minified', 'تم التصغير'), bad: F('Invalid JSON', 'JSON غير صالح') },
    run: (text, o, ctx) => {
      const res = parseJson(text);
      if (!res.ok) throw new Error(`${ctx.s('bad')}: ${res.error}`);
      const out = JSON.stringify(res.value);
      return { text: out, note: `${ctx.s('done')} · ${text.length} → ${out.length} bytes`, downloads: [{ blob: blobFromText(out, 'application/json'), name: 'minified.json' }] };
    },
  }),
  'json-to-csv': textTool({
    strings: { done: F('Converted to CSV', 'تم التحويل إلى CSV'), delim: F('Delimiter', 'الفاصل'), bad: F('That JSON is not an array of objects', 'هذا JSON ليس مصفوفة كائنات') },
    options: [{ name: 'delim', type: 'select', value: ',', label: F('Delimiter', 'الفاصل'), options: [
      { value: ',', label: F('Comma', 'فاصلة') }, { value: ';', label: F('Semicolon', 'فاصلة منقوطة') }, { value: '\t', label: F('Tab', 'جدولة') }] }],
    run: (text, o, ctx) => {
      const res = parseJson(text);
      if (!res.ok) throw new Error(`${ctx.s('bad')}: ${res.error}`);
      const rows = Array.isArray(res.value) ? res.value : [res.value];
      if (!rows.length || typeof rows[0] !== 'object') throw new Error(ctx.s('bad'));
      const headers = [...new Set(rows.flatMap((r) => Object.keys(r || {})))];
      const csv = toCsv([headers, ...rows.map((r) => headers.map((h) => {
        const v = r?.[h];
        return v !== null && typeof v === 'object' ? JSON.stringify(v) : v;
      }))], o.delim);
      return { text: csv, note: `${ctx.s('done')} · ${rows.length} rows, ${headers.length} columns`, downloads: [{ blob: blobFromText(csv, 'text/csv'), name: 'data.csv' }] };
    },
  }),
  'csv-to-json': textTool({
    strings: { done: F('Converted to JSON', 'تم التحويل إلى JSON'), delim: F('Delimiter', 'الفاصل'), typed: F('Convert numbers and true/false', 'تحويل الأرقام وtrue/false'), bad: F('That CSV has no rows', 'لا يحتوي CSV على صفوف') },
    options: [
      { name: 'delim', type: 'select', value: ',', label: F('Delimiter', 'الفاصل'), options: [
        { value: ',', label: F('Comma', 'فاصلة') }, { value: ';', label: F('Semicolon', 'فاصلة منقوطة') }, { value: '\t', label: F('Tab', 'جدولة') }] },
      { name: 'typed', type: 'checkbox', value: true, label: F('Convert numbers and true/false', 'تحويل الأرقام وtrue/false') },
    ],
    run: (text, o, ctx) => {
      const rows = parseCsv(text, o.delim);
      if (rows.length < 1) throw new Error(ctx.s('bad'));
      const headers = rows[0].map((h, i) => h.trim() || `column${i + 1}`);
      const cast = (v) => {
        if (!o.typed) return v;
        const t = v.trim();
        if (t === '') return '';
        if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
        if (/^(true|false)$/i.test(t)) return t.toLowerCase() === 'true';
        return v;
      };
      const out = rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, cast(r[i] ?? '')])));
      const json = JSON.stringify(out, null, 2);
      return { text: json, note: `${ctx.s('done')} · ${out.length} rows`, downloads: [{ blob: blobFromText(json, 'application/json'), name: 'data.json' }] };
    },
  }),
  'json-sort-keys': textTool({
    strings: { done: F('Keys sorted', 'تم ترتيب المفاتيح'), bad: F('Invalid JSON', 'JSON غير صالح') },
    run: (text, o, ctx) => {
      const res = parseJson(text);
      if (!res.ok) throw new Error(`${ctx.s('bad')}: ${res.error}`);
      const sort = (v) => Array.isArray(v) ? v.map(sort) : v && typeof v === 'object'
        ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v;
      const out = JSON.stringify(sort(res.value), null, 2);
      return { text: out, note: ctx.s('done'), downloads: [{ blob: blobFromText(out, 'application/json'), name: 'sorted.json' }] };
    },
  }),
  'json-validate': textTool({
    strings: { done: F('Valid JSON', 'JSON صالح'), bad: F('Invalid JSON', 'JSON غير صالح') },
    run: (text, o, ctx) => {
      const res = parseJson(text);
      if (!res.ok) return { kv: [['Valid', 'no'], ['Error', res.error]], note: `${ctx.s('bad')}: ${res.error}`, ok: false };
      const v = res.value;
      const kind = Array.isArray(v) ? `array (${v.length})` : v === null ? 'null' : typeof v;
      const keys = v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).length : 0;
      return { kv: [['Valid', 'yes'], ['Type', kind], ['Top-level keys', String(keys)], ['Size', `${text.length} bytes`]], note: ctx.s('done') };
    },
  }),
};
