/* tools/data/jsonpath.mjs — pull values out of JSON with a path. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function query(data, path) {
  const p = String(path).trim();
  if (!p.startsWith('$')) throw new Error('BAD_PATH');
  const rest = p.slice(1);
  let nodes = [data];
  const re = /\.\.([A-Za-z0-9_$-]+)|\.([A-Za-z0-9_$-]+)|\[(\d+|\*)\]|\[['"]([^'"]+)['"]\]/g;
  let m, at = 0;
  while ((m = re.exec(rest))) {
    if (m.index !== at) throw new Error('BAD_PATH');
    at = re.lastIndex;
    if (m[1]) {
      const key = m[1];
      const out = [];
      const walk = (v) => {
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') {
          for (const [k, val] of Object.entries(v)) {
            if (k === key) out.push(val);
            walk(val);
          }
        }
      };
      nodes.forEach(walk);
      nodes = out;
    } else if (m[2]) {
      const key = m[2];
      nodes = nodes.flatMap((v) => (v && typeof v === 'object' && !Array.isArray(v) && key in v ? [v[key]] : []));
    } else if (m[3] !== undefined) {
      if (m[3] === '*') nodes = nodes.flatMap((v) => (Array.isArray(v) ? v : []));
      else {
        const idx = Number(m[3]);
        nodes = nodes.flatMap((v) => (Array.isArray(v) && v[idx] !== undefined ? [v[idx]] : []));
      }
    } else if (m[4] !== undefined) {
      const key = m[4];
      nodes = nodes.flatMap((v) => (v && typeof v === 'object' && key in v ? [v[key]] : []));
    }
  }
  if (at !== rest.length) throw new Error('BAD_PATH');
  return nodes;
}

export const tools = {
  'jsonpath-query': {
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      run: F('Query it', 'استعلم'),
      done: F('{n} matches', '{n} نتيجة'),
      badJson: F('That is not valid JSON', 'هذا JSON غير صالح'),
      badPath: F('Use a path starting with $, like $.items[*].name or $..id', 'استخدم مساراً يبدأ بـ $ مثل $.items[*].name أو $..id'),
      path: F('Path', 'المسار'),
      matches: F('Matches', 'النتائج'),
      first: F('First match', 'أول نتيجة'),
      types: F('Types', 'الأنواع'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '{"items":[{"name":"a"},{"name":"b"}]}', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'path', type: 'text', value: '$.items[*].name', label: ctx.s('path') }],
        run: (text, o) => {
          let data;
          try { data = JSON.parse(text); } catch { throw new Error(ctx.s('badJson')); }
          let found;
          try { found = query(data, o.path || '$'); } catch { throw new Error(ctx.s('badPath')); }
          const body = JSON.stringify(found, null, 2);
          const kinds = [...new Set(found.map((v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v)))];
          return {
            text: body,
            note: ctx.s('done', { n: found.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'application/json;charset=utf-8'), name: 'matches.json' }],
            kv: [
              [ctx.s('matches'), String(found.length)],
              [ctx.s('first'), found.length ? JSON.stringify(found[0]) : '—'],
              [ctx.s('types'), kinds.join(', ') || '—'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
