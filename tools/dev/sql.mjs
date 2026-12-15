/* tools/dev/sql.mjs — tidy a SQL statement, or turn rows into INSERTs. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const KEYWORDS = new Set(`select from where group by order having limit offset insert into values update set delete join left right inner outer full cross on and or not null is in like between as distinct case when then else end create table primary key foreign references default unique index drop alter add column true false union all exists count sum avg min max asc desc returning with`.split(' '));

const NEWLINE = new Set(['select', 'from', 'where', 'group', 'order', 'having', 'limit', 'offset', 'values', 'set', 'on', 'join', 'union', 'returning', 'with']);

export function tokenize(sql) {
  const out = [];
  const s = String(sql);
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '-' && s[i + 1] === '-') {
      let j = s.indexOf('\n', i);
      if (j < 0) j = s.length;
      out.push({ t: 'comment', v: s.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === '/' && s[i + 1] === '*') {
      let j = s.indexOf('*/', i + 2);
      j = j < 0 ? s.length : j + 2;
      out.push({ t: 'comment', v: s.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      let j = i + 1;
      while (j < s.length) {
        if (s[j] === ch) {
          if (s[j + 1] === ch) { j += 2; continue; }
          j += 1;
          break;
        }
        j += 1;
      }
      out.push({ t: 'str', v: s.slice(i, j) });
      i = j;
      continue;
    }
    if (/\s/.test(ch)) { i += 1; continue; }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < s.length && /[A-Za-z0-9_$]/.test(s[j])) j += 1;
      out.push({ t: 'word', v: s.slice(i, j) });
      i = j;
      continue;
    }
    out.push({ t: 'punct', v: ch });
    i += 1;
  }
  return out;
}

export function formatSql(sql) {
  const tokens = tokenize(sql);
  const lines = [];
  let line = '';
  const push = () => { if (line.trim()) lines.push(line.trim()); line = ''; };
  for (let k = 0; k < tokens.length; k++) {
    const tok = tokens[k];
    const lower = tok.t === 'word' ? tok.v.toLowerCase() : '';
    if (tok.t === 'comment') { push(); lines.push(tok.v); continue; }
    const isJoinModifier = ['left', 'right', 'inner', 'outer', 'full', 'cross'].includes(lower)
      && tokens[k + 1] && tokens[k + 1].t === 'word' && tokens[k + 1].v.toLowerCase() === 'join';
    if (tok.t === 'word' && (NEWLINE.has(lower) || isJoinModifier)) push();
    const word = tok.t === 'word' && KEYWORDS.has(lower) ? tok.v.toUpperCase() : tok.v;
    line += word + ' ';
  }
  push();
  return lines
    .map((l) => l.replace(/\s+/g, ' ').replace(/\s+([,;)])/g, '$1').replace(/\(\s+/g, '(').trim())
    .join('\n');
}

function splitCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const quote = (v) => `'${String(v).replace(/'/g, "''")}'`;
const literal = (v) => {
  if (v === null || v === undefined || v === '') return 'NULL';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'object') return quote(JSON.stringify(v));
  // numeric string
  const text = String(v);
  if (/^-?\d+(\.\d+)?$/.test(text)) return text;
  return quote(text);
};

export function rowsToInsert(text, table) {
  const trimmed = text.trim();
  let rows;
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    let data;
    try { data = JSON.parse(trimmed); } catch { throw new Error('BAD_DATA'); }
    const list = Array.isArray(data) ? data : [data];
    if (!list.length || typeof list[0] !== 'object') throw new Error('BAD_DATA');
    const cols = [...new Set(list.flatMap((r) => Object.keys(r || {})))];
    rows = list.map((r) => cols.map((c) => literal(r[c])));
    return { cols, rows };
  }
  const grid = splitCsv(text);
  if (grid.length < 2) throw new Error('BAD_DATA');
  const cols = grid[0].map((c) => c.trim());
  rows = grid.slice(1).map((r) => cols.map((_, i) => literal(r[i] === undefined ? '' : r[i])));
  return { cols, rows };
}

export const tools = {
  'sql-format': {
    strings: {
      label: F('Your SQL', 'استعلام SQL'),
      run: F('Format', 'نسّق'),
      done: F('Formatted {n} lines', 'نُسّق إلى {n} سطراً'),
      empty: F('Paste a statement first', 'الصق استعلاماً أولاً'),
      clauses: F('Clauses', 'الجمل'),
      lines: F('Lines', 'الأسطر'),
      keywords: F('Keywords uppercased', 'كلمات مفتاحية بأحرف كبيرة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'select id, name from users where id=1 order by name desc', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const body = formatSql(text);
          const clauses = body.split('\n').filter((l) => /^[A-Z]/.test(l)).length;
          const words = tokenize(text).filter((t) => t.t === 'word' && KEYWORDS.has(t.v.toLowerCase())).length;
          return {
            text: body,
            note: ctx.s('done', { n: body.split('\n').length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'query.sql' }],
            kv: [
              [ctx.s('lines'), String(body.split('\n').length)],
              [ctx.s('clauses'), String(clauses)],
              [ctx.s('keywords'), String(words)],
            ],
          };
        },
      });
    },
  },
  'sql-insert': {
    strings: {
      label: F('CSV with a header row, or a JSON array of objects', 'CSV بسطر عناوين، أو مصفوفة JSON من الكائنات'),
      run: F('Build the INSERTs', 'أنشئ أوامر INSERT'),
      done: F('{n} rows into {t}', '{n} صفاً إلى {t}'),
      bad: F('Use CSV with a header row, or a JSON array of objects', 'استخدم CSV بسطر عناوين أو مصفوفة JSON من الكائنات'),
      table: F('Table name', 'اسم الجدول'),
      rows: F('Rows', 'الصفوف'),
      cols: F('Columns', 'الأعمدة'),
      bytes: F('Statement size', 'حجم الأوامر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'id,name,active\n1,Ada,true\n2,Linus,false', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'table', type: 'text', value: 'my_table', label: ctx.s('table') }],
        run: (text, o) => {
          const table = String(o.table || 'my_table').replace(/[^\w.]/g, '') || 'my_table';
          let parsed;
          try { parsed = rowsToInsert(text, table); } catch { throw new Error(ctx.s('bad')); }
          const { cols, rows } = parsed;
          if (!rows.length) throw new Error(ctx.s('bad'));
          const head = `INSERT INTO ${table} (${cols.map((c) => c).join(', ')}) VALUES`;
          const body = rows.map((r) => `${head} (${r.join(', ')});`).join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: rows.length, t: table }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: `${table}.sql` }],
            kv: [
              [ctx.s('rows'), String(rows.length)],
              [ctx.s('cols'), String(cols.length)],
              [ctx.s('bytes'), `${body.length} B`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
