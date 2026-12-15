/* tools/dev/code4.mjs — CSS units, id and hash shapes, make and npm files, comments, forms, SELECT. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);

const HASHES = [
  [8, 'CRC-32 or FNV-1a 32'], [16, 'CRC-64 or xxHash-64'], [32, 'MD5 or NTLM'],
  [40, 'SHA-1 or RIPEMD-160'], [56, 'SHA-224'], [64, 'SHA-256 or BLAKE2s'],
  [96, 'SHA-384'], [128, 'SHA-512 or BLAKE2b'],
];

export const tools = {
  'css-px-to-rem': textTool({
    input: { rows: 2, placeholder: '16' },
    strings: {
      label: F('Pixels', 'بالبكسل'),
      root: F('Root font size (px)', 'حجم خط الجذر (بكسل)'),
      rem: F('In rem', 'بالـ rem'),
      em: F('As a ratio', 'كنسبة'),
      bad: F('Use a number of pixels', 'استخدم عدداً من البكسلات'),
    },
    options: [{ name: 'root', type: 'number', value: 16, min: 1, max: 100, label: F('Root font size (px)', 'حجم خط الجذر (بكسل)') }],
    run(text, o, ctx) {
      const px = Number(String(text).trim().replace(/px$/i, ''));
      if (Number.isNaN(px)) throw new Error(ctx.s('bad'));
      const root = Number(o.root) || 16;
      const rem = Math.round((px / root) * 1e4) / 1e4;
      return out(`${rem}rem`, ctx.s('rem') + ': ' + rem + 'rem', {
        name: 'rem.txt',
        kv: [[ctx.s('rem'), `${rem}rem`], [ctx.s('em'), String(rem)]],
      });
    },
  }),

  'uuid-version-detect': textTool({
    input: { rows: 2, placeholder: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' },
    strings: {
      label: F('Paste a UUID', 'الصق UUID'),
      version: F('Version', 'الإصدار'),
      variant: F('Variant', 'النوع'),
      bad: F('That is not a UUID', 'هذا ليس UUID'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim().toLowerCase();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(raw)) throw new Error(ctx.s('bad'));
      const version = raw[14];
      const variant = '89ab'.includes(raw[19]) ? 'RFC 4122' : 'reserved or non-standard';
      return out(`v${version}`, ctx.s('version') + ': ' + version, { name: 'uuid.txt', kv: [[ctx.s('version'), `v${version}`], [ctx.s('variant'), variant]] });
    },
  }),

  'hash-type-detect': textTool({
    input: { rows: 2, placeholder: '5d41402abc4b2a76b9719d911017c592' },
    strings: {
      label: F('Paste a hash', 'الصق بصمة'),
      length: F('Length', 'الطول'),
      likely: F('It could be', 'قد يكون'),
      bad: F('That is not a hex hash', 'هذه ليست بصمة ست عشرية'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim().toLowerCase();
      if (!/^[0-9a-f]+$/.test(raw)) throw new Error(ctx.s('bad'));
      const match = HASHES.find(([len]) => len === raw.length);
      const likely = match ? match[1] : 'none of the common hashes';
      return out(likely, ctx.s('likely') + ': ' + likely, { name: 'hash.txt', kv: [[ctx.s('length'), String(raw.length)], [ctx.s('likely'), likely]] });
    },
  }),

  'makefile-targets': textTool({
    input: { rows: 10, placeholder: 'build:\n\tgo build\n\ntest:\n\tgo test' },
    strings: {
      label: F('Paste a Makefile', 'الصق ملف Makefile'),
      targets: F('Targets', 'الأهداف'),
      empty: F('No targets found', 'لم أجد أهدافاً'),
    },
    run(text, o, ctx) {
      const found = [];
      for (const line of linesOf(text)) {
        const m = line.match(/^([A-Za-z0-9_.-]+)\s*:(?!=)/);
        if (m && !line.startsWith('\t') && !m[1].startsWith('.')) found.push(m[1]);
      }
      const list = [...new Set(found)];
      if (!list.length) throw new Error(ctx.s('empty'));
      return out(list.join('\n'), ctx.s('targets') + ': ' + list.length, { name: 'targets.txt', kv: [[ctx.s('targets'), String(list.length)]] });
    },
  }),

  'npm-scripts': textTool({
    input: { rows: 10, placeholder: '{"scripts": {"dev": "vite", "test": "vitest"}}' },
    strings: {
      label: F('Paste a package.json', 'الصق ملف package.json'),
      scripts: F('Scripts', 'الأوامر'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      none: F('No scripts in that file', 'لا أوامر في هذا الملف'),
    },
    run(text, o, ctx) {
      let pkg;
      try { pkg = JSON.parse(String(text)); } catch { throw new Error(ctx.s('bad')); }
      const scripts = pkg && pkg.scripts;
      if (!scripts || !Object.keys(scripts).length) throw new Error(ctx.s('none'));
      const body = Object.entries(scripts).map(([k, v]) => `${k.padEnd(16)} ${v}`).join('\n');
      return out(body, ctx.s('scripts') + ': ' + Object.keys(scripts).length, { name: 'scripts.txt', kv: [[ctx.s('scripts'), String(Object.keys(scripts).length)]] });
    },
  }),

  'html-duplicate-ids': textTool({
    input: { rows: 8, placeholder: '<div id="a"></div><p id="a"></p>' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      dupes: F('Repeated ids', 'المعرّفات المتكررة'),
      ids: F('Ids found', 'المعرّفات الموجودة'),
      none: F('No repeated ids, which is correct', 'لا معرّفات متكررة، وهذا صحيح'),
      empty: F('No ids found at all', 'لا معرّفات على الإطلاق'),
    },
    run(text, o, ctx) {
      const counts = new Map();
      const re = /\bid\s*=\s*("([^"]*)"|'([^']*)')/gi;
      let m;
      while ((m = re.exec(String(text)))) {
        const id = m[2] ?? m[3] ?? '';
        if (id) counts.set(id, (counts.get(id) || 0) + 1);
      }
      if (!counts.size) throw new Error(ctx.s('empty'));
      const dupes = [...counts.entries()].filter(([, n]) => n > 1);
      const body = dupes.length ? dupes.map(([id, n]) => `${n}x  ${id}`).join('\n') : ctx.s('none');
      return out(body, ctx.s('dupes') + ': ' + dupes.length, { name: 'ids.txt', kv: [[ctx.s('ids'), String(counts.size)], [ctx.s('dupes'), String(dupes.length)]] });
    },
  }),

  'js-strip-comments': textTool({
    input: { rows: 10, placeholder: 'const a = 1; // note\n/* block */' },
    strings: {
      label: F('Paste JavaScript', 'الصق JavaScript'),
      removed: F('Comments removed', 'التعليقات المحذوفة'),
      empty: F('Nothing left after stripping comments', 'لم يبق شيء بعد حذف التعليقات'),
    },
    run(text, o, ctx) {
      const src = String(text);
      let out2 = '';
      let i = 0, removed = 0;
      while (i < src.length) {
        const c = src[i];
        if (c === '"' || c === "'" || c === '`') {
          let j = i + 1;
          while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; }
          out2 += src.slice(i, j + 1);
          i = j + 1;
          continue;
        }
        if (c === '/' && src[i + 1] === '/') {
          while (i < src.length && src[i] !== '\n') i++;
          removed++;
          continue;
        }
        if (c === '/' && src[i + 1] === '*') {
          i += 2;
          while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
          i += 2;
          removed++;
          continue;
        }
        out2 += c;
        i++;
      }
      const body = out2.replace(/\n{3,}/g, '\n\n').trim();
      if (!body) throw new Error(ctx.s('empty'));
      return out(body, ctx.s('removed') + ': ' + removed, { name: 'code.js', kv: [[ctx.s('removed'), String(removed)]] });
    },
  }),

  'html-form-actions': textTool({
    input: { rows: 8, placeholder: '<form action="/save" method="post">' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      forms: F('Forms', 'النماذج'),
      empty: F('No forms found', 'لم أجد نماذج'),
    },
    run(text, o, ctx) {
      const rows = [];
      const re = /<form\b([^>]*)>/gi;
      let m;
      while ((m = re.exec(String(text)))) {
        const attrs = m[1];
        const pickAttr = (name, fallback) => {
          const found = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
          return found ? (found[2] ?? found[3] ?? fallback) : fallback;
        };
        rows.push(`${pickAttr('method', 'get').toUpperCase().padEnd(6)} ${pickAttr('action', '(none)')}`);
      }
      if (!rows.length) throw new Error(ctx.s('empty'));
      return out(rows.join('\n'), ctx.s('forms') + ': ' + rows.length, { name: 'forms.txt', kv: [[ctx.s('forms'), String(rows.length)]] });
    },
  }),

  'sql-select-build': textTool({
    input: { rows: 6, placeholder: 'id, name, email' },
    strings: {
      label: F('Columns, comma separated', 'الأعمدة، مفصولة بفواصل'),
      table: F('Table', 'الجدول'),
      where: F('WHERE (optional)', 'شرط WHERE (اختياري)'),
      order: F('ORDER BY (optional)', 'الترتيب ORDER BY (اختياري)'),
      limit: F('LIMIT (0 = none)', 'الحد LIMIT (0 = بدون)'),
      query: F('Query', 'الاستعلام'),
      notable: F('Write a table name with letters, digits and underscores', 'اكتب اسم جدول بحروف وأرقام وشرطة سفلية'),
      nocols: F('Write at least one column', 'اكتب عموداً واحداً على الأقل'),
    },
    options: [
      { name: 'table', type: 'text', value: 'users', label: F('Table', 'الجدول') },
      { name: 'where', type: 'text', value: '', label: F('WHERE (optional)', 'شرط WHERE') },
      { name: 'order', type: 'text', value: '', label: F('ORDER BY (optional)', 'الترتيب') },
      { name: 'limit', type: 'number', value: 0, min: 0, max: 100000, label: F('LIMIT (0 = none)', 'الحد') },
    ],
    run(text, o, ctx) {
      const table = String(o.table || '').trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) throw new Error(ctx.s('notable'));
      const cols = String(text).split(',').map((c) => c.trim()).filter(Boolean);
      if (!cols.length) throw new Error(ctx.s('nocols'));
      let q = `SELECT ${cols.join(', ')}\nFROM ${table}`;
      const where = String(o.where || '').trim();
      if (where) q += `\nWHERE ${where.replace(/^where\s+/i, '')}`;
      const order = String(o.order || '').trim();
      if (order) q += `\nORDER BY ${order.replace(/^order\s+by\s+/i, '')}`;
      const limit = Number(o.limit) || 0;
      if (limit > 0) q += `\nLIMIT ${limit}`;
      return out(`${q};`, ctx.s('query'), { name: 'select.sql', kv: [[ctx.s('table'), table], [ctx.s('query'), String(cols.length) + ' cols']] });
    },
  }),
};
