/* tools/data/csv2.mjs — rows in and rows out: transpose, dedupe, convert, summarise. */
import { textTool, out, F } from '../_kit.mjs';

export function parseCsv(text, delim = ',') {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const src = String(text);
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.length > 1 || (r[0] || '').trim() !== '');
}

export function toCsv(rows, delim = ',') {
  return rows.map((r) => r.map((c) => {
    const s = String(c ?? '');
    return s.includes('"') || s.includes(delim) || /[\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(delim)).join('\n');
}

export const tools = {
  'csv-transpose': textTool({
    input: { rows: 8, placeholder: 'name,age\nali,30\nsara,28' },
    strings: {
      label: F('Paste CSV', 'الصق CSV'),
      delimiter: F('Delimiter', 'الفاصل'),
      comma: F('Comma', 'فاصلة'),
      tab: F('Tab', 'جدولة'),
      semicolon: F('Semicolon', 'فاصلة منقوطة'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      empty: F('Nothing to transpose', 'لا شيء لقلبه'),
    },
    options: [{
      name: 'delimiter', type: 'select', value: 'comma', label: F('Delimiter', 'الفاصل'),
      options: [{ value: 'comma', label: F('Comma', 'فاصلة') }, { value: 'tab', label: F('Tab', 'جدولة') }, { value: 'semicolon', label: F('Semicolon', 'فاصلة منقوطة') }],
    }],
    run(text, o, ctx) {
      const d = o.delimiter === 'tab' ? '\t' : o.delimiter === 'semicolon' ? ';' : ',';
      const rows = parseCsv(text, d);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const width = Math.max(...rows.map((r) => r.length));
      const flipped = [];
      for (let c = 0; c < width; c++) flipped.push(rows.map((r) => r[c] ?? ''));
      const body = toCsv(flipped, d);
      return out(body, ctx.s('rows', { n: flipped.length }), {
        name: 'transposed.csv', kv: [[ctx.s('rows'), String(flipped.length)], [ctx.s('columns'), String(rows.length)]],
      });
    },
  }),

  'csv-dedupe-rows': textTool({
    input: { rows: 10, placeholder: 'name,city\nali,cairo\nali,cairo\nsara,giza' },
    strings: {
      label: F('Paste CSV', 'الصق CSV'),
      header: F('The first row is a header', 'الصف الأول عنوان'),
      kept: F('Rows kept', 'صفوف محفوظة'),
      dropped: F('Duplicates dropped', 'مكررات محذوفة'),
      empty: F('No rows found', 'لم أجد صفوفاً'),
    },
    options: [{ name: 'header', type: 'checkbox', value: true, label: F('The first row is a header', 'الصف الأول عنوان') }],
    run(text, o, ctx) {
      const rows = parseCsv(text);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const head = o.header !== false ? rows[0] : null;
      const body = o.header !== false ? rows.slice(1) : rows;
      const seen = new Set();
      const kept = [];
      for (const r of body) {
        const key = r.join('\u0001');
        if (seen.has(key)) continue;
        seen.add(key);
        kept.push(r);
      }
      const all = head ? [head, ...kept] : kept;
      return out(toCsv(all), ctx.s('kept', { n: kept.length }), {
        name: 'deduped.csv',
        kv: [[ctx.s('kept'), String(kept.length)], [ctx.s('dropped'), String(body.length - kept.length)]],
      });
    },
  }),

  'tsv-to-csv': textTool({
    input: { rows: 8, placeholder: 'name\tage\nali\t30' },
    strings: {
      label: F('Paste tab separated rows', 'الصق صفوفاً مفصولة بجدولة'),
      rows: F('Rows', 'الصفوف'),
      empty: F('No rows found', 'لم أجد صفوفاً'),
    },
    run(text, o, ctx) {
      const rows = parseCsv(text, '\t');
      if (!rows.length) throw new Error(ctx.s('empty'));
      return out(toCsv(rows), ctx.s('rows', { n: rows.length }), { name: 'table.csv', kv: [[ctx.s('rows'), String(rows.length)]] });
    },
  }),

  'csv-to-ndjson': textTool({
    input: { rows: 10, placeholder: 'name,age\nali,30\nsara,28' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      objects: F('Objects', 'الكائنات'),
      numbers: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام'),
      empty: F('No rows found', 'لم أجد صفوفاً'),
    },
    options: [{ name: 'numbers', type: 'checkbox', value: true, label: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام') }],
    run(text, o, ctx) {
      const rows = parseCsv(text);
      if (rows.length < 2) throw new Error(ctx.s('empty'));
      const head = rows[0].map((h) => h.trim());
      const lines = rows.slice(1).map((r) => {
        const obj = {};
        head.forEach((k, i) => {
          const v = r[i] ?? '';
          obj[k] = o.numbers !== false && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v;
        });
        return JSON.stringify(obj);
      });
      return out(lines.join('\n'), ctx.s('objects', { n: lines.length }), { name: 'rows.ndjson', kv: [[ctx.s('objects'), String(lines.length)]] });
    },
  }),

  'jsonl-to-csv': textTool({
    input: { rows: 10, placeholder: '{"name":"ali","age":30}\n{"name":"sara","age":28}' },
    strings: {
      label: F('Paste JSON lines', 'الصق أسطر JSON'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      bad: F('Every line must be a JSON object', 'كل سطر يجب أن يكون كائن JSON'),
      empty: F('No JSON objects found', 'لم أجد كائنات JSON'),
    },
    run(text, o, ctx) {
      const objs = [];
      for (const line of String(text).split(/\r?\n/)) {
        const s = line.trim();
        if (!s) continue;
        let v;
        try { v = JSON.parse(s); } catch { throw new Error(ctx.s('bad')); }
        if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(ctx.s('bad'));
        objs.push(v);
      }
      if (!objs.length) throw new Error(ctx.s('empty'));
      const keys = [...new Set(objs.flatMap((o2) => Object.keys(o2)))];
      const rows = [keys, ...objs.map((o2) => keys.map((k) => {
        const v = o2[k];
        if (v === undefined || v === null) return '';
        return typeof v === 'object' ? JSON.stringify(v) : String(v);
      }))];
      return out(toCsv(rows), ctx.s('rows', { n: objs.length }), {
        name: 'rows.csv', kv: [[ctx.s('rows'), String(objs.length)], [ctx.s('columns'), String(keys.length)]],
      });
    },
  }),

  'csv-summary': textTool({
    input: { rows: 10, placeholder: 'name,age,city\nali,30,cairo\nsara,,giza' },
    strings: {
      label: F('Paste CSV', 'الصق CSV'),
      rows: F('Data rows', 'صفوف البيانات'),
      columns: F('Columns', 'الأعمدة'),
      emptyCells: F('Empty cells', 'خلايا فارغة'),
      width: F('Widest row', 'أعرض صف'),
      header: F('Header', 'العناوين'),
      empty: F('No rows found', 'لم أجد صفوفاً'),
    },
    run(text, o, ctx) {
      const rows = parseCsv(text);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const header = rows[0];
      const body = rows.slice(1);
      const emptyCells = body.reduce((n, r) => n + header.filter((_, i) => !String(r[i] ?? '').trim()).length, 0);
      const widest = Math.max(...rows.map((r) => r.length));
      return out(header.join(' | '), ctx.s('rows', { n: body.length }), {
        name: 'summary.txt',
        kv: [
          [ctx.s('rows'), String(body.length)],
          [ctx.s('columns'), String(header.length)],
          [ctx.s('emptyCells'), String(emptyCells)],
          [ctx.s('width'), String(widest)],
          [ctx.s('header'), header.join(', ')],
        ],
      });
    },
  }),
};

export default tools;
