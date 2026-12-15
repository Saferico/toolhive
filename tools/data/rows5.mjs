/* tools/data/rows5.mjs — column counts, duplicate rows and JSON key shaping. */
import { textTool, out, F } from '../_kit.mjs';
import { parseCsv, colIndex } from './csv3.mjs';

const parseJson = (text, ctx) => {
  try { return JSON.parse(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const need = (rows, ctx) => {
  if (!rows.length) throw new Error(ctx.s('empty'));
  return rows;
};

export const tools = {
  'csv-value-counts': textTool({
    input: { rows: 8, placeholder: 'dept,city\neng,cairo\neng,alex\nops,cairo' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      col: F('Column to count (name or number)', 'العمود المطلوب عده (اسم أو رقم)'),
      values: F('Different values', 'قيم مختلفة'),
      rows: F('Rows counted', 'الصفوف المعدودة'),
      none: F('That column does not exist', 'هذا العمود غير موجود'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'col', type: 'text', value: '1', label: F('Column to count', 'العمود المطلوب عده') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const i = colIndex(rows[0], o.col);
      if (i < 0) throw new Error(ctx.s('none'));
      const counts = new Map();
      for (const r of rows.slice(1)) {
        const v = (r[i] ?? '').trim();
        counts.set(v, (counts.get(v) || 0) + 1);
      }
      const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const body = sorted.map(([v, n]) => `${String(n).padStart(4)}  ${v || '(empty)'}`).join('\n');
      return out(body, ctx.s('values') + ': ' + sorted.length, {
        name: 'counts.txt',
        kv: [[ctx.s('values'), String(sorted.length)], [ctx.s('rows'), String(rows.length - 1)]],
      });
    },
  }),

  'csv-unique-column': textTool({
    input: { rows: 8, placeholder: 'dept,city\neng,cairo\nops,cairo' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      col: F('Column (name or number)', 'العمود (اسم أو رقم)'),
      values: F('Unique values', 'قيم فريدة'),
      none: F('That column does not exist', 'هذا العمود غير موجود'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'col', type: 'text', value: '1', label: F('Column', 'العمود') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const i = colIndex(rows[0], o.col);
      if (i < 0) throw new Error(ctx.s('none'));
      const seen = new Set();
      for (const r of rows.slice(1)) seen.add((r[i] ?? '').trim());
      const list = [...seen].filter((v) => v !== '').sort((a, b) => a.localeCompare(b));
      return out(list.join('\n'), ctx.s('values') + ': ' + list.length, { name: 'unique.txt', kv: [[ctx.s('values'), String(list.length)]] });
    },
  }),

  'csv-duplicate-rows': textTool({
    input: { rows: 8, placeholder: 'id,name\n1,Ali\n1,Ali\n2,Sara' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      key: F('Compare on this column (blank for the whole row)', 'قارن على هذا العمود (فارغ للمقارنة بالصف كله)'),
      dupes: F('Duplicated rows', 'الصفوف المكررة'),
      none: F('No duplicates found', 'لا صفوف مكررة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
      badcol: F('That column does not exist', 'هذا العمود غير موجود'),
    },
    options: [{ name: 'key', type: 'text', value: '', label: F('Compare on this column', 'قارن على هذا العمود') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const spec = String(o.key || '').trim();
      const i = spec ? colIndex(rows[0], spec) : -1;
      if (spec && i < 0) throw new Error(ctx.s('badcol'));
      const seen = new Map();
      for (const r of rows.slice(1)) {
        const key = i >= 0 ? (r[i] ?? '') : r.join('\u0000');
        seen.set(key, (seen.get(key) || 0) + 1);
      }
      const dupes = [...seen.entries()].filter(([, n]) => n > 1);
      if (!dupes.length) throw new Error(ctx.s('none'));
      const body = dupes.map(([k, n]) => `${n}x  ${i >= 0 ? k : k.split('\u0000').join(',')}`).join('\n');
      return out(body, ctx.s('dupes') + ': ' + dupes.length, { name: 'duplicates.txt', kv: [[ctx.s('dupes'), String(dupes.length)]] });
    },
  }),

  'json-find-value': textTool({
    input: { rows: 8, placeholder: '{"users": [{"name": "Ali"}]}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      needle: F('Value to find', 'القيمة المطلوب إيجادها'),
      paths: F('Paths', 'المسارات'),
      none: F('No value matched', 'لا قيمة مطابقة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      empty: F('Write the value to look for', 'اكتب القيمة المطلوب البحث عنها'),
    },
    options: [{ name: 'needle', type: 'text', value: '', label: F('Value to find', 'القيمة المطلوب إيجادها') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const needle = String(o.needle ?? '');
      if (!needle) throw new Error(ctx.s('empty'));
      const hits = [];
      const walk = (v, path) => {
        if (v === null || typeof v !== 'object') {
          if (String(v) === needle) hits.push(path || '/');
          return;
        }
        if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}/${i}`));
        else Object.entries(v).forEach(([k, x]) => walk(x, `${path}/${k.replace(/~/g, '~0').replace(/\//g, '~1')}`));
      };
      walk(data, '');
      if (!hits.length) throw new Error(ctx.s('none'));
      return out(hits.join('\n'), ctx.s('paths') + ': ' + hits.length, { name: 'paths.txt', kv: [[ctx.s('paths'), String(hits.length)]] });
    },
  }),

  'json-rename-keys': textTool({
    input: { rows: 8, placeholder: '{"first_name": "Ali"}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      pairs: F('Renames as old=new, old2=new2', 'التسميات بالشكل قديم=جديد، قديم2=جديد2'),
      keys: F('Keys renamed', 'المفاتيح المعاد تسميتها'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      none: F('Write at least one old=new pair', 'اكتب زوجاً واحداً على الأقل قديم=جديد'),
    },
    options: [{ name: 'pairs', type: 'text', value: '', label: F('Renames as old=new', 'التسميات بالشكل قديم=جديد') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const pairs = String(o.pairs || '').split(',').map((p) => p.split('=')).filter((p) => p.length === 2 && p[0].trim());
      if (!pairs.length) throw new Error(ctx.s('none'));
      const map = new Map(pairs.map(([a, b]) => [a.trim(), b.trim()]));
      let renamed = 0;
      const walk = (v) => {
        if (Array.isArray(v)) return v.map(walk);
        if (isObj(v)) {
          const o2 = {};
          for (const [k, x] of Object.entries(v)) {
            const next = map.has(k) ? map.get(k) : k;
            if (next !== k) renamed++;
            o2[next] = walk(x);
          }
          return o2;
        }
        return v;
      };
      const body = JSON.stringify(walk(data), null, 2);
      return out(body, ctx.s('keys') + ': ' + renamed, { name: 'renamed.json', kv: [[ctx.s('keys'), String(renamed)]] });
    },
  }),

  'json-remove-keys': textTool({
    input: { rows: 8, placeholder: '{"a": 1, "debug": true}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      keys: F('Keys to remove, comma separated', 'المفاتيح المطلوب حذفها، مفصولة بفاصلة'),
      removed: F('Keys removed', 'المفاتيح المحذوفة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      none: F('List at least one key', 'اكتب مفتاحاً واحداً على الأقل'),
    },
    options: [{ name: 'keys', type: 'text', value: 'debug, _internal', label: F('Keys to remove', 'المفاتيح المطلوب حذفها') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const drop = new Set(String(o.keys || '').split(',').map((k) => k.trim()).filter(Boolean));
      if (!drop.size) throw new Error(ctx.s('none'));
      let removed = 0;
      const walk = (v) => {
        if (Array.isArray(v)) return v.map(walk);
        if (isObj(v)) {
          const o2 = {};
          for (const [k, x] of Object.entries(v)) {
            if (drop.has(k)) { removed++; continue; }
            o2[k] = walk(x);
          }
          return o2;
        }
        return v;
      };
      const body = JSON.stringify(walk(data), null, 2);
      return out(body, ctx.s('removed') + ': ' + removed, { name: 'stripped.json', kv: [[ctx.s('removed'), String(removed)]] });
    },
  }),

  'json-array-columns': textTool({
    input: { rows: 8, placeholder: '[{"id": 1, "name": "Ali"}, {"id": 2, "city": "Cairo"}]' },
    strings: {
      label: F('Paste a JSON array of objects', 'الصق مصفوفة كائنات JSON'),
      columns: F('Columns', 'الأعمدة'),
      rows: F('Rows', 'الصفوف'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needArray: F('Use an array of objects', 'استخدم مصفوفة كائنات'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      if (!Array.isArray(data) || !data.length || data.some((x) => !isObj(x))) throw new Error(ctx.s('needArray'));
      const cols = new Map();
      for (const row of data) {
        for (const [k, v] of Object.entries(row)) {
          const t = v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
          if (!cols.has(k)) cols.set(k, t);
          else if (cols.get(k) !== t) cols.set(k, 'mixed');
        }
      }
      const body = [...cols.entries()].map(([k, t]) => `${k.padEnd(20)} ${t}`).join('\n');
      return out(body, ctx.s('columns') + ': ' + cols.size, { name: 'columns.txt', kv: [[ctx.s('columns'), String(cols.size)], [ctx.s('rows'), String(data.length)]] });
    },
  }),
};
