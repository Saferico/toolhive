/* tools/data/csvops.mjs — sort, filter and convert CSV rows. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function parseCsv(text, delim = ',') {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function toCsv(rows, delim = ',') {
  const esc = (v) => {
    const s = String(v === null || v === undefined ? '' : v);
    return s.includes(delim) || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(delim)).join('\n');
}

export function detectDelimiter(text) {
  const sample = String(text).split(/\r?\n/).slice(0, 8).join('\n');
  const counts = [',', ';', '\t', '|'].map((d) => [d, sample.split(d).length - 1]);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

const NAMES = { ',': 'comma (,)', ';': 'semicolon (;)', '\t': 'tab', '|': 'pipe (|)' };

const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const tools = {
  'csv-sort': {
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع سطر عناوين'),
      run: F('Sort it', 'رتّب'),
      done: F('Sorted {n} rows', 'رُتّب {n} صفاً'),
      bad: F('Paste CSV with a header row and at least one data row', 'الصق CSV بسطر عناوين وصف بيانات واحد على الأقل'),
      noColumn: F('No column has that name', 'لا يوجد عمود بهذا الاسم'),
      column: F('Sort by column', 'الترتيب حسب العمود'),
      order: F('Order', 'الترتيب'),
      asc: F('Ascending', 'تصاعدي'),
      desc: F('Descending', 'تنازلي'),
      numeric: F('Compare as numbers', 'قارن كأرقام'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'name,age\nAda,36\nLinus,56', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'column', type: 'text', value: 'age', label: ctx.s('column') },
          { name: 'order', type: 'select', value: 'asc', label: ctx.s('order'), options: [{ value: 'asc', label: ctx.s('asc') }, { value: 'desc', label: ctx.s('desc') }] },
          { name: 'numeric', type: 'checkbox', value: true, label: ctx.s('numeric') },
        ],
        run: (text, o) => {
          const rows = parseCsv(text);
          if (rows.length < 2) throw new Error(ctx.s('bad'));
          const head = rows[0].map((h) => h.trim());
          const key = String(o.column || '').trim();
          let idx = head.indexOf(key);
          if (idx < 0 && /^\d+$/.test(key)) idx = Number(key);
          if (idx < 0 || idx >= head.length) throw new Error(ctx.s('noColumn'));
          const body = rows.slice(1);
          const numeric = o.numeric !== false;
          body.sort((a, b) => {
            const x = a[idx] ?? '', y = b[idx] ?? '';
            const c = numeric && x !== '' && y !== '' && !Number.isNaN(Number(x)) && !Number.isNaN(Number(y))
              ? Number(x) - Number(y)
              : (x < y ? -1 : x > y ? 1 : 0);
            return o.order === 'desc' ? -c : c;
          });
          const out = toCsv([rows[0], ...body]);
          return {
            text: out,
            note: ctx.s('done', { n: body.length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/csv;charset=utf-8'), name: 'sorted.csv' }],
            kv: [
              [ctx.s('rows'), String(body.length)],
              [ctx.s('columns'), String(head.length)],
              [ctx.s('column'), head[idx]],
            ],
          };
        },
      });
    },
  },
  'csv-filter': {
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع سطر عناوين'),
      run: F('Filter it', 'رشّح'),
      done: F('{n} rows kept', '{n} صفاً متبقياً'),
      bad: F('Paste CSV with a header row and at least one data row', 'الصق CSV بسطر عناوين وصف بيانات واحد على الأقل'),
      noColumn: F('No column has that name', 'لا يوجد عمود بهذا الاسم'),
      column: F('Column', 'العمود'),
      operator: F('Keep rows where', 'أبقِ الصفوف التي'),
      value: F('Value', 'القيمة'),
      contains: F('contains', 'تحتوي'),
      equals: F('equals', 'تساوي'),
      starts: F('starts with', 'تبدأ بـ'),
      ends: F('ends with', 'تنتهي بـ'),
      gt: F('is greater than', 'أكبر من'),
      lt: F('is less than', 'أصغر من'),
      empty: F('is empty', 'فارغة'),
      notempty: F('is not empty', 'غير فارغة'),
      rows: F('Rows kept', 'الصفوف المتبقية'),
      of: F('Rows in', 'الصفوف الأصلية'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'name,age\nAda,36\nLinus,56\nGrace,85', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'column', type: 'text', value: 'age', label: ctx.s('column') },
          { name: 'operator', type: 'select', value: 'gt', label: ctx.s('operator'), options: [
            { value: 'contains', label: ctx.s('contains') }, { value: 'equals', label: ctx.s('equals') },
            { value: 'starts', label: ctx.s('starts') }, { value: 'ends', label: ctx.s('ends') },
            { value: 'gt', label: ctx.s('gt') }, { value: 'lt', label: ctx.s('lt') },
            { value: 'empty', label: ctx.s('empty') }, { value: 'notempty', label: ctx.s('notempty') },
          ] },
          { name: 'value', type: 'text', value: '40', label: ctx.s('value') },
        ],
        run: (text, o) => {
          const rows = parseCsv(text);
          if (rows.length < 2) throw new Error(ctx.s('bad'));
          const head = rows[0].map((h) => h.trim());
          const key = String(o.column || '').trim();
          let idx = head.indexOf(key);
          if (idx < 0 && /^\d+$/.test(key)) idx = Number(key);
          if (idx < 0 || idx >= head.length) throw new Error(ctx.s('noColumn'));
          const val = String(o.value ?? '');
          const op = o.operator || 'contains';
          const keep = rows.slice(1).filter((r) => {
            const cell = r[idx] ?? '';
            if (op === 'empty') return cell.trim() === '';
            if (op === 'notempty') return cell.trim() !== '';
            if (op === 'equals') return cell === val;
            if (op === 'contains') return cell.includes(val);
            if (op === 'starts') return cell.startsWith(val);
            if (op === 'ends') return cell.endsWith(val);
            const a = Number(cell), b = Number(val);
            if (Number.isNaN(a) || Number.isNaN(b)) return false;
            return op === 'gt' ? a > b : a < b;
          });
          const out = toCsv([rows[0], ...keep]);
          return {
            text: out,
            note: ctx.s('done', { n: keep.length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/csv;charset=utf-8'), name: 'filtered.csv' }],
            kv: [
              [ctx.s('rows'), String(keep.length)],
              [ctx.s('of'), String(rows.length - 1)],
              [ctx.s('column'), head[idx]],
            ],
          };
        },
      });
    },
  },
  'csv-to-markdown': {
    strings: {
      label: F('Paste CSV', 'الصق CSV'),
      run: F('Make the table', 'أنشئ الجدول'),
      done: F('{n} rows, {m} columns', '{n} صفاً و{m} عموداً'),
      bad: F('Paste CSV with a header row', 'الصق CSV بسطر عناوين'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'name,age\nAda,36', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const rows = parseCsv(text);
          if (rows.length < 1) throw new Error(ctx.s('bad'));
          const cell = (v) => String(v).replace(/\|/g, '\\|').trim();
          const head = rows[0].map(cell);
          const body = rows.slice(1).map((r) => head.map((_, i) => cell(r[i] ?? '')));
          const lines = [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...body.map((r) => `| ${r.join(' | ')} |`)];
          const out = lines.join('\n');
          return {
            text: out,
            note: ctx.s('done', { n: body.length, m: head.length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/markdown;charset=utf-8'), name: 'table.md' }],
            kv: [
              [ctx.s('rows'), String(body.length)],
              [ctx.s('columns'), String(head.length)],
            ],
          };
        },
      });
    },
  },
  'markdown-table-to-csv': {
    strings: {
      label: F('Paste a Markdown table', 'الصق جدول Markdown'),
      run: F('Convert', 'حوّل'),
      done: F('{n} rows, {m} columns', '{n} صفاً و{m} عموداً'),
      bad: F('Paste a Markdown table with at least two rows', 'الصق جدول Markdown بسطرين على الأقل'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '| name | age |\n| --- | --- |\n| Ada | 36 |', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.startsWith('|'));
          if (lines.length < 2) throw new Error(ctx.s('bad'));
          const cells = (l) => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim().replace(/\\\|/g, '|'));
          const rows = lines.filter((l) => !/^\|[\s:|-]+\|?$/.test(l) || !l.includes('-')).map(cells);
          const real = lines.map(cells).filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
          const out = toCsv(real.length ? real : rows);
          return {
            text: out,
            note: ctx.s('done', { n: (real.length || 1) - 1, m: (real[0] || []).length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/csv;charset=utf-8'), name: 'table.csv' }],
            kv: [
              [ctx.s('rows'), String(Math.max(0, (real.length || 1) - 1))],
              [ctx.s('columns'), String((real[0] || []).length)],
            ],
          };
        },
      });
    },
  },
  'csv-delimiter-sniff': {
    strings: {
      label: F('Paste a CSV or TSV file', 'الصق ملف CSV أو TSV'),
      run: F('Detect it', 'اكتشفه'),
      done: F('Looks like {d}', 'يبدو {d}'),
      bad: F('Paste at least two lines', 'الصق سطرين على الأقل'),
      delimiter: F('Delimiter', 'الفاصل'),
      columns: F('Columns', 'الأعمدة'),
      rows: F('Rows', 'الصفوف'),
      asComma: F('As comma CSV', 'كـ CSV بفواصل'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'name;age\nAda;36', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (text.split('\n').filter((l) => l.trim()).length < 2) throw new Error(ctx.s('bad'));
          const d = detectDelimiter(text);
          const rows = parseCsv(text, d);
          const out = toCsv(rows, ',');
          const name = NAMES[d] || d;
          return {
            text: out,
            note: ctx.s('done', { d: name }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/csv;charset=utf-8'), name: 'converted.csv' }],
            kv: [
              [ctx.s('delimiter'), name],
              [ctx.s('columns'), String(rows[0] ? rows[0].length : 0)],
              [ctx.s('rows'), String(Math.max(0, rows.length - 1))],
            ],
          };
        },
      });
    },
  },
  'csv-to-html-table': {
    strings: {
      label: F('Paste CSV', 'الصق CSV'),
      run: F('Make the table', 'أنشئ الجدول'),
      done: F('{n} rows, {m} columns', '{n} صفاً و{m} عموداً'),
      bad: F('Paste CSV with a header row', 'الصق CSV بسطر عناوين'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      bytes: F('Markup size', 'حجم الوسم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'name,age\nAda,36', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const rows = parseCsv(text);
          if (!rows.length) throw new Error(ctx.s('bad'));
          const head = rows[0].map((c) => escHtml(c.trim()));
          const body = rows.slice(1);
          const out = [
            '<table>',
            '  <thead>',
            `    <tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr>`,
            '  </thead>',
            '  <tbody>',
            ...body.map((r) => `    <tr>${head.map((_, i) => `<td>${escHtml(r[i] ?? '')}</td>`).join('')}</tr>`),
            '  </tbody>',
            '</table>',
          ].join('\n');
          return {
            text: out,
            note: ctx.s('done', { n: body.length, m: head.length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/html;charset=utf-8'), name: 'table.html' }],
            kv: [
              [ctx.s('rows'), String(body.length)],
              [ctx.s('columns'), String(head.length)],
              [ctx.s('bytes'), `${out.length} B`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
