/* tools/dev/css.mjs — minify a stylesheet, or lay it out one rule per line. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

function splitProtected(css) {
  const keep = [];
  const text = String(css).replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, (m) => {
    keep.push(m);
    return `\u0000${keep.length - 1}\u0000`;
  });
  return { text, keep };
}

function restore(css, keep) {
  return css.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[Number(i)]);
}

export function minifyCss(css) {
  const { text, keep } = splitProtected(css);
  const out = text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
  return restore(out, keep);
}

export function formatCss(css) {
  const { text, keep } = splitProtected(css);
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
  const lines = [];
  let depth = 0;
  let buf = '';
  const indent = () => '  '.repeat(Math.max(0, depth));
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '{') {
      lines.push(`${indent()}${buf.trim()} {`);
      depth += 1;
      buf = '';
    } else if (ch === '}') {
      if (buf.trim()) lines.push(`${indent()}${buf.trim().replace(/;$/, '').replace(/^\s*([\w-]+)\s*:\s*/, '$1: ')};`);
      depth = Math.max(0, depth - 1);
      lines.push(`${indent()}}`);
      buf = '';
    } else if (ch === ';') {
      if (buf.trim()) lines.push(`${indent()}${buf.trim().replace(/^\s*([\w-]+)\s*:\s*/, '$1: ')};`);
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) lines.push(`${indent()}${buf.trim()}`);
  return restore(lines.join('\n'), keep);
}

export const tools = {
  'css-minify': {
    strings: {
      label: F('Your stylesheet', 'ورقة الأنماط'),
      run: F('Minify', 'اضغط'),
      done: F('Saved {p}%', 'وفّرت {p}%'),
      empty: F('Paste some CSS first', 'الصق CSS أولاً'),
      before: F('Before', 'قبل'),
      after: F('After', 'بعد'),
      rules: F('Rules', 'القواعد'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '.card {\n  padding: 16px;\n  color: #333;\n}', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const body = minifyCss(text);
          const saved = Math.round((1 - body.length / text.length) * 100);
          return {
            text: body,
            note: ctx.s('done', { p: saved }),
            downloads: [{ blob: blobFromText(body, 'text/css;charset=utf-8'), name: 'styles.min.css' }],
            kv: [
              [ctx.s('before'), `${text.length} B`],
              [ctx.s('after'), `${body.length} B`],
              [ctx.s('rules'), String((body.match(/\{/g) || []).length)],
            ],
          };
        },
      });
    },
  },
  'css-format': {
    strings: {
      label: F('Your stylesheet', 'ورقة الأنماط'),
      run: F('Format', 'نسّق'),
      done: F('{n} lines', '{n} سطراً'),
      empty: F('Paste some CSS first', 'الصق CSS أولاً'),
      rules: F('Rules', 'القواعد'),
      lines: F('Lines', 'الأسطر'),
      size: F('Size', 'الحجم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '.card{padding:16px;color:#333}.card:hover{color:#000}', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const body = formatCss(text);
          return {
            text: body,
            note: ctx.s('done', { n: body.split('\n').length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/css;charset=utf-8'), name: 'styles.css' }],
            kv: [
              [ctx.s('rules'), String((body.match(/\{/g) || []).length)],
              [ctx.s('lines'), String(body.split('\n').length)],
              [ctx.s('size'), `${body.length} B`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
