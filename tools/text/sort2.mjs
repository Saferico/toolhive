/* tools/text/sort2.mjs — natural sort order, and which lines repeat. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const chunks = (s) => String(s).match(/(\d+|\D+)/g) || [];

export function naturalCompare(a, b) {
  const ax = chunks(a), bx = chunks(b);
  for (let i = 0; i < Math.max(ax.length, bx.length); i++) {
    const x = ax[i], y = bx[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
    if (nx && ny) {
      const d = Number(x) - Number(y);
      if (d) return d;
    } else if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

export const tools = {
  'text-sort-natural': {
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      run: F('Sort them', 'رتّبها'),
      done: F('Sorted {n} lines', 'رُتّب {n} سطراً'),
      empty: F('Paste a list first', 'الصق قائمة أولاً'),
      order: F('Order', 'الترتيب'),
      asc: F('Ascending', 'تصاعدي'),
      desc: F('Descending', 'تنازلي'),
      caseSensitive: F('Respect capital letters', 'راعِ الأحرف الكبيرة'),
      lines: F('Lines', 'الأسطر'),
      first: F('First line', 'أول سطر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'item10\nitem2\nitem1', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'order', type: 'select', value: 'asc', label: ctx.s('order'), options: [{ value: 'asc', label: ctx.s('asc') }, { value: 'desc', label: ctx.s('desc') }] },
          { name: 'caseSensitive', type: 'checkbox', value: false, label: ctx.s('caseSensitive') },
        ],
        run: (text, o) => {
          const lines = text.split('\n').filter((l) => l.trim() !== '');
          if (!lines.length) throw new Error(ctx.s('empty'));
          const cs = !!o.caseSensitive;
          const sorted = [...lines].sort((a, b) => {
            const c = naturalCompare(cs ? a : a.toLowerCase(), cs ? b : b.toLowerCase());
            return o.order === 'desc' ? -c : c;
          });
          const body = sorted.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: sorted.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'sorted.txt' }],
            kv: [
              [ctx.s('lines'), String(sorted.length)],
              [ctx.s('first'), sorted[0]],
            ],
          };
        },
      });
    },
  },
  'duplicate-lines': {
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      run: F('Find the repeats', 'اعثر على المكرر'),
      done: F('{n} lines repeat', '{n} سطراً مكرراً'),
      empty: F('Paste a list first', 'الصق قائمة أولاً'),
      none: F('Every line is different', 'كل سطر مختلف'),
      repeated: F('Lines that repeat', 'أسطر مكررة'),
      extra: F('Extra copies', 'نسخ زائدة'),
      total: F('Lines in all', 'كل الأسطر'),
      ignoreCase: F('Ignore capital letters', 'تجاهل حالة الأحرف'),
      trim: F('Ignore spaces around lines', 'تجاهل المسافات حول الأسطر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'a\nb\na\nc\na', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'ignoreCase', type: 'checkbox', value: false, label: ctx.s('ignoreCase') },
          { name: 'trim', type: 'checkbox', value: true, label: ctx.s('trim') },
        ],
        run: (text, o) => {
          const lines = text.split('\n').filter((l) => l.trim() !== '');
          if (!lines.length) throw new Error(ctx.s('empty'));
          const key = (l) => {
            let s = o.trim !== false ? l.trim() : l;
            if (o.ignoreCase) s = s.toLowerCase();
            return s;
          };
          const counts = new Map();
          const first = new Map();
          for (const line of lines) {
            const k = key(line);
            counts.set(k, (counts.get(k) || 0) + 1);
            if (!first.has(k)) first.set(k, line);
          }
          const repeats = [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
          const body = repeats.length ? repeats.map(([k, n]) => `${n} \u00D7 ${first.get(k)}`).join('\n') : ctx.s('none');
          const extra = repeats.reduce((n, [, c]) => n + c - 1, 0);
          return {
            text: body,
            note: repeats.length ? ctx.s('done', { n: repeats.length }) : ctx.s('none'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'duplicates.txt' }],
            kv: [
              [ctx.s('repeated'), String(repeats.length)],
              [ctx.s('extra'), String(extra)],
              [ctx.s('total'), String(lines.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
