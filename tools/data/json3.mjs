/* tools/data/json3.mjs — merge two JSON documents, diff them, or sort an array. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function splitPair(text) {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const idx = lines.findIndex((l) => l.trim() === '---');
  if (idx < 0) return null;
  return [lines.slice(0, idx).join('\n').trim(), lines.slice(idx + 1).join('\n').trim()];
}

export function deepMerge(a, b, arrays = 'replace') {
  if (Array.isArray(a) && Array.isArray(b)) return arrays === 'concat' ? [...a, ...b] : b;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = k in out ? deepMerge(out[k], v, arrays) : v;
    return out;
  }
  return b;
}

export function diffJson(a, b, path = '', out = []) {
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (isObj(a) && isObj(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    for (const k of keys) {
      const p = path ? `${path}.${k}` : k;
      if (!(k in a)) out.push(['+', p, b[k]]);
      else if (!(k in b)) out.push(['-', p, a[k]]);
      else diffJson(a[k], b[k], p, out);
    }
    return out;
  }
  if (JSON.stringify(a) !== JSON.stringify(b)) out.push(['~', path || '$', `${JSON.stringify(a)} -> ${JSON.stringify(b)}`]);
  return out;
}

const getPath = (obj, path) => String(path).split('.').filter(Boolean).reduce((v, k) => (v && typeof v === 'object' ? v[k] : undefined), obj);

export const tools = {
  'json-merge': {
    strings: {
      label: F('Two JSON documents, separated by a line with ---', 'مستند JSON اثنان يفصلهما سطر فيه ---'),
      run: F('Merge them', 'ادمجهما'),
      done: F('Merged {n} keys', 'دُمج {n} مفتاحاً'),
      bad: F('Put two JSON documents with a line containing --- between them', 'ضع مستندي JSON بينهما سطر فيه ---'),
      badJson: F('One of the documents is not valid JSON', 'أحد المستندين ليس JSON صالحاً'),
      arrays: F('Arrays', 'المصفوفات'),
      replace: F('Second one wins', 'الثاني يفوز'),
      concat: F('Join them', 'اجمعهما'),
      keys: F('Top-level keys', 'المفاتيح الرئيسية'),
      lines: F('Lines', 'الأسطر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 10, placeholder: '{"a": 1, "b": {"c": 2}}\n---\n{"b": {"d": 3}}', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'arrays', type: 'select', value: 'replace', label: ctx.s('arrays'), options: [{ value: 'replace', label: ctx.s('replace') }, { value: 'concat', label: ctx.s('concat') }] }],
        run: (text, o) => {
          const pair = splitPair(text);
          if (!pair) throw new Error(ctx.s('bad'));
          let a, b;
          try { a = JSON.parse(pair[0]); b = JSON.parse(pair[1]); } catch { throw new Error(ctx.s('badJson')); }
          const merged = deepMerge(a, b, o.arrays === 'concat' ? 'concat' : 'replace');
          const body = JSON.stringify(merged, null, 2);
          return {
            text: body,
            note: ctx.s('done', { n: merged && typeof merged === 'object' ? Object.keys(merged).length : 0 }),
            downloads: [{ blob: blobFromText(body + '\n', 'application/json;charset=utf-8'), name: 'merged.json' }],
            kv: [
              [ctx.s('keys'), String(merged && typeof merged === 'object' ? Object.keys(merged).length : 0)],
              [ctx.s('lines'), String(body.split('\n').length)],
            ],
          };
        },
      });
    },
  },
  'json-diff': {
    strings: {
      label: F('Two JSON documents, separated by a line with ---', 'مستند JSON اثنان يفصلهما سطر فيه ---'),
      run: F('Compare them', 'قارنهما'),
      done: F('{n} differences', '{n} فرقاً'),
      bad: F('Put two JSON documents with a line containing --- between them', 'ضع مستندي JSON بينهما سطر فيه ---'),
      badJson: F('One of the documents is not valid JSON', 'أحد المستندين ليس JSON صالحاً'),
      added: F('Added', 'أُضيف'),
      removed: F('Removed', 'حُذف'),
      changed: F('Changed', 'تغيّر'),
      same: F('No differences', 'لا فروق'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 10, placeholder: '{"a": 1, "b": 2}\n---\n{"a": 1, "b": 3, "c": 4}', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const pair = splitPair(text);
          if (!pair) throw new Error(ctx.s('bad'));
          let a, b;
          try { a = JSON.parse(pair[0]); b = JSON.parse(pair[1]); } catch { throw new Error(ctx.s('badJson')); }
          const rows = diffJson(a, b);
          const lines = rows.map(([kind, p, v]) => (kind === '~' ? `~ ${p}: ${v}` : `${kind} ${p}: ${JSON.stringify(v)}`));
          const body = lines.length ? lines.join('\n') : ctx.s('same');
          return {
            text: body,
            note: ctx.s('done', { n: lines.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'diff.txt' }],
            kv: [
              [ctx.s('added'), String(rows.filter((r) => r[0] === '+').length)],
              [ctx.s('removed'), String(rows.filter((r) => r[0] === '-').length)],
              [ctx.s('changed'), String(rows.filter((r) => r[0] === '~').length)],
            ],
          };
        },
      });
    },
  },
  'json-sort-array': {
    strings: {
      label: F('Paste a JSON array', 'الصق مصفوفة JSON'),
      run: F('Sort it', 'رتّبها'),
      done: F('Sorted {n} items', 'رُتّبت {n} عنصراً'),
      badJson: F('That is not a JSON array', 'هذه ليست مصفوفة JSON'),
      badArray: F('Paste an array with at least two items', 'الصق مصفوفة بعنصرين على الأقل'),
      key: F('Sort by key', 'الترتيب حسب المفتاح'),
      order: F('Order', 'الترتيب'),
      asc: F('Ascending', 'تصاعدي'),
      desc: F('Descending', 'تنازلي'),
      numeric: F('Compare as numbers', 'قارن كأرقام'),
      items: F('Items', 'العناصر'),
      first: F('First item', 'أول عنصر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '[{"n": "b"}, {"n": "a"}]', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'key', type: 'text', value: 'n', label: ctx.s('key') },
          { name: 'order', type: 'select', value: 'asc', label: ctx.s('order'), options: [{ value: 'asc', label: ctx.s('asc') }, { value: 'desc', label: ctx.s('desc') }] },
          { name: 'numeric', type: 'checkbox', value: false, label: ctx.s('numeric') },
        ],
        run: (text, o) => {
          let data;
          try { data = JSON.parse(text); } catch { throw new Error(ctx.s('badJson')); }
          if (!Array.isArray(data) || data.length < 2) throw new Error(ctx.s('badArray'));
          const key = String(o.key || '').trim();
          const sorted = [...data].sort((x, y) => {
            const a = key ? getPath(x, key) : x;
            const b = key ? getPath(y, key) : y;
            let c;
            if (o.numeric && !Number.isNaN(Number(a)) && !Number.isNaN(Number(b))) c = Number(a) - Number(b);
            else c = String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
            return o.order === 'desc' ? -c : c;
          });
          const body = JSON.stringify(sorted, null, 2);
          return {
            text: body,
            note: ctx.s('done', { n: sorted.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'application/json;charset=utf-8'), name: 'sorted.json' }],
            kv: [
              [ctx.s('items'), String(sorted.length)],
              [ctx.s('first'), JSON.stringify(sorted[0])],
            ],
          };
        },
      });
    },
  },
};

export default tools;
