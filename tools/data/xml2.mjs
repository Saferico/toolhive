/* tools/data/xml2.mjs — indent an XML document so it can be read. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function formatXml(xml) {
  const tokens = String(xml).match(/<[^>]+>|[^<]+/g) || [];
  const lines = [];
  let depth = 0;
  const pad = () => '  '.repeat(Math.max(0, depth));
  for (let i = 0; i < tokens.length; i++) {
    const raw = tokens[i];
    const t = raw.trim();
    if (!t) continue;
    if (t.startsWith('</')) {
      depth = Math.max(0, depth - 1);
      lines.push(pad() + t);
      continue;
    }
    if (t.startsWith('<?') || t.startsWith('<!')) { lines.push(pad() + t); continue; }
    if (t.endsWith('/>')) { lines.push(pad() + t); continue; }
    if (t.startsWith('<')) {
      const next = (tokens[i + 1] || '').trim();
      const after = (tokens[i + 2] || '').trim();
      const close = `</${t.slice(1).split(/[\s>]/)[0]}>`;
      if (next && !next.startsWith('<') && after === close) {
        lines.push(pad() + t + next + close);
        i += 2;
        continue;
      }
      lines.push(pad() + t);
      depth += 1;
      continue;
    }
    lines.push(pad() + t);
  }
  return lines.join('\n');
}

export const tools = {
  'xml-format': {
    strings: {
      label: F('Paste XML', 'الصق XML'),
      run: F('Format it', 'نسّقه'),
      done: F('{n} lines, depth {d}', '{n} سطراً، العمق {d}'),
      bad: F('That does not look like XML', 'لا يبدو هذا XML'),
      empty: F('Paste some XML first', 'الصق XML أولاً'),
      lines: F('Lines', 'الأسطر'),
      depth: F('Deepest level', 'أقصى عمق'),
      elements: F('Elements', 'العناصر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '<a><b>1</b><c x="1"/></a>', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          if (!/<[^>]+>/.test(text)) throw new Error(ctx.s('bad'));
          const body = formatXml(text);
          const lines = body.split('\n');
          const depth = lines.reduce((max, l) => Math.max(max, (l.match(/^ */)[0].length / 2)), 0);
          return {
            text: body,
            note: ctx.s('done', { n: lines.length, d: depth }),
            downloads: [{ blob: blobFromText(body + '\n', 'application/xml;charset=utf-8'), name: 'formatted.xml' }],
            kv: [
              [ctx.s('lines'), String(lines.length)],
              [ctx.s('depth'), String(depth)],
              [ctx.s('elements'), String((body.match(/<[^/!?][^>]*>/g) || []).length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
