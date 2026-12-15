/* tools/data/rows4.mjs — JSON summaries, key shaping and CSV row hygiene. */
import { textTool, out, F } from '../_kit.mjs';
import { parseCsv, toCsv } from './csv3.mjs';

const parseJson = (text, ctx) => {
  try { return JSON.parse(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export const tools = {
  'json-array-sum': textTool({
    input: { rows: 6, placeholder: '[1, 2, 3.5]' },
    strings: {
      label: F('Paste a JSON array of numbers', 'الصق مصفوفة أرقام JSON'),
      sum: F('Sum', 'المجموع'),
      count: F('Numbers', 'الأرقام'),
      mean: F('Average', 'المتوسط'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needArray: F('Use an array of numbers', 'استخدم مصفوفة أرقام'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      if (!Array.isArray(data) || !data.length || data.some((n) => typeof n !== 'number' || Number.isNaN(n))) throw new Error(ctx.s('needArray'));
      const sum = data.reduce((a, b) => a + b, 0);
      const mean = Math.round((sum / data.length) * 1e6) / 1e6;
      return out(String(Math.round(sum * 1e6) / 1e6), ctx.s('sum') + ': ' + Math.round(sum * 1e6) / 1e6, {
        name: 'sum.txt',
        kv: [[ctx.s('sum'), String(Math.round(sum * 1e6) / 1e6)], [ctx.s('count'), String(data.length)], [ctx.s('mean'), String(mean)]],
      });
    },
  }),

  'json-type-count': textTool({
    input: { rows: 8, placeholder: '{"a": 1, "b": "x", "c": [1,2], "d": null}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      types: F('Types', 'الأنواع'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const counts = new Map();
      const walk = (v) => {
        const t = v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
        counts.set(t, (counts.get(t) || 0) + 1);
        if (Array.isArray(v)) v.forEach(walk);
        else if (isObj(v)) Object.values(v).forEach(walk);
      };
      walk(data);
      const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const body = rows.map(([t, n]) => `${t.padEnd(10)} ${n}`).join('\n');
      return out(body, ctx.s('types') + ': ' + rows.length, { name: 'types.txt', kv: [[ctx.s('types'), String(rows.length)]] });
    },
  }),

  'json-to-html-list': textTool({
    input: { rows: 8, placeholder: '{"name": "Ali", "tags": ["a", "b"]}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      items: F('Items', 'العناصر'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      let items = 0;
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const build = (v) => {
        if (Array.isArray(v)) return `<ul>\n${v.map((x) => `  <li>${build(x)}</li>`).join('\n')}\n</ul>`;
        if (isObj(v)) return `<ul>\n${Object.entries(v).map(([k, x]) => `  <li><b>${esc(k)}</b>: ${build(x)}</li>`).join('\n')}\n</ul>`;
        items++;
        return esc(v);
      };
      const body = build(data);
      return out(body, ctx.s('items') + ': ' + items, { name: 'list.html', kv: [[ctx.s('items'), String(items)]] });
    },
  }),

  'csv-head-rows': textTool({
    input: { rows: 8, placeholder: 'name,city\nAli,Cairo\nSara,Alex' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      rows: F('Data rows to keep', 'صفوف البيانات المحفوظة'),
      kept: F('Rows kept', 'الصفوف المحفوظة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'rows', type: 'number', value: 5, min: 1, max: 100000, label: F('Data rows to keep', 'صفوف البيانات المحفوظة') }],
    run(text, o, ctx) {
      const rows = parseCsv(text);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const n = Math.max(1, Number(o.rows) || 5);
      const outRows = [rows[0], ...rows.slice(1, n + 1)];
      return out(toCsv(outRows), ctx.s('kept') + ': ' + (outRows.length - 1), { name: 'head.csv', kv: [[ctx.s('kept'), String(outRows.length - 1)]] });
    },
  }),

  'csv-fill-empty': textTool({
    input: { rows: 8, placeholder: 'name,city\nAli,\nSara,Alex' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      value: F('Fill empty cells with', 'املأ الخلايا الفارغة بـ'),
      filled: F('Cells filled', 'الخلايا المملوءة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'value', type: 'text', value: 'N/A', label: F('Fill empty cells with', 'املأ الخلايا الفارغة بـ') }],
    run(text, o, ctx) {
      const rows = parseCsv(text);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const fill = String(o.value ?? 'N/A');
      const width = Math.max(...rows.map((r) => r.length));
      let filled = 0;
      const outRows = rows.map((r, i) => Array.from({ length: width }, (_, k) => {
        const v = r[k];
        if (v === undefined || v === '') {
          if (i > 0) filled++;
          return i === 0 && k >= r.length ? '' : fill;
        }
        return v;
      }));
      return out(toCsv(outRows), ctx.s('filled') + ': ' + filled, { name: 'filled.csv', kv: [[ctx.s('filled'), String(filled)]] });
    },
  }),

  'csv-strip-spaces': textTool({
    input: { rows: 8, placeholder: 'name , city\n Ali , Cairo ' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      cells: F('Cells trimmed', 'الخلايا المنظفة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    run(text, o, ctx) {
      const rows = parseCsv(text);
      if (!rows.length) throw new Error(ctx.s('empty'));
      let trimmed = 0;
      const outRows = rows.map((r) => r.map((c) => {
        const t = String(c).trim();
        if (t !== c) trimmed++;
        return t;
      }));
      return out(toCsv(outRows), ctx.s('cells') + ': ' + trimmed, { name: 'trimmed.csv', kv: [[ctx.s('cells'), String(trimmed)]] });
    },
  }),

  'csv-normalize-headers': textTool({
    input: { rows: 8, placeholder: 'Full Name, E-mail ,Phone' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      style: F('Header style', 'شكل العناوين'),
      snake: F('snake_case', 'snake_case'),
      kebab: F('kebab-case', 'kebab-case'),
      camel: F('camelCase', 'camelCase'),
      renamed: F('Headers renamed', 'العناوين المعاد تسميتها'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{
      name: 'style', type: 'select', value: 'snake', label: F('Header style', 'شكل العناوين'),
      options: [{ value: 'snake', label: F('snake_case', 'snake_case') }, { value: 'kebab', label: F('kebab-case', 'kebab-case') }, { value: 'camel', label: F('camelCase', 'camelCase') }],
    }],
    run(text, o, ctx) {
      const rows = parseCsv(text);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const words = (h) => h.trim().replace(/[^A-Za-z0-9]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim().toLowerCase().split(/\s+/).filter(Boolean);
      let renamed = 0;
      rows[0] = rows[0].map((h) => {
        const w = words(h);
        if (!w.length) return h.trim();
        const next = o.style === 'kebab' ? w.join('-') : o.style === 'camel' ? w[0] + w.slice(1).map((x) => x[0].toUpperCase() + x.slice(1)).join('') : w.join('_');
        if (next !== h) renamed++;
        return next;
      });
      return out(toCsv(rows), ctx.s('renamed') + ': ' + renamed, { name: 'headers.csv', kv: [[ctx.s('renamed'), String(renamed)]] });
    },
  }),

  'jsonl-dedupe': textTool({
    input: { rows: 10, placeholder: '{"id": 1}\n{"id": 1}\n{"id": 2}' },
    strings: {
      label: F('One JSON object per line', 'كائن JSON في كل سطر'),
      before: F('Lines before', 'الأسطر قبل'),
      after: F('Lines after', 'الأسطر بعد'),
      bad: F('Line {n} is not valid JSON', 'السطر {n} ليس JSON صالحاً'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    run(text, o, ctx) {
      const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const seen = new Set();
      const kept = [];
      lines.forEach((l, i) => {
        try { JSON.parse(l); } catch { throw new Error(ctx.s('bad', { n: i + 1 })); }
        if (!seen.has(l)) { seen.add(l); kept.push(l); }
      });
      return out(kept.join('\n'), ctx.s('after') + ': ' + kept.length, {
        name: 'deduped.jsonl',
        kv: [[ctx.s('before'), String(lines.length)], [ctx.s('after'), String(kept.length)]],
      });
    },
  }),

  'json-to-js-object': textTool({
    input: { rows: 8, placeholder: '{"name": "Ali", "age": 30}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      size: F('Characters', 'الأحرف'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const js = (v, ind) => {
        const pad = '  '.repeat(ind);
        if (v === null) return 'null';
        if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => `${pad}  ${js(x, ind + 1)},`).join('\n')}\n${pad}]` : '[]';
        if (isObj(v)) {
          const keys = Object.keys(v);
          if (!keys.length) return '{}';
          return `{\n${keys.map((k) => `${pad}  ${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k.replace(/'/g, "\\'")}'`}: ${js(v[k], ind + 1)},`).join('\n')}\n${pad}}`;
        }
        if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
        return String(v);
      };
      const body = js(data, 0);
      return out(body, ctx.s('size') + ': ' + body.length, { name: 'object.js', kv: [[ctx.s('size'), String(body.length)]] });
    },
  }),

  'json-keys-lowercase': textTool({
    input: { rows: 8, placeholder: '{"Name": "Ali", "Tags": {"City": "Cairo"}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      keys: F('Keys changed', 'المفاتيح المتغيرة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      let changed = 0;
      const walk = (v) => {
        if (Array.isArray(v)) return v.map(walk);
        if (isObj(v)) {
          const o2 = {};
          for (const [k, val] of Object.entries(v)) {
            const lower = k.toLowerCase();
            if (lower !== k) changed++;
            o2[lower] = walk(val);
          }
          return o2;
        }
        return v;
      };
      const body = JSON.stringify(walk(data), null, 2);
      return out(body, ctx.s('keys') + ': ' + changed, { name: 'keys.json', kv: [[ctx.s('keys'), String(changed)]] });
    },
  }),

  'json-merge-arrays': textTool({
    input: { rows: 10, placeholder: '[1, 2]\n---\n[3]' },
    strings: {
      label: F('JSON arrays separated by a line with ---', 'مصفوفات JSON بينها سطر فيه ---'),
      items: F('Items', 'العناصر'),
      bad: F('Separate two or more JSON arrays with a line containing ---', 'افصل مصفوفتين أو أكثر بسطر فيه ---'),
      needArray: F('Every part must be a JSON array', 'كل جزء يجب أن يكون مصفوفة JSON'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/^\s*---\s*$/m).map((p) => p.trim()).filter(Boolean);
      if (parts.length < 2) throw new Error(ctx.s('bad'));
      const all = [];
      for (const part of parts) {
        let arr;
        try { arr = JSON.parse(part); } catch { throw new Error(ctx.s('bad')); }
        if (!Array.isArray(arr)) throw new Error(ctx.s('needArray'));
        all.push(...arr);
      }
      const body = JSON.stringify(all, null, 2);
      return out(body, ctx.s('items') + ': ' + all.length, { name: 'merged.json', kv: [[ctx.s('items'), String(all.length)]] });
    },
  }),
};
