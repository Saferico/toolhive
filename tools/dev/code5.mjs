/* tools/dev/code5.mjs — HTML parts, JS imports, SQL statements, base64 padding, headers, branch names. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);
const attr = (attrs, name) => {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[2] ?? m[3] ?? '') : '';
};
const findAll = (html, tag, name) => {
  const found = [];
  const re = new RegExp(`<${tag}\\b([^>]*)>`, 'gi');
  let m;
  while ((m = re.exec(html))) {
    const v = attr(m[1], name);
    if (v) found.push(v);
  }
  return found;
};

export const tools = {
  'html-input-types': textTool({
    input: { rows: 8, placeholder: '<input type="email"><input type="text">' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      types: F('Input types', 'أنواع الحقول'),
      inputs: F('Inputs', 'الحقول'),
      empty: F('No inputs found', 'لم أجد حقولاً'),
    },
    run(text, o, ctx) {
      const html = String(text);
      const counts = new Map();
      const re = /<input\b([^>]*)>/gi;
      let m;
      while ((m = re.exec(html))) {
        const type = (attr(m[1], 'type') || 'text').toLowerCase();
        counts.set(type, (counts.get(type) || 0) + 1);
      }
      if (!counts.size) throw new Error(ctx.s('empty'));
      const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      return out(rows.map(([t, n]) => `${t.padEnd(12)} ${n}`).join('\n'), ctx.s('types') + ': ' + rows.length, {
        name: 'input-types.txt',
        kv: [[ctx.s('types'), String(rows.length)], [ctx.s('inputs'), String([...counts.values()].reduce((a, b) => a + b, 0))]],
      });
    },
  }),

  'html-script-srcs': textTool({
    input: { rows: 8, placeholder: '<script src="/app.js"></script>' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      scripts: F('Script sources', 'مصادر السكربتات'),
      empty: F('No script sources found', 'لم أجد مصادر سكربتات'),
    },
    run(text, o, ctx) {
      const list = findAll(String(text), 'script', 'src');
      if (!list.length) throw new Error(ctx.s('empty'));
      return out(list.join('\n'), ctx.s('scripts') + ': ' + list.length, { name: 'scripts.txt', kv: [[ctx.s('scripts'), String(list.length)]] });
    },
  }),

  'html-link-hrefs': textTool({
    input: { rows: 8, placeholder: '<link rel="stylesheet" href="/a.css">' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      links: F('Link targets', 'أهداف الروابط'),
      empty: F('No link tags found', 'لم أجد وسوم link'),
    },
    run(text, o, ctx) {
      const list = findAll(String(text), 'link', 'href');
      if (!list.length) throw new Error(ctx.s('empty'));
      return out(list.join('\n'), ctx.s('links') + ': ' + list.length, { name: 'links.txt', kv: [[ctx.s('links'), String(list.length)]] });
    },
  }),

  'html-meta-robots': textTool({
    input: { rows: 8, placeholder: '<meta name="robots" content="noindex, nofollow">' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      content: F('Robots content', 'محتوى robots'),
      none: F('No robots meta tag, so the page is indexable', 'لا وسم robots، فالصفحة قابلة للفهرسة'),
      directives: F('Directives', 'التوجيهات'),
    },
    run(text, o, ctx) {
      const html = String(text);
      const m = html.match(/<meta\b[^>]*name\s*=\s*("robots"|'robots')[^>]*>/i);
      const content = m ? attr(m[0], 'content') : '';
      const body = content || ctx.s('none');
      const parts = content ? content.split(',').map((s) => s.trim()).filter(Boolean) : [];
      return out(body, ctx.s('content') + ': ' + body, { name: 'robots.txt', kv: [[ctx.s('content'), body], [ctx.s('directives'), String(parts.length)]] });
    },
  }),

  'js-imports-list': textTool({
    input: { rows: 10, placeholder: "import x from './x.js';\nimport { a } from 'lib';" },
    strings: {
      label: F('Paste JavaScript', 'الصق JavaScript'),
      modules: F('Imported modules', 'الوحدات المستوردة'),
      empty: F('No imports found', 'لم أجد استيرادات'),
    },
    run(text, o, ctx) {
      const list = [];
      const re = /(?:^|\n)\s*import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
      let m;
      while ((m = re.exec(String(text)))) list.push(m[1]);
      if (!list.length) throw new Error(ctx.s('empty'));
      return out(list.join('\n'), ctx.s('modules') + ': ' + list.length, { name: 'imports.txt', kv: [[ctx.s('modules'), String(list.length)]] });
    },
  }),

  'sql-insert-build': textTool({
    input: { rows: 8, placeholder: 'id=1\nname=Ali' },
    strings: {
      label: F('One column=value per line', 'عمود=قيمة في كل سطر'),
      table: F('Table', 'الجدول'),
      query: F('INSERT statement', 'أمر INSERT'),
      cols: F('Columns', 'الأعمدة'),
      empty: F('No column=value lines found', 'لم أجد أسطر عمود=قيمة'),
      notable: F('Write a table name with letters, digits and underscores', 'اكتب اسم جدول بحروف وأرقام وشرطة سفلية'),
    },
    options: [{ name: 'table', type: 'text', value: 'my_table', label: F('Table', 'الجدول') }],
    run(text, o, ctx) {
      const table = String(o.table || '').trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) throw new Error(ctx.s('notable'));
      const pairs = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
        const i = l.indexOf('=');
        return i < 0 ? null : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      }).filter((p) => p && p[0]);
      if (!pairs.length) throw new Error(ctx.s('empty'));
      const q = (v) => (/^-?\d+(\.\d+)?$/.test(v) ? v : `'${v.replace(/'/g, "''")}'`);
      const body = `INSERT INTO ${table} (${pairs.map(([k]) => k).join(', ')})\nVALUES (${pairs.map(([, v]) => q(v)).join(', ')});`;
      return out(body, ctx.s('cols') + ': ' + pairs.length, { name: 'insert.sql', kv: [[ctx.s('cols'), String(pairs.length)]] });
    },
  }),

  'sql-update-build': textTool({
    input: { rows: 8, placeholder: 'name=Ali\ncity=Cairo' },
    strings: {
      label: F('One column=value per line, then the WHERE value', 'عمود=قيمة في كل سطر، ثم قيمة الشرط'),
      table: F('Table', 'الجدول'),
      where: F('WHERE clause, like id = 1', 'شرط WHERE، مثل id = 1'),
      query: F('UPDATE statement', 'أمر UPDATE'),
      sets: F('Columns set', 'الأعمدة المضبوطة'),
      empty: F('No column=value lines found', 'لم أجد أسطر عمود=قيمة'),
      notable: F('Write a table name with letters, digits and underscores', 'اكتب اسم جدول بحروف وأرقام وشرطة سفلية'),
      nowhere: F('Write the WHERE clause, so the update is not accidental', 'اكتب شرط WHERE حتى لا يكون التحديث عشوائياً'),
    },
    options: [
      { name: 'table', type: 'text', value: 'my_table', label: F('Table', 'الجدول') },
      { name: 'where', type: 'text', value: 'id = 1', label: F('WHERE clause', 'شرط WHERE') },
    ],
    run(text, o, ctx) {
      const table = String(o.table || '').trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) throw new Error(ctx.s('notable'));
      const where = String(o.where || '').trim().replace(/^where\s+/i, '');
      if (!where) throw new Error(ctx.s('nowhere'));
      const pairs = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
        const i = l.indexOf('=');
        return i < 0 ? null : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      }).filter((p) => p && p[0]);
      if (!pairs.length) throw new Error(ctx.s('empty'));
      const q = (v) => (/^-?\d+(\.\d+)?$/.test(v) ? v : `'${v.replace(/'/g, "''")}'`);
      const body = `UPDATE ${table}\nSET ${pairs.map(([k, v]) => `${k} = ${q(v)}`).join(',\n    ')}\nWHERE ${where};`;
      return out(body, ctx.s('sets') + ': ' + pairs.length, { name: 'update.sql', kv: [[ctx.s('sets'), String(pairs.length)]] });
    },
  }),

  'base64-padding-fix': textTool({
    input: { rows: 4, placeholder: 'SGVsbG8' },
    strings: {
      label: F('Paste base64 that may be missing padding', 'الصق base64 قد تنقصه الحشوة'),
      fixed: F('Padded base64', 'base64 بعد الحشو'),
      added: F('Padding added', 'الحشوة المضافة'),
      empty: F('Nothing to fix', 'لا شيء لإصلاحه'),
      bad: F('That is not base64', 'هذا ليس base64'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim().replace(/\s+/g, '');
      if (!raw) throw new Error(ctx.s('empty'));
      if (!/^[A-Za-z0-9+/=_-]+$/.test(raw)) throw new Error(ctx.s('bad'));
      const bare = raw.replace(/=+$/, '');
      const need = (4 - (bare.length % 4)) % 4;
      const body = bare + '='.repeat(need);
      return out(body, ctx.s('added') + ': ' + need, { name: 'base64.txt', kv: [[ctx.s('added'), String(need)], [ctx.s('fixed'), body]] });
    },
  }),

  'http-header-value': textTool({
    input: { rows: 8, placeholder: 'Content-Type: text/html\nCache-Control: no-store' },
    strings: {
      label: F('Paste headers, one per line', 'الصق الترويسات، سطراً لكل واحد'),
      name: F('Header to read', 'الترويسة المطلوب قراءتها'),
      value: F('Value', 'القيمة'),
      count: F('Headers', 'الترويسات'),
      none: F('That header is not in the list', 'هذه الترويسة غير موجودة'),
    },
    options: [{ name: 'name', type: 'text', value: 'content-type', label: F('Header to read', 'الترويسة المطلوب قراءتها') }],
    run(text, o, ctx) {
      const rows = linesOf(text).map((l) => l.trim()).filter(Boolean);
      const name = String(o.name || '').trim().toLowerCase();
      const hit = rows.find((l) => l.split(':')[0].trim().toLowerCase() === name);
      if (!hit) throw new Error(ctx.s('none'));
      const value = hit.slice(hit.indexOf(':') + 1).trim();
      return out(value, ctx.s('value') + ': ' + value, { name: 'header.txt', kv: [[ctx.s('value'), value], [ctx.s('count'), String(rows.length)]] });
    },
  }),

  'git-branch-name': textTool({
    input: { rows: 2, placeholder: 'Add login page!' },
    strings: {
      label: F('Paste the change you are making', 'الصق التغيير الذي تعمله'),
      prefix: F('Prefix', 'البادئة'),
      branch: F('Branch name', 'اسم الفرع'),
      empty: F('Nothing to name', 'لا شيء لتسميته'),
      bad: F('That produced an empty branch name', 'أنتج ذلك اسماً فارغاً'),
    },
    options: [{ name: 'prefix', type: 'text', value: 'feat/', label: F('Prefix', 'البادئة') }],
    run(text, o, ctx) {
      const slug = String(text).trim().toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
        .replace(/-+$/, '');
      if (!slug) throw new Error(ctx.s('bad'));
      const body = `${String(o.prefix || '')}${slug}`;
      return out(body, ctx.s('branch') + ': ' + body, { name: 'branch.txt', kv: [[ctx.s('branch'), body]] });
    },
  }),
};
