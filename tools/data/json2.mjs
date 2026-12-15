/* tools/data/json2.mjs — JSON as records: infer a schema, reshape, group, sort, convert. */
import { textTool, out, F } from '../_kit.mjs';

const parse = (text, ctx) => {
  try { return JSON.parse(text); } catch { throw new Error(ctx.s('bad')); }
};

const typeOf = (v) => {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
};

function infer(value) {
  const t = typeOf(value);
  if (t === 'object') {
    const properties = {};
    for (const [k, v] of Object.entries(value)) properties[k] = infer(v);
    return { type: 'object', properties, required: Object.keys(value) };
  }
  if (t === 'array') {
    const items = value.length ? infer(value[0]) : {};
    return { type: 'array', items };
  }
  return { type: t };
}

function flatten(obj, prefix = '', out2 = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out2);
    else out2[key] = Array.isArray(v) ? JSON.stringify(v) : v;
  }
  return out2;
}

const csvCell = (v) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const word = (s, style) => {
  const parts = String(s).split(/[-_\s]+/).filter(Boolean);
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase();
  if (style === 'snake') return parts.map((p) => p.toLowerCase()).join('_');
  if (style === 'kebab') return parts.map((p) => p.toLowerCase()).join('-');
  if (style === 'pascal') return parts.map(cap).join('');
  if (style === 'constant') return parts.map((p) => p.toUpperCase()).join('_');
  return parts.map((p, i) => (i === 0 ? p.toLowerCase() : cap(p))).join('');
};

function mapKeys(value, fn) {
  if (Array.isArray(value)) return value.map((v) => mapKeys(v, fn));
  if (value && typeof value === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(value)) o[fn(k)] = mapKeys(v, fn);
    return o;
  }
  return value;
}

function prune(value) {
  if (Array.isArray(value)) return value.map(prune).filter((v) => !(v === null || v === '' || (Array.isArray(v) && !v.length) || (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)));
  if (value && typeof value === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(value)) {
      const p = prune(v);
      if (p === null || p === '' || (Array.isArray(p) && !p.length) || (p && typeof p === 'object' && !Array.isArray(p) && !Object.keys(p).length)) continue;
      o[k] = p;
    }
    return o;
  }
  return value;
}

export const tools = {
  'json-schema-generate': textTool({
    input: { rows: 8, placeholder: '{"id":1,"name":"ali","tags":["a"]}' },
    strings: {
      label: F('Paste a sample JSON value', 'الصق نموذج JSON'),
      title: F('Schema title', 'عنوان المخطط'),
      props: F('Properties', 'الخصائص'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      draft: F('Draft 2020-12 style, enough for validation and editors', 'بأسلوب Draft 2020-12، يكفي للتحقق والمحررات'),
    },
    options: [{ name: 'title', type: 'text', value: 'MySchema', label: F('Schema title', 'عنوان المخطط') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const schema = { $schema: 'https://json-schema.org/draft/2020-12/schema', title: String(o.title || 'MySchema'), ...infer(data) };
      const props = schema.properties ? Object.keys(schema.properties).length : 0;
      return out(JSON.stringify(schema, null, 2), ctx.s('draft'), { name: 'schema.json', kv: [[ctx.s('props'), String(props)]] });
    },
  }),

  'json-to-flat-csv': textTool({
    input: { rows: 10, placeholder: '[{"name":"ali","address":{"city":"cairo"}}]' },
    strings: {
      label: F('Paste an array of objects', 'الصق مصفوفة كائنات'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      bad: F('Paste a JSON array of objects', 'الصق مصفوفة JSON من كائنات'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data) || !data.length || data.some((r) => !r || typeof r !== 'object' || Array.isArray(r))) throw new Error(ctx.s('bad'));
      const flat = data.map((r) => flatten(r));
      const keys = [...new Set(flat.flatMap((r) => Object.keys(r)))];
      const rows = [keys.join(','), ...flat.map((r) => keys.map((k) => csvCell(r[k])).join(','))];
      return out(rows.join('\n'), ctx.s('rows', { n: data.length }), {
        name: 'records.csv', kv: [[ctx.s('rows'), String(data.length)], [ctx.s('columns'), String(keys.length)]],
      });
    },
  }),

  'json-dedupe-array': textTool({
    input: { rows: 8, placeholder: '[{"id":1},{"id":1},{"id":2}]' },
    strings: {
      label: F('Paste a JSON array', 'الصق مصفوفة JSON'),
      key: F('Compare only this key (blank for the whole item)', 'قارن بهذا المفتاح فقط (اتركه فارغاً للعنصر كاملاً)'),
      kept: F('Items kept', 'عناصر محفوظة'),
      dropped: F('Duplicates dropped', 'مكررات محذوفة'),
      bad: F('Paste a JSON array', 'الصق مصفوفة JSON'),
    },
    options: [{ name: 'key', type: 'text', value: '', label: F('Compare only this key (blank for the whole item)', 'قارن بهذا المفتاح فقط') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data)) throw new Error(ctx.s('bad'));
      const key = String(o.key || '').trim();
      const seen = new Set();
      const kept = [];
      for (const item of data) {
        const k = key && item && typeof item === 'object' ? JSON.stringify(item[key]) : JSON.stringify(item);
        if (seen.has(k)) continue;
        seen.add(k);
        kept.push(item);
      }
      return out(JSON.stringify(kept, null, 2), ctx.s('kept', { n: kept.length }), {
        name: 'deduped.json', kv: [[ctx.s('kept'), String(kept.length)], [ctx.s('dropped'), String(data.length - kept.length)]],
      });
    },
  }),

  'json-group-by': textTool({
    input: { rows: 8, placeholder: '[{"team":"a","name":"ali"},{"team":"b","name":"sara"}]' },
    strings: {
      label: F('Paste an array of objects', 'الصق مصفوفة كائنات'),
      key: F('Group by this key', 'اجمع حسب هذا المفتاح'),
      groups: F('Groups', 'المجموعات'),
      items: F('Items', 'العناصر'),
      bad: F('Paste a JSON array of objects', 'الصق مصفوفة JSON من كائنات'),
      noKey: F('Name the key to group by', 'اكتب المفتاح المطلوب التجميع به'),
    },
    options: [{ name: 'key', type: 'text', value: 'team', label: F('Group by this key', 'اجمع حسب هذا المفتاح') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data) || data.some((r) => !r || typeof r !== 'object')) throw new Error(ctx.s('bad'));
      const key = String(o.key || '').trim();
      if (!key) throw new Error(ctx.s('noKey'));
      const groups = {};
      for (const item of data) {
        const k = String(item[key] ?? '');
        (groups[k] = groups[k] || []).push(item);
      }
      return out(JSON.stringify(groups, null, 2), ctx.s('groups', { n: Object.keys(groups).length }), {
        name: 'groups.json', kv: [[ctx.s('groups'), String(Object.keys(groups).length)], [ctx.s('items'), String(data.length)]],
      });
    },
  }),

  'json-count-by': textTool({
    input: { rows: 8, placeholder: '[{"city":"cairo"},{"city":"giza"},{"city":"cairo"}]' },
    strings: {
      label: F('Paste an array of objects', 'الصق مصفوفة كائنات'),
      key: F('Count values of this key', 'اعدد قيم هذا المفتاح'),
      values: F('Distinct values', 'قيم مختلفة'),
      total: F('Items', 'العناصر'),
      bad: F('Paste a JSON array of objects', 'الصق مصفوفة JSON من كائنات'),
      noKey: F('Name the key to count', 'اكتب المفتاح المطلوب عده'),
    },
    options: [{ name: 'key', type: 'text', value: 'city', label: F('Count values of this key', 'اعدد قيم هذا المفتاح') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data) || data.some((r) => !r || typeof r !== 'object')) throw new Error(ctx.s('bad'));
      const key = String(o.key || '').trim();
      if (!key) throw new Error(ctx.s('noKey'));
      const counts = {};
      for (const item of data) {
        const k = String(item[key] ?? '');
        counts[k] = (counts[k] || 0) + 1;
      }
      const sorted = Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1]));
      return out(JSON.stringify(sorted, null, 2), ctx.s('values', { n: Object.keys(sorted).length }), {
        name: 'counts.json', kv: [[ctx.s('values'), String(Object.keys(sorted).length)], [ctx.s('total'), String(data.length)]],
      });
    },
  }),

  'json-sort-by-key': textTool({
    input: { rows: 8, placeholder: '[{"name":"sara","age":28},{"name":"ali","age":30}]' },
    strings: {
      label: F('Paste an array of objects', 'الصق مصفوفة كائنات'),
      key: F('Sort by this key', 'رتّب حسب هذا المفتاح'),
      order: F('Order', 'الترتيب'),
      asc: F('Smallest first', 'الأصغر أولاً'),
      desc: F('Largest first', 'الأكبر أولاً'),
      items: F('Items', 'العناصر'),
      bad: F('Paste a JSON array of objects', 'الصق مصفوفة JSON من كائنات'),
      noKey: F('Name the key to sort by', 'اكتب المفتاح المطلوب الترتيب به'),
    },
    options: [
      { name: 'key', type: 'text', value: 'name', label: F('Sort by this key', 'رتّب حسب هذا المفتاح') },
      { name: 'order', type: 'select', value: 'asc', label: F('Order', 'الترتيب'), options: [{ value: 'asc', label: F('Smallest first', 'الأصغر أولاً') }, { value: 'desc', label: F('Largest first', 'الأكبر أولاً') }] },
    ],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data) || data.some((r) => !r || typeof r !== 'object')) throw new Error(ctx.s('bad'));
      const key = String(o.key || '').trim();
      if (!key) throw new Error(ctx.s('noKey'));
      const sign = (o.order || 'asc') === 'desc' ? -1 : 1;
      const sorted = [...data].sort((a, b) => {
        const x = a[key], y = b[key];
        if (typeof x === 'number' && typeof y === 'number') return (x - y) * sign;
        return String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }) * sign;
      });
      return out(JSON.stringify(sorted, null, 2), ctx.s('items', { n: sorted.length }), { name: 'sorted.json', kv: [[ctx.s('items'), String(sorted.length)]] });
    },
  }),

  'json-key-case': textTool({
    input: { rows: 8, placeholder: '{"first_name":"ali","Address":{"post_code":"12345"}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      style: F('Key style', 'نمط المفاتيح'),
      camel: F('camelCase', 'camelCase'),
      snake: F('snake_case', 'snake_case'),
      kebab: F('kebab-case', 'kebab-case'),
      pascal: F('PascalCase', 'PascalCase'),
      constant: F('CONSTANT_CASE', 'CONSTANT_CASE'),
      keys: F('Keys changed', 'مفاتيح متغيرة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    options: [{
      name: 'style', type: 'select', value: 'snake', label: F('Key style', 'نمط المفاتيح'),
      options: [
        { value: 'camel', label: F('camelCase', 'camelCase') },
        { value: 'snake', label: F('snake_case', 'snake_case') },
        { value: 'kebab', label: F('kebab-case', 'kebab-case') },
        { value: 'pascal', label: F('PascalCase', 'PascalCase') },
        { value: 'constant', label: F('CONSTANT_CASE', 'CONSTANT_CASE') },
      ],
    }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      let n = 0;
      const converted = mapKeys(data, (k) => { n++; return word(k, o.style || 'snake'); });
      return out(JSON.stringify(converted, null, 2), ctx.s('keys', { n }), { name: 'keys.json', kv: [[ctx.s('keys'), String(n)]] });
    },
  }),

  'json-remove-empty': textTool({
    input: { rows: 8, placeholder: '{"a":1,"b":"","c":null,"d":[],"e":{}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      removed: F('Values removed', 'قيم محذوفة'),
      keepZero: F('Keep zeros and false', 'احتفظ بالصفر وfalse'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    options: [{ name: 'keepZero', type: 'checkbox', value: true, label: F('Keep zeros and false', 'احتفظ بالصفر وfalse') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const before = JSON.stringify(data).length;
      const cleaned = prune(data);
      const after = JSON.stringify(cleaned).length;
      return out(JSON.stringify(cleaned, null, 2), ctx.s('removed', { n: before - after }), {
        name: 'cleaned.json', kv: [[ctx.s('removed'), String(before - after)]],
      });
    },
  }),

  'json-array-chunk': textTool({
    input: { rows: 8, placeholder: '[1,2,3,4,5]' },
    strings: {
      label: F('Paste a JSON array', 'الصق مصفوفة JSON'),
      size: F('Items per chunk', 'عناصر في كل قطعة'),
      chunks: F('Chunks', 'القطع'),
      bad: F('Paste a JSON array', 'الصق مصفوفة JSON'),
      range: F('Use a chunk size between 1 and 10000', 'استخدم حجماً بين 1 و10000'),
    },
    options: [{ name: 'size', type: 'number', value: '2', label: F('Items per chunk', 'عناصر في كل قطعة') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data)) throw new Error(ctx.s('bad'));
      const size = Number(o.size || 2);
      if (size < 1 || size > 10000) throw new Error(ctx.s('range'));
      const chunks = [];
      for (let i = 0; i < data.length; i += size) chunks.push(data.slice(i, i + size));
      return out(JSON.stringify(chunks, null, 2), ctx.s('chunks', { n: chunks.length }), { name: 'chunks.json', kv: [[ctx.s('chunks'), String(chunks.length)]] });
    },
  }),

  'json-to-markdown-table': textTool({
    input: { rows: 8, placeholder: '[{"name":"ali","age":30}]' },
    strings: {
      label: F('Paste an array of objects', 'الصق مصفوفة كائنات'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      bad: F('Paste a JSON array of objects', 'الصق مصفوفة JSON من كائنات'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data) || !data.length || data.some((r) => !r || typeof r !== 'object' || Array.isArray(r))) throw new Error(ctx.s('bad'));
      const keys = [...new Set(data.flatMap((r) => Object.keys(r)))];
      const cell = (v) => (v === undefined || v === null ? '' : String(typeof v === 'object' ? JSON.stringify(v) : v).replace(/\|/g, '\\|'));
      const lines = [
        `| ${keys.join(' | ')} |`,
        `| ${keys.map(() => '---').join(' | ')} |`,
        ...data.map((r) => `| ${keys.map((k) => cell(r[k])).join(' | ')} |`),
      ];
      return out(lines.join('\n'), ctx.s('rows', { n: data.length }), {
        name: 'table.md', kv: [[ctx.s('rows'), String(data.length)], [ctx.s('columns'), String(keys.length)]],
      });
    },
  }),

  'markdown-table-to-json': textTool({
    input: { rows: 10, placeholder: '| name | age |\n| --- | --- |\n| ali | 30 |' },
    strings: {
      label: F('Paste a markdown table', 'الصق جدول Markdown'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      bad: F('No markdown table found', 'لم أجد جدول Markdown'),
      numbers: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام'),
    },
    options: [{ name: 'numbers', type: 'checkbox', value: true, label: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام') }],
    run(text, o, ctx) {
      const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('|'));
      if (lines.length < 3) throw new Error(ctx.s('bad'));
      const cells = (l) => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const keys = cells(lines[0]);
      const body = lines.slice(2).filter((l) => !/^\|[\s:|-]+\|$/.test(l));
      const out2 = body.map((l) => {
        const vals = cells(l);
        const obj = {};
        keys.forEach((k, i) => {
          const raw = vals[i] ?? '';
          obj[k] = o.numbers !== false && /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
        });
        return obj;
      });
      return out(JSON.stringify(out2, null, 2), ctx.s('rows', { n: out2.length }), {
        name: 'table.json', kv: [[ctx.s('rows'), String(out2.length)], [ctx.s('columns'), String(keys.length)]],
      });
    },
  }),

  'json-to-properties': textTool({
    input: { rows: 8, placeholder: '{"app.name":"Toolhive","app.port":8080}' },
    strings: {
      label: F('Paste a flat JSON object', 'الصق كائن JSON مسطح'),
      lines: F('Properties', 'الخصائص'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      notFlat: F('Nest it flat first: properties files have no nesting', 'اجعله مسطحاً أولاً: ملفات الخصائص بلا تداخل'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(ctx.s('bad'));
      const lines = [];
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === 'object') throw new Error(ctx.s('notFlat'));
        lines.push(`${k}=${v === null ? '' : String(v)}`);
      }
      return out(lines.join('\n'), ctx.s('lines', { n: lines.length }), { name: 'app.properties', kv: [[ctx.s('lines'), String(lines.length)]] });
    },
  }),

  'properties-to-json': textTool({
    input: { rows: 8, placeholder: 'app.name=Toolhive\napp.port=8080' },
    strings: {
      label: F('Paste a .properties file', 'الصق ملف .properties'),
      keys: F('Keys', 'المفاتيح'),
      numbers: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام'),
      empty: F('No key=value lines found', 'لم أجد أسطر key=value'),
    },
    options: [{ name: 'numbers', type: 'checkbox', value: true, label: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام') }],
    run(text, o, ctx) {
      const obj = {};
      let n = 0;
      for (const raw of String(text).split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || line.startsWith('#') || line.startsWith('!')) continue;
        const i = line.search(/[=:]/);
        if (i < 1) continue;
        const k = line.slice(0, i).trim();
        const v = line.slice(i + 1).trim();
        obj[k] = o.numbers !== false && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
        n++;
      }
      if (!n) throw new Error(ctx.s('empty'));
      return out(JSON.stringify(obj, null, 2), ctx.s('keys', { n }), { name: 'config.json', kv: [[ctx.s('keys'), String(n)]] });
    },
  }),

  'json-ascii-escape': textTool({
    input: { rows: 8, placeholder: '{"greeting":"مرحبا","price":"15 €"}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      escaped: F('Escaped characters', 'أحرف مشفرة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const pretty = JSON.stringify(data, null, 2);
      let n = 0;
      const escaped = pretty.replace(/[\u007f-\uffff]/g, (ch) => { n++; return '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'); });
      return out(escaped, ctx.s('escaped', { n }), { name: 'ascii.json', kv: [[ctx.s('escaped'), String(n)]] });
    },
  }),
  'json-keys': textTool({
    input: { rows: 8, placeholder: '{"user": {"name": "Ali", "tags": ["a"]}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      keys: F('Keys', 'المفاتيح'),
      count: F('How many', 'كم عددها'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const rows = [];
      const walk = (v, path) => {
        if (Array.isArray(v)) {
          v.forEach((x, i) => {
            const p = `${path}[${i}]`;
            rows.push(p);
            walk(x, p);
          });
          return;
        }
        if (v !== null && typeof v === 'object') {
          for (const [k, x] of Object.entries(v)) {
            const next = path ? `${path}.${k}` : k;
            rows.push(next);
            walk(x, next);
          }
        }
      };
      walk(data, '');
      if (!rows.length) throw new Error(ctx.s('bad'));
      return out(rows.join('\n'), ctx.s('count') + ': ' + rows.length, { name: 'keys.txt', kv: [[ctx.s('count'), String(rows.length)]] });
    },
  }),

  'json-flatten': textTool({
    input: { rows: 8, placeholder: '{"a": {"b": 1, "c": [2, 3]}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      sep: F('Separator', 'الفاصل'),
      keys: F('Flat keys', 'المفاتيح المسطحة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    options: [{ name: 'sep', type: 'text', value: '.', label: F('Separator', 'الفاصل') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const sep = String(o.sep ?? '.');
      const flat = {};
      const walk = (v, path) => {
        if (Array.isArray(v)) {
          if (!v.length) flat[path] = [];
          v.forEach((x, i) => walk(x, path ? `${path}${sep}${i}` : String(i)));
          return;
        }
        if (v !== null && typeof v === 'object') {
          const keys = Object.keys(v);
          if (!keys.length) flat[path] = {};
          for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}${sep}${k}` : k);
          return;
        }
        flat[path] = v;
      };
      walk(data, '');
      const body = JSON.stringify(flat, null, 2);
      return out(body, ctx.s('keys') + ': ' + Object.keys(flat).length, { name: 'flat.json', kv: [[ctx.s('keys'), String(Object.keys(flat).length)]] });
    },
  }),

  'json-remove-nulls': textTool({
    input: { rows: 8, placeholder: '{"a": null, "b": 1, "c": "", "d": {}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      removed: F('Values removed', 'القيم المحذوفة'),
      keepEmpty: F('Keep empty strings, arrays and objects', 'أبقِ النصوص والمصفوفات والكائنات الفارغة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    options: [{ name: 'keepEmpty', type: 'checkbox', value: false, label: F('Keep empty strings, arrays and objects', 'أبقِ القيم الفارغة') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      let removed = 0;
      const isEmpty = (v) => v === '' || (Array.isArray(v) && !v.length) || (v !== null && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
      const walk = (v) => {
        if (Array.isArray(v)) {
          return v.map(walk).filter((x) => {
            if (x === null || (!o.keepEmpty && isEmpty(x))) { removed++; return false; }
            return true;
          });
        }
        if (v !== null && typeof v === 'object') {
          const out2 = {};
          for (const [k, x] of Object.entries(v)) {
            const next = walk(x);
            if (next === null || (!o.keepEmpty && isEmpty(next))) { removed++; continue; }
            out2[k] = next;
          }
          return out2;
        }
        return v;
      };
      const body = JSON.stringify(walk(data), null, 2);
      return out(body, ctx.s('removed') + ': ' + removed, { name: 'clean.json', kv: [[ctx.s('removed'), String(removed)]] });
    },
  }),

  'json-values': textTool({
    input: { rows: 8, placeholder: '{"a": 1, "b": {"c": "x"}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      values: F('Values', 'القيم'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const rows = [];
      const walk = (v, path) => {
        if (Array.isArray(v)) { v.forEach((x, i) => walk(x, path ? `${path}.${i}` : String(i))); return; }
        if (v !== null && typeof v === 'object') {
          for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
          return;
        }
        rows.push(`${path} = ${JSON.stringify(v)}`);
      };
      walk(data, '');
      if (!rows.length) throw new Error(ctx.s('bad'));
      return out(rows.join('\n'), ctx.s('values') + ': ' + rows.length, { name: 'values.txt', kv: [[ctx.s('values'), String(rows.length)]] });
    },
  }),

  'json-unflatten': textTool({
    input: { rows: 8, placeholder: '{"a.b": 1, "c.0": "x"}' },
    strings: {
      label: F('Paste flat JSON', 'الصق JSON مسطحاً'),
      sep: F('Separator', 'الفاصل'),
      keys: F('Keys', 'المفاتيح'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    options: [{ name: 'sep', type: 'text', value: '.', label: F('Separator', 'الفاصل') }],
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const sep = String(o.sep ?? '.');
      if (data === null || typeof data !== 'object' || Array.isArray(data)) throw new Error(ctx.s('bad'));
      const root = {};
      for (const [flat, value] of Object.entries(data)) {
        const parts = flat.split(sep);
        let cursor = root;
        parts.forEach((part, i) => {
          const last = i === parts.length - 1;
          const key = /^\d+$/.test(part) ? Number(part) : part;
          if (last) {
            cursor[key] = value;
            return;
          }
          const nextIsIndex = /^\d+$/.test(parts[i + 1]);
          if (cursor[key] === undefined) cursor[key] = nextIsIndex ? [] : {};
          cursor = cursor[key];
        });
      }
      const body = JSON.stringify(root, null, 2);
      return out(body, ctx.s('keys') + ': ' + Object.keys(data).length, { name: 'nested.json', kv: [[ctx.s('keys'), String(Object.keys(data).length)]] });
    },
  }),

  'json-to-yaml': textTool({
    input: { rows: 8, placeholder: '{"name": "x", "list": [1, 2]}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      lines: F('Lines', 'الأسطر'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      const scalar = (v) => {
        if (v === null) return 'null';
        if (typeof v === 'string') return /^[\w .@/-]+$/.test(v) && v.trim() === v && v !== '' ? v : JSON.stringify(v);
        return String(v);
      };
      const lines = [];
      const walk = (v, indent) => {
        const pad = '  '.repeat(indent);
        if (Array.isArray(v)) {
          if (!v.length) { lines.push(`${pad}[]`); return; }
          v.forEach((x) => {
            if (x !== null && typeof x === 'object') {
              const before = lines.length;
              walk(x, indent + 1);
              lines.splice(before, 0, `${pad}-`);
            } else lines.push(`${pad}- ${scalar(x)}`);
          });
          return;
        }
        if (v !== null && typeof v === 'object') {
          const entries = Object.entries(v);
          if (!entries.length) { lines.push(`${pad}{}`); return; }
          for (const [k, x] of entries) {
            if (x !== null && typeof x === 'object') {
              lines.push(`${pad}${k}:`);
              walk(x, indent + 1);
            } else lines.push(`${pad}${k}: ${scalar(x)}`);
          }
          return;
        }
        lines.push(`${pad}${scalar(v)}`);
      };
      walk(data, 0);
      const body = lines.join('\n');
      return out(body, ctx.s('lines') + ': ' + lines.length, { name: 'data.yaml', kv: [[ctx.s('lines'), String(lines.length)]] });
    },
  }),

  'json-to-lines': textTool({
    input: { rows: 8, placeholder: '["a", "b", 3]' },
    strings: {
      label: F('Paste a JSON array', 'الصق مصفوفة JSON'),
      items: F('Items', 'العناصر'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needArray: F('Use a JSON array', 'استخدم مصفوفة JSON'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data)) throw new Error(ctx.s('needArray'));
      const body = data.map((x) => (x !== null && typeof x === 'object' ? JSON.stringify(x) : String(x))).join('\n');
      return out(body, ctx.s('items') + ': ' + data.length, { name: 'lines.txt', kv: [[ctx.s('items'), String(data.length)]] });
    },
  }),

  'json-to-query-string': textTool({
    input: { rows: 8, placeholder: '{"a": "x y", "b": ["p", "q"]}' },
    strings: {
      label: F('Paste a JSON object', 'الصق كائن JSON'),
      params: F('Parameters', 'المعاملات'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needObject: F('Use a JSON object', 'استخدم كائن JSON'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (data === null || typeof data !== 'object' || Array.isArray(data)) throw new Error(ctx.s('needObject'));
      const pairs = [];
      for (const [k, v] of Object.entries(data)) {
        const list = Array.isArray(v) ? v : [v];
        for (const item of list) pairs.push(`${encodeURIComponent(k)}=${encodeURIComponent(item === null ? '' : String(item))}`);
      }
      return out(pairs.join('&'), ctx.s('params') + ': ' + pairs.length, { name: 'query.txt', kv: [[ctx.s('params'), String(pairs.length)]] });
    },
  }),

  'json-to-tsv': textTool({
    input: { rows: 8, placeholder: '[{"a": 1, "b": "x"}]' },
    strings: {
      label: F('Paste a JSON array of objects', 'الصق مصفوفة كائنات JSON'),
      rows: F('Rows', 'الصفوف'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needArray: F('Use an array of objects', 'استخدم مصفوفة كائنات'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data) || !data.length || data.some((x) => x === null || typeof x !== 'object' || Array.isArray(x))) throw new Error(ctx.s('needArray'));
      const cols = [];
      data.forEach((row) => Object.keys(row).forEach((k) => { if (!cols.includes(k)) cols.push(k); }));
      const cell = (v) => (v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));
      const rows = [cols.join('\t'), ...data.map((row) => cols.map((c) => cell(row[c])).join('\t'))];
      return out(rows.join('\n'), ctx.s('rows') + ': ' + data.length, { name: 'data.tsv', kv: [[ctx.s('rows'), String(data.length)]] });
    },
  }),

  'json-to-ndjson': textTool({
    input: { rows: 8, placeholder: '[{"a": 1}, {"a": 2}]' },
    strings: {
      label: F('Paste a JSON array', 'الصق مصفوفة JSON'),
      rows: F('Rows', 'الصفوف'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needArray: F('Use a JSON array', 'استخدم مصفوفة JSON'),
    },
    run(text, o, ctx) {
      const data = parse(text, ctx);
      if (!Array.isArray(data)) throw new Error(ctx.s('needArray'));
      const body = data.map((x) => JSON.stringify(x)).join('\n');
      return out(body, ctx.s('rows') + ': ' + data.length, { name: 'data.ndjson', kv: [[ctx.s('rows'), String(data.length)]] });
    },
  }),
  'ndjson-to-json': textTool({
    input: { rows: 8, placeholder: '{"a":1}\n{"a":2}' },
    strings: {
      label: F('One JSON value per line', 'قيمة JSON في كل سطر'),
      rows: F('Rows', 'الصفوف'),
      bad: F('Line {n} is not valid JSON', 'السطر {n} ليس JSON صالحاً'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    run(text, o, ctx) {
      const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) throw new Error(ctx.s('empty'));
      const list = lines.map((l, i) => {
        try { return JSON.parse(l); } catch { throw new Error(ctx.s('bad', { n: i + 1 })); }
      });
      const body = JSON.stringify(list, null, 2);
      return out(body, ctx.s('rows') + ': ' + list.length, { name: 'data.json', kv: [[ctx.s('rows'), String(list.length)]] });
    },
  }),
  'query-string-to-json': textTool({
    input: { rows: 4, placeholder: 'a=1&b=2&b=3' },
    strings: {
      label: F('Paste a query string', 'الصق سلسلة استعلام'),
      params: F('Parameters', 'المعاملات'),
      empty: F('No parameters found', 'لم أجد معاملات'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim().replace(/^\?/, '');
      if (!raw) throw new Error(ctx.s('empty'));
      const out2 = {};
      for (const pair of raw.split('&').filter(Boolean)) {
        const i = pair.indexOf('=');
        const k = decodeURIComponent((i < 0 ? pair : pair.slice(0, i)).replace(/\+/g, ' '));
        const v = i < 0 ? '' : decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
        if (out2[k] === undefined) out2[k] = v;
        else if (Array.isArray(out2[k])) out2[k].push(v);
        else out2[k] = [out2[k], v];
      }
      const body = JSON.stringify(out2, null, 2);
      return out(body, ctx.s('params') + ': ' + Object.keys(out2).length, { name: 'params.json', kv: [[ctx.s('params'), String(Object.keys(out2).length)]] });
    },
  }),
  'tsv-to-json': textTool({
    input: { rows: 8, placeholder: 'a\tb\n1\tx' },
    strings: {
      label: F('Paste TSV with a header row', 'الصق TSV مع صف عناوين'),
      rows: F('Rows', 'الصفوف'),
      numbers: F('Read numbers as numbers', 'اقرأ الأرقام كأرقام'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'numbers', type: 'checkbox', value: true, label: F('Read numbers as numbers', 'اقرأ الأرقام كأرقام') }],
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).filter((l) => l.trim() !== '').map((l) => l.split('\t'));
      if (rows.length < 2) throw new Error(ctx.s('empty'));
      const head = rows[0].map((h) => h.trim());
      const list = rows.slice(1).map((r) => {
        const obj = {};
        head.forEach((k, i) => {
          const raw = (r[i] ?? '').trim();
          obj[k] = o.numbers && /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
        });
        return obj;
      });
      const body = JSON.stringify(list, null, 2);
      return out(body, ctx.s('rows') + ': ' + list.length, { name: 'data.json', kv: [[ctx.s('rows'), String(list.length)]] });
    },
  }),

  'yaml-to-json': textTool({
    input: { rows: 10, placeholder: 'name: x\nlist:\n  - 1\n  - 2' },
    strings: {
      label: F('Paste YAML', 'الصق YAML'),
      keys: F('Top-level keys', 'المفاتيح العليا'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
      bad: F('That YAML could not be read', 'لم أستطع قراءة هذا الـ YAML'),
    },
    run(text, o, ctx) {
      const raw = String(text).split(/\r?\n/);
      const lines = [];
      for (const line of raw) {
        if (!line.trim() || line.trim().startsWith('#')) continue;
        lines.push({ indent: line.match(/^ */)[0].length, text: line.trim() });
      }
      if (!lines.length) throw new Error(ctx.s('empty'));
      const scalar = (v) => {
        const t = v.trim();
        if (t === 'true') return true;
        if (t === 'false') return false;
        if (t === 'null' || t === '~' || t === '') return null;
        if (/^-?\d+$/.test(t)) return Number(t);
        if (/^-?\d*\.\d+$/.test(t)) return Number(t);
        if (/^"(.*)"$/.test(t)) return t.slice(1, -1);
        if (/^'(.*)'$/.test(t)) return t.slice(1, -1);
        return t;
      };
      let at = 0;
      const parseBlock = (indent) => {
        if (at >= lines.length) return null;
        if (lines[at].text.startsWith('- ')) {
          const list = [];
          while (at < lines.length && lines[at].indent === indent && lines[at].text.startsWith('- ')) {
            const rest = lines[at].text.slice(2).trim();
            const childIndent = indent + 2;
            at++;
            if (!rest) {
              list.push(parseBlock(childIndent));
            } else if (/^[^:]+:(\s|$)/.test(rest)) {
              const obj = {};
              const i = rest.indexOf(':');
              const key = rest.slice(0, i).trim();
              const value = rest.slice(i + 1).trim();
              obj[key] = value === '' ? parseBlock(childIndent) : scalar(value);
              while (at < lines.length && lines[at].indent > indent) {
                const line = lines[at];
                const j = line.text.indexOf(':');
                if (j < 0) break;
                const k = line.text.slice(0, j).trim();
                const v = line.text.slice(j + 1).trim();
                at++;
                obj[k] = v === '' ? parseBlock(line.indent + 2) : scalar(v);
              }
              list.push(obj);
            } else {
              list.push(scalar(rest));
            }
          }
          return list;
        }
        const obj = {};
        while (at < lines.length && lines[at].indent === indent) {
          const line = lines[at];
          const i = line.text.indexOf(':');
          if (i < 0) throw new Error(ctx.s('bad'));
          const key = line.text.slice(0, i).trim();
          const value = line.text.slice(i + 1).trim();
          at++;
          obj[key] = value === '' ? parseBlock(indent + 2) : scalar(value);
        }
        return obj;
      };
      const data = parseBlock(lines[0].indent);
      const body = JSON.stringify(data, null, 2);
      return out(body, ctx.s('keys') + ': ' + (data && typeof data === 'object' ? Object.keys(data).length : 0), { name: 'data.json', kv: [[ctx.s('keys'), String(data && typeof data === 'object' ? Object.keys(data).length : 0)]] });
    },
  }),
};

export default tools;
