/* tools/data/struct2.mjs — JSON into other languages' shapes, and small structural edits. */
import { textTool, out, F } from '../_kit.mjs';

const parseJson = (text, ctx) => {
  try { return JSON.parse(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const camel = (k) => String(k).replace(/[^A-Za-z0-9]+(.)?/g, (m, c) => (c ? c.toUpperCase() : '')).replace(/^[a-z]/, (c) => c.toUpperCase()) || 'Field';
const snake = (k) => String(k).replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase() || 'field';

function php(v, ind) {
  const pad = '    '.repeat(ind);
  if (v === null) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return `'${esc(v)}'`;
  if (Array.isArray(v)) {
    if (!v.length) return '[]';
    return `[\n${v.map((x) => `${pad}    ${php(x, ind + 1)},`).join('\n')}\n${pad}]`;
  }
  const keys = Object.keys(v);
  if (!keys.length) return '[]';
  return `[\n${keys.map((k) => `${pad}    '${esc(k)}' => ${php(v[k], ind + 1)},`).join('\n')}\n${pad}]`;
}

const goType = (v) => {
  if (v === null) return 'any';
  if (typeof v === 'string') return 'string';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float64';
  if (Array.isArray(v)) return v.length ? `[]${goType(v[0])}` : '[]any';
  return 'map[string]any';
};

const rustType = (v) => {
  if (v === null) return 'Option<String>';
  if (typeof v === 'string') return 'String';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'i64' : 'f64';
  if (Array.isArray(v)) return v.length ? `Vec<${rustType(v[0])}>` : 'Vec<serde_json::Value>';
  return 'serde_json::Value';
};

const pyType = (v) => {
  if (v === null) return 'Any';
  if (typeof v === 'string') return 'str';
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
  if (Array.isArray(v)) return v.length ? `List[${pyType(v[0])}]` : 'List[Any]';
  return 'Dict[str, Any]';
};

const fieldsOf = (data, ctx) => {
  if (!isObj(data)) throw new Error(ctx.s('needObject'));
  const keys = Object.keys(data);
  if (!keys.length) throw new Error(ctx.s('empty'));
  return keys;
};

export const tools = {
  'json-to-php-array': textTool({
    input: { rows: 10, placeholder: '{"name": "Ali", "age": 30, "tags": ["a", "b"]}' },
    strings: {
      label: F('Paste a JSON object or array', 'الصق كائن JSON أو مصفوفة'),
      name: F('Variable name', 'اسم المتغير'),
      keys: F('Keys', 'المفاتيح'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    options: [{ name: 'name', type: 'text', value: '$data', label: F('Variable name', 'اسم المتغير') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const name = String(o.name || '$data').trim() || '$data';
      const body = `${name} = ${php(data, 0)};`;
      const keys = isObj(data) ? Object.keys(data).length : Array.isArray(data) ? data.length : 1;
      return out(body, ctx.s('keys') + ': ' + keys, { name: 'array.php.txt', kv: [[ctx.s('keys'), String(keys)]] });
    },
  }),

  'json-to-go-struct': textTool({
    input: { rows: 10, placeholder: '{"name": "Ali", "age": 30, "tags": ["a"]}' },
    strings: {
      label: F('Paste a JSON object', 'الصق كائن JSON'),
      type: F('Struct name', 'اسم البنية'),
      fields: F('Fields', 'الحقول'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needObject: F('Use a JSON object with keys', 'استخدم كائن JSON بمفاتيح'),
      empty: F('The object is empty', 'الكائن فارغ'),
    },
    options: [{ name: 'type', type: 'text', value: 'Data', label: F('Struct name', 'اسم البنية') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const keys = fieldsOf(data, ctx);
      const name = camel(o.type || 'Data');
      const body = keys.map((k) => `\t${camel(k)} ${goType(data[k])} \`json:"${k}"\``).join('\n');
      const code = `type ${name} struct {\n${body}\n}`;
      return out(code, ctx.s('fields') + ': ' + keys.length, { name: `${snake(name)}.go.txt`, kv: [[ctx.s('fields'), String(keys.length)]] });
    },
  }),

  'json-to-rust-struct': textTool({
    input: { rows: 10, placeholder: '{"name": "Ali", "age": 30, "tags": ["a"]}' },
    strings: {
      label: F('Paste a JSON object', 'الصق كائن JSON'),
      type: F('Struct name', 'اسم البنية'),
      fields: F('Fields', 'الحقول'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needObject: F('Use a JSON object with keys', 'استخدم كائن JSON بمفاتيح'),
      empty: F('The object is empty', 'الكائن فارغ'),
    },
    options: [{ name: 'type', type: 'text', value: 'Data', label: F('Struct name', 'اسم البنية') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const keys = fieldsOf(data, ctx);
      const name = camel(o.type || 'Data');
      const lines = keys.map((k) => {
        const field = snake(k);
        const rename = field === k ? '' : `#[serde(rename = "${k}")]\n    `;
        return `    ${rename}pub ${field}: ${rustType(data[k])},`;
      });
      const code = `#[derive(Serialize, Deserialize, Debug)]\npub struct ${name} {\n${lines.join('\n')}\n}`;
      return out(code, ctx.s('fields') + ': ' + keys.length, { name: `${snake(name)}.rs.txt`, kv: [[ctx.s('fields'), String(keys.length)]] });
    },
  }),

  'json-to-python-dataclass': textTool({
    input: { rows: 10, placeholder: '{"name": "Ali", "age": 30, "tags": ["a"]}' },
    strings: {
      label: F('Paste a JSON object', 'الصق كائن JSON'),
      type: F('Class name', 'اسم الصنف'),
      fields: F('Fields', 'الحقول'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needObject: F('Use a JSON object with keys', 'استخدم كائن JSON بمفاتيح'),
      empty: F('The object is empty', 'الكائن فارغ'),
    },
    options: [{ name: 'type', type: 'text', value: 'Data', label: F('Class name', 'اسم الصنف') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const keys = fieldsOf(data, ctx);
      const name = camel(o.type || 'Data');
      const types = keys.map((k) => pyType(data[k]));
      const typing = ['Any', 'Dict', 'List'].filter((t) => types.some((x) => new RegExp(`\\b${t}\\b`).test(x)));
      const head = ['from dataclasses import dataclass'];
      if (typing.length) head.push(`from typing import ${typing.join(', ')}`);
      const body = keys.map((k, i) => `    ${snake(k)}: ${types[i]}`).join('\n');
      const code = `${head.join('\n')}\n\n@dataclass\nclass ${name}:\n${body}`;
      return out(code, ctx.s('fields') + ': ' + keys.length, { name: `${snake(name)}.py.txt`, kv: [[ctx.s('fields'), String(keys.length)]] });
    },
  }),

  'json-pointer-query': textTool({
    input: { rows: 10, placeholder: '{"users": [{"name": "Ali"}]}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      pointer: F('JSON pointer, e.g. /users/0/name', 'مؤشر JSON، مثل /users/0/name'),
      found: F('Value', 'القيمة'),
      type: F('Type', 'النوع'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      badPointer: F('A pointer starts with /', 'المؤشر يبدأ بـ /'),
      missing: F('Nothing at {p}', 'لا شيء عند {p}'),
    },
    options: [{ name: 'pointer', type: 'text', value: '/', label: F('JSON pointer, e.g. /users/0/name', 'مؤشر JSON، مثل /users/0/name') }],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const raw = String(o.pointer || '').trim();
      let cur = data;
      if (raw && raw !== '/') {
        if (!raw.startsWith('/')) throw new Error(ctx.s('badPointer'));
        for (const part of raw.slice(1).split('/')) {
          const p = part.replace(/~1/g, '/').replace(/~0/g, '~');
          if (Array.isArray(cur) && /^\d+$/.test(p) && Number(p) < cur.length) cur = cur[Number(p)];
          else if (isObj(cur) && Object.prototype.hasOwnProperty.call(cur, p)) cur = cur[p];
          else throw new Error(ctx.s('missing', { p }));
        }
      }
      const kind = cur === null ? 'null' : Array.isArray(cur) ? 'array' : typeof cur;
      return out(JSON.stringify(cur, null, 2), ctx.s('found'), { name: 'value.json', kv: [[ctx.s('type'), kind]] });
    },
  }),

  'json-merge-patch': textTool({
    input: { rows: 12, placeholder: '{"a": 1, "b": 2}\n---\n{"b": null, "c": 3}' },
    strings: {
      label: F('Target JSON, a line with ---, then the patch', 'JSON الهدف، سطر فيه ---، ثم التعديل'),
      keys: F('Keys now', 'المفاتيح الآن'),
      bad: F('Put two JSON documents with a line containing --- between them', 'ضع مستندي JSON بينهما سطر فيه ---'),
      badJson: F('One of the documents is not valid JSON', 'أحد المستندين ليس JSON صالحاً'),
      needObject: F('The target must be a JSON object', 'الهدف يجب أن يكون كائن JSON'),
    },
    run(text, o, ctx) {
      const parts = String(text).split(/^\s*---\s*$/m);
      if (parts.length < 2) throw new Error(ctx.s('bad'));
      let target, patch;
      try { target = JSON.parse(parts[0].trim()); patch = JSON.parse(parts.slice(1).join('---').trim()); } catch { throw new Error(ctx.s('badJson')); }
      if (!isObj(target)) throw new Error(ctx.s('needObject'));
      const merge = (t, p) => {
        if (!isObj(p)) return p;
        const base = isObj(t) ? { ...t } : {};
        for (const [k, v] of Object.entries(p)) {
          if (v === null) delete base[k];
          else base[k] = merge(base[k], v);
        }
        return base;
      };
      const merged = merge(target, patch);
      return out(JSON.stringify(merged, null, 2), ctx.s('keys') + ': ' + Object.keys(merged).length, { name: 'merged.json', kv: [[ctx.s('keys'), String(Object.keys(merged).length)]] });
    },
  }),

  'json-canonicalize': textTool({
    input: { rows: 10, placeholder: '{"b": 2, "a": 1}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      size: F('Characters', 'الأحرف'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
    },
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const canon = (v) => {
        if (Array.isArray(v)) return v.map(canon);
        if (isObj(v)) {
          const o2 = {};
          for (const k of Object.keys(v).sort()) o2[k] = canon(v[k]);
          return o2;
        }
        return v;
      };
      const body = JSON.stringify(canon(data));
      return out(body, ctx.s('size') + ': ' + body.length, { name: 'canonical.json', kv: [[ctx.s('size'), String(body.length)]] });
    },
  }),

  'json-mask-keys': textTool({
    input: { rows: 10, placeholder: '{"user": "ali", "password": "hunter2"}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      keys: F('Keys to mask, comma separated', 'المفاتيح المطلوب حجبها، مفصولة بفاصلة'),
      mask: F('Replacement', 'البديل'),
      masked: F('Values masked', 'القيم المحجوبة'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      noKeys: F('List at least one key to mask', 'اكتب مفتاحاً واحداً على الأقل'),
    },
    options: [
      { name: 'keys', type: 'text', value: 'password, token, secret, apiKey', label: F('Keys to mask', 'المفاتيح المطلوب حجبها') },
      { name: 'mask', type: 'text', value: '***', label: F('Replacement', 'البديل') },
    ],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const keys = String(o.keys || '').split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
      if (!keys.length) throw new Error(ctx.s('noKeys'));
      const mask = o.mask === undefined || o.mask === '' ? '***' : String(o.mask);
      let n = 0;
      const walk = (v) => {
        if (Array.isArray(v)) return v.map(walk);
        if (isObj(v)) {
          const o2 = {};
          for (const [k, val] of Object.entries(v)) {
            if (keys.includes(k.toLowerCase()) && val !== null) { o2[k] = mask; n++; }
            else o2[k] = walk(val);
          }
          return o2;
        }
        return v;
      };
      const body = JSON.stringify(walk(data), null, 2);
      return out(body, ctx.s('masked') + ': ' + n, { name: 'masked.json', kv: [[ctx.s('masked'), String(n)]] });
    },
  }),

  'json-object-to-array': textTool({
    input: { rows: 10, placeholder: '{"a": 1, "b": 2}' },
    strings: {
      label: F('Paste a JSON object', 'الصق كائن JSON'),
      keyName: F('Key field', 'حقل المفتاح'),
      valueName: F('Value field', 'حقل القيمة'),
      rows: F('Rows', 'الصفوف'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      needObject: F('Use a JSON object with keys', 'استخدم كائن JSON بمفاتيح'),
      empty: F('The object is empty', 'الكائن فارغ'),
    },
    options: [
      { name: 'keyName', type: 'text', value: 'key', label: F('Key field', 'حقل المفتاح') },
      { name: 'valueName', type: 'text', value: 'value', label: F('Value field', 'حقل القيمة') },
    ],
    run(text, o, ctx) {
      const data = parseJson(text, ctx);
      const keys = fieldsOf(data, ctx);
      const kn = String(o.keyName || 'key').trim() || 'key';
      const vn = String(o.valueName || 'value').trim() || 'value';
      const list = keys.map((k) => ({ [kn]: k, [vn]: data[k] }));
      return out(JSON.stringify(list, null, 2), ctx.s('rows') + ': ' + list.length, { name: 'array.json', kv: [[ctx.s('rows'), String(list.length)]] });
    },
  }),
};
