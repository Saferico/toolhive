/* tools/dev/config.mjs — .env, .ini and JSON config files, both ways. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const unquote = (raw) => {
  const v = raw.trim();
  if ((v.startsWith('"') && v.endsWith('"') && v.length > 1)) {
    return v.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"');
  }
  if (v.startsWith("'") && v.endsWith("'") && v.length > 1) return v.slice(1, -1);
  return v;
};

const needsQuote = (v) => /[\s"'#=\\]/.test(v) || v === '';
const quote = (v) => (needsQuote(String(v)) ? `"${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"` : String(v));

export function parseEnv(text) {
  const out = {};
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const body = line.replace(/^export\s+/, '');
    const eq = body.indexOf('=');
    if (eq < 1) continue;
    const key = body.slice(0, eq).trim();
    out[key] = unquote(body.slice(eq + 1));
  }
  return out;
}

export function toEnv(obj, sep = '__') {
  const rows = [];
  const walk = (o, prefix) => {
    for (const [k, v] of Object.entries(o)) {
      const key = prefix ? `${prefix}${sep}${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, key);
      else if (Array.isArray(v)) rows.push([key, quote(v.join(','))]);
      else if (v === null) rows.push([key, '']);
      else rows.push([key, quote(v)]);
    }
  };
  walk(obj, '');
  return rows.map(([k, v]) => `${k}=${v}`).join('\n');
}

export function parseIni(text) {
  const out = {};
  let section = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;
    const head = line.match(/^\[(.+)\]$/);
    if (head) { section = head[1].trim(); out[section] = out[section] || {}; continue; }
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    const val = unquote(line.slice(eq + 1));
    if (section) out[section][key] = val;
    else out[key] = val;
  }
  return out;
}

export function toIni(obj) {
  const flat = [], sections = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) sections.push([k, v]);
    else flat.push(`${k}=${v}`);
  }
  const chunks = [];
  if (flat.length) chunks.push(flat.join('\n'));
  for (const [name, body] of sections) {
    const lines = Object.entries(body).map(([k, v]) => `${k}=${v === null ? '' : v}`);
    chunks.push(`[${name}]\n${lines.join('\n')}`);
  }
  return chunks.join('\n\n');
}

function jsonTool({ id, strings, toJson, fromJson, parseOne, emit, name, kvKeys }) {
  return {
    [id]: {
      strings,
      mount(root, ctx) {
        return mountTextTool(root, ctx, {
          input: { label: ctx.s('label'), rows: 8, placeholder: strings.sample[ctx.lang] || strings.sample.en, dir: 'ltr' },
          action: ctx.s('run'),
          run: (text) => {
            if (!text.trim()) throw new Error(ctx.s('empty'));
            let body, keys;
            if (toJson) {
              const obj = parseOne(text);
              keys = Object.keys(obj).length;
              body = JSON.stringify(obj, null, 2);
            } else {
              let obj;
              try { obj = JSON.parse(text); } catch { throw new Error(ctx.s('badJson')); }
              if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error(ctx.s('badJson'));
              body = emit(obj);
              keys = Object.keys(obj).length;
            }
            return {
              text: body,
              note: ctx.s('done', { n: keys }),
              downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name }],
              kv: [
                [ctx.s('keys'), String(keys)],
                [ctx.s('lines'), String(body.split('\n').length)],
              ],
            };
          },
        });
      },
    },
  };
}

export const tools = {
  ...jsonTool({
    id: 'env-to-json', toJson: true, name: 'env.json',
    parseOne: parseEnv,
    strings: {
      label: F('Your .env file', 'ملف .env'),
      run: F('Convert to JSON', 'حوّل إلى JSON'),
      done: F('{n} keys', '{n} مفتاحاً'),
      empty: F('Paste a .env file first', 'الصق ملف .env أولاً'),
      badJson: F('That is not a JSON object', 'هذا ليس كائن JSON'),
      keys: F('Keys', 'المفاتيح'),
      lines: F('Lines', 'الأسطر'),
      sample: F('DATABASE_URL=postgres://localhost/app\nDEBUG=true\nAPI_KEY="abc 123"', 'DATABASE_URL=postgres://localhost/app\nDEBUG=true\nAPI_KEY="abc 123"'),
    },
  }),
  ...jsonTool({
    id: 'json-to-env', toJson: false, name: 'config.env',
    emit: (o) => toEnv(o),
    strings: {
      label: F('A JSON object', 'كائن JSON'),
      run: F('Convert to .env', 'حوّل إلى .env'),
      done: F('{n} keys', '{n} مفتاحاً'),
      empty: F('Paste a JSON object first', 'الصق كائن JSON أولاً'),
      badJson: F('That is not a JSON object', 'هذا ليس كائن JSON'),
      keys: F('Keys', 'المفاتيح'),
      lines: F('Lines', 'الأسطر'),
      sample: F('{"DEBUG": true, "API_KEY": "abc 123"}', '{"DEBUG": true, "API_KEY": "abc 123"}'),
    },
  }),
  ...jsonTool({
    id: 'ini-to-json', toJson: true, name: 'ini.json',
    parseOne: parseIni,
    strings: {
      label: F('Your .ini file', 'ملف .ini'),
      run: F('Convert to JSON', 'حوّل إلى JSON'),
      done: F('{n} top-level keys', '{n} مفتاحاً رئيسياً'),
      empty: F('Paste an .ini file first', 'الصق ملف .ini أولاً'),
      badJson: F('That is not a JSON object', 'هذا ليس كائن JSON'),
      keys: F('Keys', 'المفاتيح'),
      lines: F('Lines', 'الأسطر'),
      sample: F('[server]\nhost = 127.0.0.1\nport = 8080', '[server]\nhost = 127.0.0.1\nport = 8080'),
    },
  }),
  ...jsonTool({
    id: 'json-to-ini', toJson: false, name: 'config.ini',
    emit: (o) => toIni(o),
    strings: {
      label: F('A JSON object', 'كائن JSON'),
      run: F('Convert to .ini', 'حوّل إلى .ini'),
      done: F('{n} top-level keys', '{n} مفتاحاً رئيسياً'),
      empty: F('Paste a JSON object first', 'الصق كائن JSON أولاً'),
      badJson: F('That is not a JSON object', 'هذا ليس كائن JSON'),
      keys: F('Keys', 'المفاتيح'),
      lines: F('Lines', 'الأسطر'),
      sample: F('{"server": {"host": "127.0.0.1", "port": 8080}}', '{"server": {"host": "127.0.0.1", "port": 8080}}'),
    },
  }),
};

export default tools;
