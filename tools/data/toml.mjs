/* tools/data/toml.mjs — TOML config files to and from JSON. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

function splitTop(s) {
  const out = [];
  let cur = '', depth = 0, q = null;
  for (const ch of s) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '[' || ch === '{') depth += 1;
    if (ch === ']' || ch === '}') depth -= 1;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function parseValue(v) {
  const t = v.trim();
  if (/^".*"$/.test(t)) return t.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"');
  if (/^'.*'$/.test(t)) return t.slice(1, -1);
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (/^\[/.test(t) && /\]$/.test(t)) return splitTop(t.slice(1, -1)).map(parseValue);
  if (/^\{/.test(t) && /\}$/.test(t)) {
    const obj = {};
    for (const pair of splitTop(t.slice(1, -1))) {
      const eq = pair.indexOf('=');
      if (eq < 1) continue;
      obj[pair.slice(0, eq).trim()] = parseValue(pair.slice(eq + 1));
    }
    return obj;
  }
  if (/^-?\d+$/.test(t)) return Number(t);
  if (/^-?\d*\.\d+$/.test(t)) return Number(t);
  return t;
}

export function parseToml(text) {
  const root = {};
  let cur = root;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const table = line.match(/^(\[\[?)([^\]]+)\]\]?$/);
    if (table) {
      const isArray = table[1] === '[[';
      const path = table[2].trim().split('.').map((s) => s.trim());
      let node = root;
      for (let i = 0; i < path.length; i++) {
        const key = path[i];
        const lastKey = i === path.length - 1;
        if (lastKey && isArray) {
          if (!Array.isArray(node[key])) node[key] = [];
          const obj = {};
          node[key].push(obj);
          node = obj;
        } else {
          if (Array.isArray(node[key])) node = node[key][node[key].length - 1];
          else {
            if (!node[key] || typeof node[key] !== 'object') node[key] = {};
            node = node[key];
          }
        }
      }
      cur = node;
      continue;
    }
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    cur[line.slice(0, eq).trim()] = parseValue(line.slice(eq + 1));
  }
  return root;
}

const quoteToml = (v) => `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;

function valueToml(v) {
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') return String(v);
  if (v === null || v === undefined) return '""';
  if (Array.isArray(v)) return `[${v.map(valueToml).join(', ')}]`;
  return quoteToml(v);
}

export function toToml(obj, prefix = '') {
  const scalars = [], tables = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) tables.push([k, v]);
    else scalars.push(`${k} = ${valueToml(v)}`);
  }
  const chunks = [];
  if (scalars.length) chunks.push(scalars.join('\n'));
  for (const [k, v] of tables) {
    const name = prefix ? `${prefix}.${k}` : k;
    chunks.push(`[${name}]\n${toToml(v, name)}`);
  }
  return chunks.join('\n\n');
}

export const tools = {
  'toml-to-json': {
    strings: {
      label: F('Paste a TOML file', 'الصق ملف TOML'),
      run: F('Convert to JSON', 'حوّل إلى JSON'),
      done: F('{n} top-level keys', '{n} مفتاحاً رئيسياً'),
      empty: F('Paste a TOML file first', 'الصق ملف TOML أولاً'),
      keys: F('Keys', 'المفاتيح'),
      tables: F('Tables', 'الجداول'),
      lines: F('Lines', 'الأسطر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'title = "Hi"\ncount = 3\n\n[owner]\nname = "Ada"', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const obj = parseToml(text);
          const body = JSON.stringify(obj, null, 2);
          return {
            text: body,
            note: ctx.s('done', { n: Object.keys(obj).length }),
            downloads: [{ blob: blobFromText(body + '\n', 'application/json;charset=utf-8'), name: 'config.json' }],
            kv: [
              [ctx.s('keys'), String(Object.keys(obj).length)],
              [ctx.s('tables'), String(Object.values(obj).filter((v) => v && typeof v === 'object' && !Array.isArray(v)).length)],
              [ctx.s('lines'), String(body.split('\n').length)],
            ],
          };
        },
      });
    },
  },
  'json-to-toml': {
    strings: {
      label: F('Paste a JSON object', 'الصق كائن JSON'),
      run: F('Convert to TOML', 'حوّل إلى TOML'),
      done: F('{n} top-level keys', '{n} مفتاحاً رئيسياً'),
      badJson: F('That is not a JSON object', 'هذا ليس كائن JSON'),
      empty: F('Paste a JSON object first', 'الصق كائن JSON أولاً'),
      keys: F('Keys', 'المفاتيح'),
      tables: F('Tables', 'الجداول'),
      lines: F('Lines', 'الأسطر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '{"title": "Hi", "count": 3, "owner": {"name": "Ada"}}', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          let obj;
          try { obj = JSON.parse(text); } catch { throw new Error(ctx.s('badJson')); }
          if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error(ctx.s('badJson'));
          const body = toToml(obj);
          return {
            text: body,
            note: ctx.s('done', { n: Object.keys(obj).length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'config.toml' }],
            kv: [
              [ctx.s('keys'), String(Object.keys(obj).length)],
              [ctx.s('tables'), String(Object.values(obj).filter((v) => v && typeof v === 'object' && !Array.isArray(v)).length)],
              [ctx.s('lines'), String(body.split('\n').length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
