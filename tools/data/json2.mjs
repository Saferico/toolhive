/* tools/data/json2.mjs — JSON against the formats around it.
 *
 * TSV, NDJSON, query strings and YAML, in both directions, plus the two
 * structural helpers people need on a real payload: flatten/unflatten and the
 * list of keys or leaf values with their paths.
 *
 * The YAML reader is deliberately a subset: block maps, block lists, scalars,
 * quoted strings and comments. Flow style ({a: 1}), anchors and multi-line
 * scalars are refused rather than guessed at, and the page says so.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const enc = new TextEncoder();
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const S = {
  run: F('Convert', 'حوّل'),
  done: F('Converted', 'تم التحويل'),
  bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
  keys: F('Keys', 'المفاتيح'),
  rows: F('Rows', 'الصفوف'),
  bytes: F('Output size', 'حجم الناتج'),
  numbers: F('Read numbers as numbers, not text', 'اقرأ الأرقام كأرقام لا كنصوص'),
  keepEmpty: F('Keep empty strings and empty objects', 'احتفظ بالنصوص الفارغة والكائنات الفارغة'),
};

function parseJson(text, ctx) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(ctx.s('bad'));
  }
}

const pretty = (v) => JSON.stringify(v, null, 2);

const out = (ctx, text, kv, name) => ({
  text,
  note: ctx.s('done'),
  downloads: [{ blob: blobFromText(text.endsWith('\n') ? text : text + '\n', 'text/plain;charset=utf-8'), name }],
  kv,
});

function tool({ label, placeholder, options, run, rows = 8 }) {
  return {
    strings: { ...S, label },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows, placeholder, dir: 'ltr' },
        action: ctx.s('run'),
        options,
        run: (text, o) => run(text, o, ctx),
      });
    },
  };
}

/* ------------------------------------------------------------------- paths */
function walk(value, path, visit) {
  visit(path, value);
  if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, `${path}[${i}]`, visit));
  } else if (isObj(value)) {
    for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k, visit);
  }
}

function flatten(value, prefix = '', into = {}) {
  if (Array.isArray(value)) {
    value.forEach((v, i) => flatten(v, prefix ? `${prefix}.${i}` : String(i), into));
  } else if (isObj(value)) {
    for (const [k, v] of Object.entries(value)) flatten(v, prefix ? `${prefix}.${k}` : k, into);
  } else {
    into[prefix] = value;
  }
  return into;
}

function unflatten(flat) {
  const root = {};
  for (const [path, value] of Object.entries(flat)) {
    const parts = path.split('.');
    let at = root;
    parts.forEach((part, i) => {
      const last = i === parts.length - 1;
      if (last) {
        at[part] = value;
        return;
      }
      const nextIsIndex = /^\d+$/.test(parts[i + 1]);
      if (at[part] === undefined) at[part] = nextIsIndex ? [] : {};
      at = at[part];
    });
  }
  return root;
}

/* -------------------------------------------------------------------- YAML */
const YAML_SAFE = /^[A-Za-z0-9_./-]+$/;

function scalarYaml(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  const s = String(v);
  if (s === '') return "''";
  if (YAML_SAFE.test(s) && !/^(true|false|null|yes|no|on|off|~|-?\d)/i.test(s)) return s;
  return JSON.stringify(s);
}

function toYaml(value, indent = 0) {
  const pad = '  '.repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return `${pad}[]`;
    return value.map((v) => {
      if (Array.isArray(v) || isObj(v)) {
        const body = toYaml(v, indent + 1);
        return `${pad}-\n${body}`;
      }
      return `${pad}- ${scalarYaml(v)}`;
    }).join('\n');
  }
  if (isObj(value)) {
    const keys = Object.keys(value);
    if (!keys.length) return `${pad}{}`;
    return keys.map((k) => {
      const v = value[k];
      if (Array.isArray(v) || isObj(v)) return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      return `${pad}${k}: ${scalarYaml(v)}`;
    }).join('\n');
  }
  return `${pad}${scalarYaml(value)}`;
}

function yamlScalar(raw) {
  const s = raw.trim();
  if (s === '' || s === '~' || s === 'null') return null;
  if (s === 'true' || s === 'yes' || s === 'on') return true;
  if (s === 'false' || s === 'no' || s === 'off') return false;
  if (/^-?\d+$/.test(s)) return Number(s);
  if (/^-?\d*\.\d+$/.test(s)) return Number(s);
  if (/^"(.*)"$/.test(s)) return JSON.parse(s);
  if (/^'(.*)'$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
  if (/^\[.*\]$/.test(s) || /^\{.*\}$/.test(s)) throw new Error('flow');
  return s;
}

function fromYaml(text) {
  const raw = text.split(/\r?\n/).filter((l) => l.trim() && !/^\s*#/.test(l));
  if (!raw.length) throw new Error('empty');
  const lines = [];
  for (const l of raw) {
    const m = l.match(/^(\s*)-(?:\s+(.*))?$/);
    if (m && m[2] && /:(\s|$)/.test(m[2])) {
      lines.push(`${m[1]}-`);
      lines.push(`${m[1]}  ${m[2]}`);
    } else if (m && m[2] === undefined) {
      lines.push(`${m[1]}-`);
    } else if (m && m[2]) {
      lines.push(`${m[1]}- ${m[2]}`);
    } else {
      lines.push(l);
    }
  }
  let i = 0;
  const indentOf = (l) => l.match(/^ */)[0].length;
  function parseBlock(indent) {
    if (i >= lines.length) return null;
    const head = lines[i].trim();
    if (head === '-' || head.startsWith('- ')) {
      const arr = [];
      while (i < lines.length && indentOf(lines[i]) === indent && (lines[i].trim() === '-' || lines[i].trim().startsWith('- '))) {
        const t = lines[i].trim();
        i++;
        if (t === '-') {
          if (i < lines.length && indentOf(lines[i]) > indent) arr.push(parseBlock(indentOf(lines[i])));
          else arr.push(null);
        } else {
          arr.push(yamlScalar(t.slice(2)));
        }
      }
      return arr;
    }
    const obj = {};
    while (i < lines.length && indentOf(lines[i]) === indent) {
      const line = lines[i].trim();
      const idx = line.indexOf(':');
      if (idx <= 0) throw new Error('bad');
      const key = line.slice(0, idx).trim().replace(/^["']|["']$/g, '');
      const rest = line.slice(idx + 1).trim();
      i++;
      if (rest === '') {
        if (i < lines.length && indentOf(lines[i]) > indent) obj[key] = parseBlock(indentOf(lines[i]));
        else obj[key] = null;
      } else {
        obj[key] = yamlScalar(rest);
      }
    }
    return obj;
  }
  const value = parseBlock(indentOf(lines[0]));
  if (i < lines.length) throw new Error('bad');
  return value;
}

/* ------------------------------------------------------------------- tools */
const tools = {
  'json-to-tsv': tool({
    label: F('A JSON array of objects', 'مصفوفة JSON من الكائنات'),
    placeholder: '[{"a":1,"b":"x"}]',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      if (!Array.isArray(data) || !data.every(isObj)) throw new Error(ctx.s('bad'));
      const headers = [];
      for (const row of data) for (const k of Object.keys(row)) if (!headers.includes(k)) headers.push(k);
      const cell = (v) => (v === null || v === undefined ? '' : String(typeof v === 'object' ? JSON.stringify(v) : v).replace(/[\t\r\n]+/g, ' '));
      const lines = [headers.join('\t'), ...data.map((row) => headers.map((h) => cell(row[h])).join('\t'))];
      const body = lines.join('\n');
      return out(ctx, body, [[ctx.s('rows'), String(data.length)], [ctx.s('keys'), String(headers.length)]], 'data.tsv');
    },
  }),
  'tsv-to-json': tool({
    label: F('Tab-separated rows, the first one a header', 'صفوف مفصولة بعلامة جدولة، أولها عنوان'),
    placeholder: 'a\tb\n1\tx',
    options: [{ name: 'numbers', type: 'checkbox', value: true, label: F('Read numbers as numbers', 'اقرأ الأرقام كأرقام') }],
    run: (text, o, ctx) => {
      const rows = String(text).replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
      if (rows.length < 2) throw new Error(ctx.s('bad'));
      const headers = rows[0].split('\t').map((h) => h.trim());
      const data = rows.slice(1).map((line) => {
        const cells = line.split('\t');
        const row = {};
        headers.forEach((h, i) => {
          const raw = (cells[i] ?? '').trim();
          row[h] = o.numbers && raw !== '' && /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
        });
        return row;
      });
      return out(ctx, pretty(data), [[ctx.s('rows'), String(data.length)], [ctx.s('keys'), String(headers.length)]], 'data.json');
    },
  }),
  'json-to-ndjson': tool({
    label: F('A JSON array', 'مصفوفة JSON'),
    placeholder: '[{"a":1},{"a":2}]',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      if (!Array.isArray(data)) throw new Error(ctx.s('bad'));
      const body = data.map((row) => JSON.stringify(row)).join('\n');
      return out(ctx, body, [[ctx.s('rows'), String(data.length)]], 'data.ndjson');
    },
  }),
  'ndjson-to-json': tool({
    label: F('One JSON value per line', 'قيمة JSON في كل سطر'),
    placeholder: '{"a":1}\n{"a":2}',
    run: (text, o, ctx) => {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((line, i) => {
        try { return JSON.parse(line); } catch { throw new Error(`${ctx.s('bad')} (line ${i + 1})`); }
      });
      if (!rows.length) throw new Error(ctx.s('bad'));
      return out(ctx, pretty(rows), [[ctx.s('rows'), String(rows.length)]], 'data.json');
    },
  }),
  'json-keys': tool({
    label: F('Any JSON', 'أي JSON'),
    placeholder: '{"a":{"b":1},"c":[1,2]}',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      const paths = [];
      walk(data, '', (p) => { if (p) paths.push(p); });
      return out(ctx, paths.join('\n'), [[ctx.s('keys'), String(paths.length)]], 'keys.txt');
    },
  }),
  'json-values': tool({
    label: F('Any JSON', 'أي JSON'),
    placeholder: '{"a":1,"b":{"c":"x"}}',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      const lines = [];
      walk(data, '', (p, v) => {
        if (p && !isObj(v) && !Array.isArray(v)) lines.push(`${p} = ${JSON.stringify(v)}`);
      });
      return out(ctx, lines.join('\n'), [[ctx.s('keys'), String(lines.length)]], 'values.txt');
    },
  }),
  'json-flatten': tool({
    label: F('Nested JSON', 'JSON متداخل'),
    placeholder: '{"a":{"b":1},"c":[1,2]}',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      if (!isObj(data) && !Array.isArray(data)) throw new Error(ctx.s('bad'));
      const flat = flatten(data);
      return out(ctx, pretty(flat), [[ctx.s('keys'), String(Object.keys(flat).length)]], 'flat.json');
    },
  }),
  'json-unflatten': tool({
    label: F('Flat JSON with dotted paths', 'JSON مسطح بمسارات منقّطة'),
    placeholder: '{"a.b":1,"c.0":1}',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      if (!isObj(data)) throw new Error(ctx.s('bad'));
      return out(ctx, pretty(unflatten(data)), [[ctx.s('keys'), String(Object.keys(data).length)]], 'nested.json');
    },
  }),
  'json-to-yaml': tool({
    label: F('Any JSON', 'أي JSON'),
    placeholder: '{"name":"x","list":[1,2]}',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      const body = toYaml(data);
      return out(ctx, body, [[ctx.s('bytes'), String(enc.encode(body).length)]], 'data.yaml');
    },
  }),
  'yaml-to-json': tool({
    label: F('Block-style YAML', 'YAML بنمط الكتل'),
    placeholder: 'name: x\nlist:\n  - 1\n  - 2',
    run: (text, o, ctx) => {
      let data;
      try {
        data = fromYaml(String(text));
      } catch {
        throw new Error(ctx.lang === 'ar' ? 'هذا YAML لا يمكن قراءته: المدعوم هو الخرائط والقوائم والقيم البسيطة فقط' : 'This YAML could not be read: only block maps, lists and plain scalars are supported');
      }
      return out(ctx, pretty(data), [[ctx.s('keys'), String(isObj(data) ? Object.keys(data).length : Array.isArray(data) ? data.length : 1)]], 'data.json');
    },
  }),
  'json-remove-nulls': tool({
    label: F('Any JSON', 'أي JSON'),
    placeholder: '{"a":null,"b":1,"c":""}',
    options: [{ name: 'keepEmpty', type: 'checkbox', value: false, label: F('Keep empty strings and empty objects', 'احتفظ بالنصوص الفارغة والكائنات الفارغة') }],
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      // null always goes; the option only decides whether empty strings,
      // empty arrays and empty objects survive.
      const keep = (p) => p !== null && (o.keepEmpty || (p !== '' && !(Array.isArray(p) && !p.length) && !(isObj(p) && !Object.keys(p).length)));
      const prune = (v) => {
        if (Array.isArray(v)) return v.map(prune).filter(keep);
        if (isObj(v)) {
          const o2 = {};
          for (const [k, val] of Object.entries(v)) {
            const p = prune(val);
            if (keep(p)) o2[k] = p;
          }
          return o2;
        }
        return v;
      };
      return out(ctx, pretty(prune(data)), [], 'clean.json');
    },
  }),
  'json-to-lines': tool({
    label: F('A JSON array', 'مصفوفة JSON'),
    placeholder: '["a","b",3]',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      if (!Array.isArray(data)) throw new Error(ctx.s('bad'));
      const body = data.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n');
      return out(ctx, body, [[ctx.s('rows'), String(data.length)]], 'lines.txt');
    },
  }),
  'json-to-query-string': tool({
    label: F('A JSON object', 'كائن JSON'),
    placeholder: '{"a":"x y","b":"1"}',
    run: (text, o, ctx) => {
      const data = parseJson(text, ctx);
      if (!isObj(data)) throw new Error(ctx.s('bad'));
      const parts = [];
      for (const [k, v] of Object.entries(data)) {
        const vals = Array.isArray(v) ? v : [v];
        for (const item of vals) {
          parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(item === null ? '' : typeof item === 'object' ? JSON.stringify(item) : String(item))}`);
        }
      }
      const body = parts.join('&');
      return out(ctx, body, [[ctx.s('keys'), String(Object.keys(data).length)]], 'query.txt');
    },
  }),
  'query-string-to-json': tool({
    label: F('A query string', 'سلسلة استعلام'),
    placeholder: 'a=1&b=2&b=3',
    run: (text, o, ctx) => {
      const raw = String(text).trim().replace(/^[^?]*\?/, '');
      if (!raw) throw new Error(ctx.s('bad'));
      const params = new URLSearchParams(raw);
      const obj = {};
      for (const key of new Set(params.keys())) {
        const all = params.getAll(key);
        obj[key] = all.length > 1 ? all : all[0];
      }
      return out(ctx, pretty(obj), [[ctx.s('keys'), String(Object.keys(obj).length)]], 'query.json');
    },
  }),
};

export { tools };
export default tools;
