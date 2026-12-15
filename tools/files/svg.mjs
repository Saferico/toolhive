/* tools/files/svg.mjs — shrink an SVG without breaking it. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function optimizeSvg(svg, { keepComments = false, keepDeclaration = false } = {}) {
  let out = String(svg);
  if (!keepComments) out = out.replace(/<!--[\s\S]*?-->/g, '');
  if (!keepDeclaration) out = out.replace(/<\?xml[^>]*\?>\s*/i, '');
  out = out
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+\/>/g, '/>')
    .replace(/\s*=\s*/g, '=')
    .trim();
  return out;
}

export const tools = {
  'svg-optimize': {
    strings: {
      label: F('Paste SVG markup', 'الصق وسوم SVG'),
      run: F('Shrink it', 'قلّصه'),
      done: F('Saved {p}%', 'وفّرت {p}%'),
      empty: F('Paste some SVG first', 'الصق SVG أولاً'),
      bad: F('That does not look like SVG', 'لا يبدو هذا SVG'),
      before: F('Before', 'قبل'),
      after: F('After', 'بعد'),
      comments: F('Keep comments', 'أبقِ التعليقات'),
      declaration: F('Keep the XML declaration', 'أبقِ تعريف XML'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '<svg xmlns="http://www.w3.org/2000/svg">\n  <!-- a dot -->\n  <circle cx="5" cy="5" r="4"/>\n</svg>', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'comments', type: 'checkbox', value: false, label: ctx.s('comments') },
          { name: 'declaration', type: 'checkbox', value: false, label: ctx.s('declaration') },
        ],
        run: (text, o) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          if (!/<svg[\s>]/i.test(text)) throw new Error(ctx.s('bad'));
          const out = optimizeSvg(text, { keepComments: !!o.comments, keepDeclaration: !!o.declaration });
          const saved = Math.round((1 - out.length / text.trim().length) * 100);
          return {
            text: out,
            note: ctx.s('done', { p: saved }),
            downloads: [{ blob: blobFromText(out, 'image/svg+xml;charset=utf-8'), name: 'optimised.svg' }],
            kv: [
              [ctx.s('before'), `${text.trim().length} B`],
              [ctx.s('after'), `${out.length} B`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
