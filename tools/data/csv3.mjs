/* tools/data/csv3.mjs — editing CSV columns: add, drop, rename, pivot, write SQL. */
import { textTool, out, F } from '../_kit.mjs';

export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  const s = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

export const toCsv = (rows) => rows.map((r) => r.map((f) => (/[",\n]/.test(String(f)) ? `"${String(f).replace(/"/g, '""')}"` : String(f))).join(',')).join('\n');

/** Turn "name" or "2" into a column index, -1 when it does not exist. */
export function colIndex(header, spec) {
  const s = String(spec || '').trim();
  if (!s) return -1;
  if (/^\d+$/.test(s)) return Number(s) - 1;
  return header.findIndex((h) => h.trim().toLowerCase() === s.toLowerCase());
}

const need = (rows, ctx) => {
  if (!rows.length) throw new Error(ctx.s('empty'));
  return rows;
};

export const tools = {
  'csv-add-column': textTool({
    input: { rows: 8, placeholder: 'name,city\nAli,Cairo' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      header: F('New column name', 'اسم العمود الجديد'),
      value: F('Value for every row ({n} is the row number)', 'قيمة لكل صف ({n} هو رقم الصف)'),
      where: F('Where', 'الموضع'),
      end: F('At the end', 'في النهاية'),
      start: F('At the start', 'في البداية'),
      rows: F('Rows', 'الصفوف'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [
      { name: 'header', type: 'text', value: 'note', label: F('New column name', 'اسم العمود الجديد') },
      { name: 'value', type: 'text', value: '', label: F('Value for every row', 'قيمة لكل صف') },
      { name: 'where', type: 'select', value: 'end', label: F('Where', 'الموضع'), options: [{ value: 'end', label: F('At the end', 'في النهاية') }, { value: 'start', label: F('At the start', 'في البداية') }] },
    ],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const name = String(o.header || 'note').trim() || 'note';
      const value = String(o.value ?? '');
      const head = rows[0];
      const body = rows.slice(1);
      const fill = (v, i) => v.replace(/\{n\}/g, String(i + 1));
      const outRows = [o.where === 'start' ? [name, ...head] : [...head, name]];
      body.forEach((r, i) => outRows.push(o.where === 'start' ? [fill(value, i), ...r] : [...r, fill(value, i)]));
      return out(toCsv(outRows), ctx.s('rows') + ': ' + body.length, { name: 'added.csv', kv: [[ctx.s('rows'), String(body.length)]] });
    },
  }),

  'csv-drop-columns': textTool({
    input: { rows: 8, placeholder: 'name,city,note\nAli,Cairo,x' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      cols: F('Columns to drop (names or numbers, comma separated)', 'الأعمدة المطلوب حذفها (أسماء أو أرقام، مفصولة بفاصلة)'),
      left: F('Columns left', 'الأعمدة الباقية'),
      none: F('None of those columns exist', 'لا يوجد أي من هذه الأعمدة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [{ name: 'cols', type: 'text', value: '1', label: F('Columns to drop', 'الأعمدة المطلوب حذفها') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const head = rows[0];
      const drop = new Set(String(o.cols || '').split(',').map((c) => colIndex(head, c)).filter((i) => i >= 0));
      if (!drop.size) throw new Error(ctx.s('none'));
      const keep = head.map((_, i) => i).filter((i) => !drop.has(i));
      const outRows = rows.map((r) => keep.map((i) => r[i] ?? ''));
      return out(toCsv(outRows), ctx.s('left') + ': ' + keep.length, { name: 'columns.csv', kv: [[ctx.s('left'), String(keep.length)]] });
    },
  }),

  'csv-rename-headers': textTool({
    input: { rows: 8, placeholder: 'name,city\nAli,Cairo' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      pairs: F('Renames as old=new, old2=new2', 'التسميات بالشكل قديم=جديد، قديم2=جديد2'),
      renamed: F('Headers renamed', 'العناوين المعاد تسميتها'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
      none: F('No header matched those names', 'لا عنوان يطابق هذه الأسماء'),
    },
    options: [{ name: 'pairs', type: 'text', value: '', label: F('Renames as old=new', 'التسميات بالشكل قديم=جديد') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const head = [...rows[0]];
      const pairs = String(o.pairs || '').split(',').map((p) => p.split('=')).filter((p) => p.length === 2 && p[0].trim());
      if (!pairs.length) throw new Error(ctx.s('none'));
      let n = 0;
      for (const [from, to] of pairs) {
        const i = colIndex(head, from);
        if (i >= 0) { head[i] = to.trim(); n++; }
      }
      if (!n) throw new Error(ctx.s('none'));
      rows[0] = head;
      return out(toCsv(rows), ctx.s('renamed') + ': ' + n, { name: 'renamed.csv', kv: [[ctx.s('renamed'), String(n)]] });
    },
  }),

  'csv-pivot': textTool({
    input: { rows: 10, placeholder: 'dept,city\neng,cairo\neng,alex\nops,cairo' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      rowCol: F('Row column', 'عمود الصفوف'),
      colCol: F('Column column', 'عمود الأعمدة'),
      cells: F('Cells filled', 'الخلايا'),
      none: F('Name two columns that exist', 'اكتب عمودين موجودين'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    options: [
      { name: 'rowCol', type: 'text', value: '1', label: F('Row column', 'عمود الصفوف') },
      { name: 'colCol', type: 'text', value: '2', label: F('Column column', 'عمود الأعمدة') },
    ],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const head = rows[0];
      const ri = colIndex(head, o.rowCol);
      const ci = colIndex(head, o.colCol);
      if (ri < 0 || ci < 0) throw new Error(ctx.s('none'));
      const rowKeys = [], colKeys = [], counts = new Map();
      for (const r of rows.slice(1)) {
        const rk = r[ri] ?? '', ck = r[ci] ?? '';
        if (!rowKeys.includes(rk)) rowKeys.push(rk);
        if (!colKeys.includes(ck)) colKeys.push(ck);
        const key = `${rk}\u0000${ck}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const headOut = [head[ri], ...colKeys.sort(), 'total'];
      const outRows = [headOut];
      for (const rk of rowKeys.sort()) {
        const line = [rk];
        let total = 0;
        for (const ck of colKeys.sort()) { const n = counts.get(`${rk}\u0000${ck}`) || 0; total += n; line.push(String(n)); }
        line.push(String(total));
        outRows.push(line);
      }
      return out(toCsv(outRows), ctx.s('cells') + ': ' + rowKeys.length + 'x' + colKeys.length, { name: 'pivot.csv', kv: [[ctx.s('cells'), `${rowKeys.length}x${colKeys.length}`]] });
    },
  }),

  'csv-to-sql-insert': textTool({
    input: { rows: 8, placeholder: 'id,name\n1,Ali' },
    strings: {
      label: F('Paste CSV with a header row', 'الصق CSV مع صف عناوين'),
      table: F('Table name', 'اسم الجدول'),
      rows: F('INSERT statements', 'أوامر INSERT'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
      badTable: F('Use letters, digits and underscores for the table name', 'استخدم حروفاً وأرقاماً وشرطة سفلية لاسم الجدول'),
    },
    options: [{ name: 'table', type: 'text', value: 'my_table', label: F('Table name', 'اسم الجدول') }],
    run(text, o, ctx) {
      const rows = need(parseCsv(text), ctx);
      const table = String(o.table || 'my_table').trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) throw new Error(ctx.s('badTable'));
      const head = rows[0].map((h) => h.trim());
      const q = (v) => {
        const s = String(v ?? '').trim();
        if (s === '') return 'NULL';
        if (/^-?\d+(\.\d+)?$/.test(s)) return s;
        return `'${s.replace(/'/g, "''")}'`;
      };
      const cols = head.join(', ');
      const body = rows.slice(1).map((r) => `INSERT INTO ${table} (${cols}) VALUES (${head.map((_, i) => q(r[i])).join(', ')});`);
      if (!body.length) throw new Error(ctx.s('empty'));
      return out(body.join('\n'), ctx.s('rows') + ': ' + body.length, { name: `${table}.sql`, kv: [[ctx.s('rows'), String(body.length)]] });
    },
  }),
};
