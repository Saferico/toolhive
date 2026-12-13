/* tools/data/csv.mjs — keep only the columns you want. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

function splitCsv(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

export const tools = {
  'csv-columns': {
    strings: {
      label: F('CSV, with a header row', 'CSV مع سطر عناوين'),
      run: F('Keep the columns', 'احتفظ بالأعمدة'),
      done: F('Kept {n} columns', 'احتفظت بـ {n} أعمدة'),
      bad: F('Paste CSV with a header row first', 'الصق CSV مع سطر عناوين أولاً'),
      missing: F('No column is called {n}', 'لا يوجد عمود باسم {n}'),
      columns: F('Columns to keep, comma separated', 'الأعمدة المراد الاحتفاظ بها، مفصولة بفاصلة'),
      kept: F('Columns kept', 'الأعمدة المحفوظة'),
      rows: F('Data rows', 'صفوف البيانات'),
      found: F('Column names', 'أسماء الأعمدة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'name,city,age\nAda,London,36\nGrace,New York,45', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'columns', type: 'text', value: 'name,age', label: ctx.s('columns'), help: 'name, age' },
        ],
        run: (text, o) => {
          const lines = text.replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim());
          if (lines.length < 2) throw new Error(ctx.s('bad'));
          const header = splitCsv(lines[0]);
          const wanted = String(o.columns || '').split(',').map((s) => s.trim()).filter(Boolean);
          if (!wanted.length) throw new Error(ctx.s('bad'));
          const idx = wanted.map((w) => {
            const i = header.findIndex((hh) => hh.trim().toLowerCase() === w.toLowerCase());
            if (i < 0) throw new Error(ctx.s('missing', { n: w }));
            return i;
          });
          const rows = lines.slice(1).map((l) => splitCsv(l));
          const out = [idx.map((i) => header[i].trim()).join(',')]
            .concat(rows.map((r) => idx.map((i) => {
              const v = r[i] === undefined ? '' : r[i];
              return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
            }).join(',')))
            .join('\n');
          return {
            text: out,
            note: ctx.s('done', { n: idx.length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/csv;charset=utf-8'), name: 'columns.csv' }],
            kv: [
              [ctx.s('kept'), idx.map((i) => header[i].trim()).join(', ')],
              [ctx.s('rows'), String(rows.length)],
              [ctx.s('found'), header.map((hh) => hh.trim()).join(', ')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
