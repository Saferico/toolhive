/* tools/text/compare.mjs — compare two blocks of text, line by line. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'text-compare': {
    strings: {
      label: F('Two versions, separated by a line containing only ---', 'نسختان يفصلهما سطر يحتوي --- فقط'),
      run: F('Compare', 'قارن'),
      done: F('Compared', 'تمت المقارنة'),
      bad: F('Separate the two versions with a line containing only ---', 'افصل النسختين بسطر يحتوي --- فقط'),
      added: F('Added', 'مضاف'),
      removed: F('Removed', 'محذوف'),
      same: F('Unchanged lines', 'أسطر متطابقة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 12, placeholder: 'line one\nline two\n---\nline one\nline three', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const parts = text.split(/\n-{3,}\s*\n/);
          if (parts.length < 2) throw new Error(ctx.s('bad'));
          const a = parts[0].split('\n');
          const b = parts[1].split('\n');
          const counts = new Map();
          for (const line of a) counts.set(line, (counts.get(line) || 0) + 1);
          const added = [];
          for (const line of b) {
            const n = counts.get(line) || 0;
            if (n > 0) counts.set(line, n - 1);
            else added.push(line);
          }
          const removed = [];
          for (const [line, n] of counts) for (let i = 0; i < n; i++) removed.push(line);
          const body = [...added.map((l) => `+ ${l}`), ...removed.map((l) => `- ${l}`)].join('\n');
          return {
            text: body || '(identical)',
            note: `${ctx.s('done')} · +${added.length} / -${removed.length}`,
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'diff.txt' }],
            kv: [
              [ctx.s('added'), String(added.length)],
              [ctx.s('removed'), String(removed.length)],
              [ctx.s('same'), String(Math.max(0, a.length - added.length))],
            ],
          };
        },
      });
    },
  },
};

export default tools;
