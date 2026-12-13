/* tools/dev/regex.mjs — write a regular expression and see what it does.
 *
 * Each tool compiles the pattern you type, with the flags you type, and reports
 * what it matched. A pattern that does not compile is an error with the
 * browser's own message, not a silent empty result.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { L } from '../_labels.mjs';

const F = (en, ar) => ({ en, ar });

const S = {
  run: F('Run', 'شغّل'),
  done: F('Done', 'تم'),
  pattern: F('Pattern', 'النمط'),
  flags: F('Flags', 'الأعلام'),
  bad: F('That pattern does not compile', 'هذا النمط لا يُترجم'),
  matches: F('Matches', 'التطابقات'),
  text: F('Your text', 'نصك'),
};

function compile(pattern, flags, ctx) {
  try {
    return new RegExp(pattern, flags || '');
  } catch (err) {
    throw new Error(`${ctx.s('bad')}: ${err.message}`);
  }
}

const withGlobal = (re) => new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');

const allMatches = (text, re) => [...text.matchAll(withGlobal(re))];

const PATTERN_OPTIONS = (ctx) => [
  { name: 'pattern', type: 'text', value: '', label: ctx.s('pattern'), dir: 'ltr', placeholder: '\\d+' },
  { name: 'flags', type: 'text', value: 'g', label: ctx.s('flags'), dir: 'ltr', placeholder: 'gi' },
];

function regexTool({ label, placeholder, extraOptions, run, rows = 8 }) {
  return {
    strings: { ...S, label },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows, placeholder, dir: 'ltr' },
        action: ctx.s('run'),
        options: [...PATTERN_OPTIONS(ctx), ...(extraOptions ? extraOptions(ctx) : [])],
        run: (text, o) => {
          const re = compile(o.pattern, o.flags, ctx);
          const out = run(text, re, o, ctx);
          return {
            text: out.text,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out.text}\n`, 'text/plain;charset=utf-8'), name: 'regex.txt' }],
            kv: out.kv,
          };
        },
      });
    },
  };
}

const tools = {
  'regex-test': regexTool({
    label: F('Text to test', 'النص للفحص'),
    placeholder: 'The rain in Spain',
    run: (text, re, o, ctx) => {
      const found = allMatches(text, re);
      const first = found[0];
      return {
        text: found.length ? 'Match' : 'No match',
        kv: [
          [ctx.s('matches'), String(found.length)],
          [L(ctx, 'firstMatch'), first ? first[0] : '—'],
          [L(ctx, 'firstMatchAt'), first ? String(first.index) : '—'],
          [ctx.s('pattern'), `/${re.source}/${re.flags}`],
        ],
      };
    },
  }),
  'regex-extract': regexTool({
    label: F('Text to search', 'النص للبحث'),
    placeholder: 'a1 b22 c333',
    extraOptions: () => [{ name: 'groups', type: 'checkbox', value: false, label: F('Include capture groups', 'أضف مجموعات الالتقاط') }],
    run: (text, re, o, ctx) => {
      const found = allMatches(text, re);
      const lines = found.map((m) => (o.groups && m.length > 1 ? [m[0], ...m.slice(1)].join('\t') : m[0]));
      return { text: lines.join('\n'), kv: [[ctx.s('matches'), String(found.length)]] };
    },
  }),
  'regex-replace': regexTool({
    label: F('Text to edit', 'النص للتعديل'),
    placeholder: 'a1 b22',
    extraOptions: (ctx) => [{ name: 'replacement', type: 'text', value: '', label: F('Replace with ($1 for groups)', 'استبدل بـ ($1 للمجموعات)'), dir: 'ltr' }],
    run: (text, re, o, ctx) => {
      const out = text.replace(re, o.replacement ?? '');
      return { text: out, kv: [[ctx.s('matches'), String(allMatches(text, re).length)], [ctx.s('pattern'), `/${re.source}/${re.flags}`]] };
    },
  }),
  'regex-split': regexTool({
    label: F('Text to split', 'النص للتقسيم'),
    placeholder: 'a, b; c',
    run: (text, re, o, ctx) => {
      const parts = text.split(re);
      return { text: parts.join('\n'), kv: [[L(ctx, 'parts'), String(parts.length)]] };
    },
  }),
  'regex-count': regexTool({
    label: F('Text to count in', 'النص للعد'),
    placeholder: 'a1 b22 c333',
    run: (text, re, o, ctx) => {
      const n = allMatches(text, re).length;
      return { text: String(n), kv: [[L(ctx, 'matches'), String(n)]] };
    },
  }),
  'regex-escape': {
    strings: { ...S },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: F('Text to escape', 'النص للهروب'), rows: 4, placeholder: 'a.b*c', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const out = String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: 'escaped.txt' }],
            kv: [[L(ctx, 'escapedChars'), String((String(text).match(/[.*+?^${}()|[\]\\]/g) || []).length)]],
          };
        },
      });
    },
  },
};

export { tools };
export default tools;
