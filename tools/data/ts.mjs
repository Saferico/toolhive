/* tools/data/ts.mjs — TypeScript interfaces from a JSON sample. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const cap = (s) => String(s).replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : '')).replace(/^(.)/, (c) => c.toUpperCase());

export function toInterfaces(data, rootName = 'Root') {
  const out = [];
  const seen = new Map();

  const typeOf = (value, name) => {
    if (value === null) return 'null';
    if (Array.isArray(value)) {
      if (!value.length) return 'unknown[]';
      const inner = [...new Set(value.map((v) => typeOf(v, name)))];
      return `${inner.length === 1 ? inner[0] : `(${inner.join(' | ')})`}[]`;
    }
    if (typeof value === 'object') return interfaceFor(value, name);
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    return 'string';
  };

  const interfaceFor = (obj, name) => {
    const keys = Object.keys(obj);
    const nameKey = `${name}:${keys.join(',')}`;
    if (seen.has(nameKey)) return seen.get(nameKey);
    const ifaceName = cap(name) || 'Item';
    seen.set(nameKey, ifaceName);
    const lines = [`export interface ${ifaceName} {`];
    for (const key of keys) {
      const safe = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
      lines.push(`  ${safe}: ${typeOf(obj[key], key)};`);
    }
    lines.push('}');
    out.push(lines.join('\n'));
    return ifaceName;
  };

  interfaceFor(data, rootName);
  return out.join('\n\n');
}

export const tools = {
  'json-to-typescript': {
    strings: {
      label: F('Paste a JSON object or array', 'الصق كائن JSON أو مصفوفة'),
      run: F('Write the types', 'اكتب الأنواع'),
      done: F('{n} interfaces', '{n} واجهة'),
      badJson: F('That is not valid JSON', 'هذا JSON غير صالح'),
      badRoot: F('Paste an object or an array of objects', 'الصق كائناً أو مصفوفة من الكائنات'),
      root: F('Root interface name', 'اسم الواجهة الجذرية'),
      interfaces: F('Interfaces', 'الواجهات'),
      fields: F('Fields', 'الحقول'),
      lines: F('Lines', 'الأسطر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '{"id": 1, "name": "Ada", "meta": {"ok": true}}', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'root', type: 'text', value: 'Root', label: ctx.s('root') }],
        run: (text, o) => {
          let data;
          try { data = JSON.parse(text); } catch { throw new Error(ctx.s('badJson')); }
          if (Array.isArray(data)) {
            if (!data.length || typeof data[0] !== 'object' || data[0] === null) throw new Error(ctx.s('badRoot'));
            const merged = {};
            for (const item of data) for (const [k, v] of Object.entries(item || {})) if (!(k in merged)) merged[k] = v;
            data = merged;
          }
          if (!data || typeof data !== 'object') throw new Error(ctx.s('badRoot'));
          const body = toInterfaces(data, String(o.root || 'Root').replace(/[^\w$]/g, '') || 'Root');
          return {
            text: body,
            note: ctx.s('done', { n: (body.match(/export interface/g) || []).length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/typescript;charset=utf-8'), name: 'types.ts' }],
            kv: [
              [ctx.s('interfaces'), String((body.match(/export interface/g) || []).length)],
              [ctx.s('fields'), String((body.match(/^ {2}\S/gm) || []).length)],
              [ctx.s('lines'), String(body.split('\n').length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
