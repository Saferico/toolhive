/* tools/web/query.mjs — read a query string into pairs. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function parseQuery(input) {
  let q = String(input).trim();
  const hash = q.indexOf('#');
  if (hash >= 0) q = q.slice(0, hash);
  const qm = q.indexOf('?');
  if (qm >= 0) q = q.slice(qm + 1);
  else if (/^[a-z]+:\/\//i.test(q)) q = '';
  if (!q) return [];
  return q.split('&').filter((p) => p.length).map((pair) => {
    const eq = pair.indexOf('=');
    const rawK = eq < 0 ? pair : pair.slice(0, eq);
    const rawV = eq < 0 ? '' : pair.slice(eq + 1);
    const dec = (s) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };
    return [dec(rawK), dec(rawV)];
  });
}

export const tools = {
  'query-string-parse': {
    strings: {
      label: F('A URL or a query string', 'رابط أو سلسلة استعلام'),
      run: F('Read the parameters', 'اقرأ المعاملات'),
      done: F('Read {n} parameters', 'قُرئ {n} معامل'),
      count: F('Parameters', 'المعاملات'),
      unique: F('Different names', 'أسماء مختلفة'),
      empty: F('Nothing to read', 'لا شيء لقراءته'),
      bad: F('There is no ?query in that', 'لا يوجد ?query في ذلك'),
      none: F('No parameters in that query string', 'لا توجد معاملات في سلسلة الاستعلام'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 4, placeholder: 'https://example.com/search?q=red+shoes&page=2', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim();
          if (!raw) throw new Error(ctx.s('empty'));
          if (!raw.includes('?') && !raw.includes('=') && !raw.includes('&')) throw new Error(ctx.s('bad'));
          const pairs = parseQuery(raw);
          if (!pairs.length) throw new Error(ctx.s('none'));
          const body = pairs.map(([k, v]) => (v === '' ? k : `${k} = ${v}`)).join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: pairs.length }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'query-parameters.txt' }],
            kv: [
              [ctx.s('count'), String(pairs.length)],
              [ctx.s('unique'), String(new Set(pairs.map((p) => p[0])).size)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
