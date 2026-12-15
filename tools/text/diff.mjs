/* tools/text/diff.mjs — line by line comparison of two texts. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function diffLines(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push([' ', a[i]]); i += 1; j += 1; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push(['-', a[i]]); i += 1; }
    else { out.push(['+', b[j]]); j += 1; }
  }
  while (i < n) { out.push(['-', a[i]]); i += 1; }
  while (j < m) { out.push(['+', b[j]]); j += 1; }
  return out;
}

export const tools = {
  'text-diff': {
    strings: {
      label: F('Two texts, separated by a line with ---', 'نصان يفصلهما سطر فيه ---'),
      run: F('Compare', 'قارن'),
      done: F('{a} added, {r} removed', '{a} مضاف و{r} محذوف'),
      bad: F('Put two texts with a line containing --- between them', 'ضع نصين بينهما سطر فيه ---'),
      added: F('Lines added', 'أسطر مضافة'),
      removed: F('Lines removed', 'أسطر محذوفة'),
      same: F('Lines in common', 'أسطر مشتركة'),
      identical: F('The two texts are identical', 'النصان متطابقان'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 10, placeholder: 'one\ntwo\n---\none\nTWO', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const lines = text.replace(/\r\n/g, '\n').split('\n');
          const idx = lines.findIndex((l) => l.trim() === '---');
          if (idx < 0) throw new Error(ctx.s('bad'));
          const a = lines.slice(0, idx);
          const b = lines.slice(idx + 1);
          const rows = diffLines(a, b);
          const added = rows.filter((r) => r[0] === '+').length;
          const removed = rows.filter((r) => r[0] === '-').length;
          const same = rows.filter((r) => r[0] === ' ').length;
          const body = added || removed ? rows.map(([k, l]) => `${k} ${l}`).join('\n') : ctx.s('identical');
          return {
            text: body,
            note: ctx.s('done', { a: added, r: removed }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'diff.txt' }],
            kv: [
              [ctx.s('added'), String(added)],
              [ctx.s('removed'), String(removed)],
              [ctx.s('same'), String(same)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
