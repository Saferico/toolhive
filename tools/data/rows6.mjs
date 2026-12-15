/* tools/data/rows6.mjs — JSON depth and joins, CSV row numbers and column order. */
import { textTool, out, F } from '../_kit.mjs';
import { parseCsv, toCsv, colIndex } from './csv3.mjs';

const parseJson = (text, ctx) => {
  try { return JSON.parse(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const need = (rows, ctx) => {
  if (!rows.length) throw new Error(ctx.s('empty'));
  return rows;
};

export const tools = {
  'json-depth': textTool({
    input: { rows: 8, placeholder: '{"a": {"b": [1, {"c": 2}]}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      depth: F('Deepest level', 'أقصى عمق'),
      keys: F('Keys in total', 'المفاتيح الكلية'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      let deepest = 0, keys = 0;
      const walk = (v, d) => {
        deepest = Math.max(deepest, d);
        if (Array.isArray(v)) v.forEach((x) => walk(x, d + 1));
        else if (isObj(v)) {
          keys += Object.keys(v).length;
          Object.values(v).forEach((x) => walk(x, d + 1));
        }
      };
      walk(data, 1);
      return out(String(deepest), ctx.s('depth') + ': ' + deepest, { name: 'depth.txt', kv: [[ctx.s('depth'), String(deepest)], [ctx.s('keys'), String(keys)]] });
    },
  }),

  'json-array-join-keys': textTool({
    input: { rows: 8, placeholder: '{"a": "x", "b": "y"}' },
    strings: {
      label: F('Paste a JSON object of strings', 'الصق كائناً من نصوص JSON'),
      sep: F('Join with', 'اضم بـ'),
      result: F('Result', 'النتيجة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needObject: F('Use an object whose values are strings', 'استخدم كائناً قيمه نصوص'),
    },
    options: [{ name: 'sep', type: 'text', value: '&', label: F('Join with', 'اضم بـ') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      if (!isObj(data) || Object.values(data).some((v) => typeof v !== 'string')) throw new Error(ctx.s('needObject'));
      const body = Object.entries(data).map(([k, v]) => `${k}${String(o.sep ?? '&')}${v}`).join('\n');
      return out(body, ctx.s('result'), { name: 'joined.txt', kv: [[ctx.s('result'), String(Object.keys(data).length)]] });
    },
  }),

  'json-to-array-of-arrays': textTool({
    input: { rows: 8, placeholder: '[{"a": 1, "b": 2}, {"a": 3, "b": 4}]' },
    strings: {
      label: F('Paste a JSON array of objects', 'الصق مصفوفة كائنات JSON'),
      header: F('Include a header row', 'أضف صف عناوين'),
      rows: F('Rows', 'الصفوف'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needArray: F('Use an array of objects', 'استخدم مصفوفة كائنات'),
    },
    options: [{ name: 'header', type: 'checkbox', value: true, label: F('Include a header row', 'أضف صف عناوين') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      if (!Array.isArray(data) || !data.length || data.some((x) => !isObj(x))) throw new Error(ctx.s('needArray'));
      const cols = [];
      data.forEach((row) => Object.keys(row).forEach((k) => { if (!cols.includes(k)) cols.push(k); }));
      const rows = data.map((row) => cols.map((c) => (row[c] === undefined ? null : row[c])));
      const body = JSON.stringify(o.header ? [cols, ...rows] : rows, null, 2);
      return out(body, ctx.s('rows') + ': ' + rows.length, { name: 'arrays.json', kv: [[ctx.s('rows'), String(rows.length)]] });
    },
  }),

  'csv-row-numbers': textTool({
    input: { rows: 8, placeholder: 'name\nAli\nSara' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      header: F('New first column name', 'اسم العمود الأول الجديد'),
      start: F('Start at', 'ابدأ من'),
      rows: F('Rows', 'الصفوف'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [
      { name: 'header', type: 'text', value: 'row', label: F('New first column name', 'اسم العمود الأول الجديد') },
      { name: 'start', type: 'number', value: 1, min: 0, max: 1000000, label: F('Start at', 'ابدأ من') },
    ],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const name = String(o.header || 'row').trim() || 'row';
      const start = Number(o.start) || 0;
      const outRows = [[name, ...rows[0]]];
      rows.slice(1).forEach((r, i) => outRows.push([String(start + i), ...r]));
      return out(toCsv(outRows), ctx.s('rows') + ': ' + (outRows.length - 1), { name: 'numbered.csv', kv: [[ctx.s('rows'), String(outRows.length - 1)]] });
    },
  }),

  'csv-reorder-columns': textTool({
    input: { rows: 8, placeholder: 'name,city,note\nAli,Cairo,x' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      order: F('New order, names or numbers comma separated', 'الترتيب الجديد، أسماء أو أرقام مفصولة بفواصل'),
      kept: F('Columns kept', 'الأعمدة المحفوظة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
      none: F('None of those columns exist', 'لا يوجد أي من هذه الأعمدة'),
    },
    options: [{ name: 'order', type: 'text', value: '3,1', label: F('New order', 'الترتيب الجديد') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const idx = String(o.order || '').split(',').map((c) => colIndex(rows[0], c)).filter((i) => i >= 0);
      if (!idx.length) throw new Error(ctx.s('none'));
      const outRows = rows.map((r) => idx.map((i) => r[i] ?? ''));
      return out(toCsv(outRows), ctx.s('kept') + ': ' + idx.length, { name: 'reordered.csv', kv: [[ctx.s('kept'), String(idx.length)]] });
    },
  }),

  'csv-to-json-arrays': textTool({
    input: { rows: 8, placeholder: 'name,city\nAli,Cairo' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      rows: F('Rows', 'الصفوف'),
      header: F('Include the header row', 'أضف صف العناوين'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'header', type: 'checkbox', value: false, label: F('Include the header row', 'أضف صف العناوين') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const body = JSON.stringify(o.header ? rows : rows.slice(1), null, 2);
      return out(body, ctx.s('rows') + ': ' + Math.max(0, rows.length - 1), { name: 'arrays.json', kv: [[ctx.s('rows'), String(Math.max(0, rows.length - 1))]] });
    },
  }),

  'csv-to-json-objects': textTool({
    input: { rows: 8, placeholder: 'id,name\n1,Ali' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      rows: F('Records', 'السجلات'),
      numeric: F('Read numbers as numbers', 'اقرأ الأرقام كأرقام'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'numeric', type: 'checkbox', value: true, label: F('Read numbers as numbers', 'اقرأ الأرقام كأرقام') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const head = rows[0].map((h) => h.trim());
      const list = rows.slice(1).map((r) => {
        const obj = {};
        head.forEach((k, i) => {
          const raw = (r[i] ?? '').trim();
          obj[k] = o.numeric && /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
        });
        return obj;
      });
      const body = JSON.stringify(list, null, 2);
      return out(body, ctx.s('rows') + ': ' + list.length, { name: 'records.json', kv: [[ctx.s('rows'), String(list.length)]] });
    },
  }),
};
