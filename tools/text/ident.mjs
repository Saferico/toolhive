/* tools/text/ident.mjs — convert between the ways code names things.
 *
 * One splitter decides where a word boundary is: after a lowercase letter or
 * digit that is followed by a capital, before the last capital of an acronym
 * that starts a normal word (HTTPServer -> HTTP Server), and at separators.
 * Every tool here uses it, so the same identifier always splits the same way.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function splitWords(input) {
  return String(input)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

const lower = (w) => w.toLowerCase();
const upperFirst = (w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w);
const camel = (ws) => ws.map((w, i) => (i === 0 ? lower(w) : upperFirst(w))).join('');

const S = {
  label: F('An identifier', 'معرّف'),
  run: F('Convert', 'حوّل'),
  done: F('Converted', 'تم التحويل'),
  empty: F('Type an identifier first', 'اكتب معرّفاً أولاً'),
  words: F('Words found', 'الكلمات الموجودة'),
  count: F('Word count', 'عدد الكلمات'),
};

function identTool({ label, placeholder, transform, wordsRow = true }) {
  return {
    strings: { ...S, label },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder, dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const ws = splitWords(text);
          if (!ws.length) throw new Error(ctx.s('empty'));
          const out = transform(ws, text);
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: 'identifier.txt' }],
            kv: wordsRow
              ? [[ctx.s('words'), ws.join(', ')], [ctx.s('count'), String(ws.length)]]
              : [[ctx.s('count'), String(ws.length)]],
          };
        },
      });
    },
  };
}

const tools = {
  'camel-to-snake': identTool({
    label: F('A camelCase identifier', 'معرّف بصيغة camelCase'),
    placeholder: 'helloWorldAgain',
    transform: (ws) => ws.map(lower).join('_'),
  }),
  'snake-to-camel': identTool({
    label: F('A snake_case identifier', 'معرّف بصيغة snake_case'),
    placeholder: 'hello_world_again',
    transform: (ws) => camel(ws),
  }),
  'kebab-to-camel': identTool({
    label: F('A kebab-case identifier', 'معرّف بصيغة kebab-case'),
    placeholder: 'hello-world-again',
    transform: (ws) => camel(ws),
  }),
  'camel-to-kebab': identTool({
    label: F('A camelCase identifier', 'معرّف بصيغة camelCase'),
    placeholder: 'helloWorldAgain',
    transform: (ws) => ws.map(lower).join('-'),
  }),
  'snake-to-kebab': identTool({
    label: F('A snake_case identifier', 'معرّف بصيغة snake_case'),
    placeholder: 'hello_world_again',
    transform: (ws) => ws.map(lower).join('-'),
  }),
  'kebab-to-snake': identTool({
    label: F('A kebab-case identifier', 'معرّف بصيغة kebab-case'),
    placeholder: 'hello-world-again',
    transform: (ws) => ws.map(lower).join('_'),
  }),
  'camel-to-title': identTool({
    label: F('A camelCase identifier', 'معرّف بصيغة camelCase'),
    placeholder: 'helloWorldAgain',
    transform: (ws) => ws.map(upperFirst).join(' '),
  }),
  'snake-to-title': identTool({
    label: F('A snake_case identifier', 'معرّف بصيغة snake_case'),
    placeholder: 'hello_world_again',
    transform: (ws) => ws.map(upperFirst).join(' '),
  }),
  'kebab-to-title': identTool({
    label: F('A kebab-case identifier', 'معرّف بصيغة kebab-case'),
    placeholder: 'hello-world-again',
    transform: (ws) => ws.map(upperFirst).join(' '),
  }),
  'identifier-words': identTool({
    label: F('Any identifier or name', 'أي معرّف أو اسم'),
    placeholder: 'HTTPServerError',
    transform: (ws) => ws.join('\n'),
  }),
};

export { tools };
export default tools;
