/* tools/data/convert2.mjs — JSON to other shapes: XML, an HTML table, a picked subset, stats. */
import { textTool, out, F } from '../_kit.mjs';

const escXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function toXml(value, tag, depth, lines) {
  const pad = '  '.repeat(depth);
  if (Array.isArray(value)) {
    for (const item of value) toXml(item, tag, depth, lines);
    return;
  }
  if (value && typeof value === 'object') {
    lines.push(`${pad}<${tag}>`);
    for (const [k, v] of Object.entries(value)) toXml(v, /^[A-Za-z_][\w.-]*$/.test(k) ? k : 'item', depth + 1, lines);
    lines.push(`${pad}</${tag}>`);
    return;
  }
  if (value === null || value === undefined) lines.push(`${pad}<${tag}/>`);
  else lines.push(`${pad}<${tag}>${escXml(value)}</${tag}>`);
}

function dig(obj, path) {
  return path.split('.').reduce((acc, k) => (acc && typeof acc === 'object' ? acc[k] : undefined), obj);
}

export const tools = {
  'json-to-xml': textTool({
    input: { rows: 8, placeholder: '{"name":"ali","tags":["a","b"]}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      root: F('Root element name', 'اسم العنصر الجذر'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      tags: F('Elements', 'العناصر'),
    },
    options: [{ name: 'root', type: 'text', value: 'root', label: F('Root element name', 'اسم العنصر الجذر') }],
    run(text, o, ctx) {
      let data;
      try { data = JSON.parse(text); } catch { throw new Error(ctx.s('bad')); }
      const root = String(o.root || 'root').replace(/[^\w.-]/g, '') || 'root';
      const lines = [];
      toXml(data, root, 0, lines);
      const body = lines.join('\n');
      return out(body, ctx.s('tags', { n: lines.length }), { name: 'data.xml', kv: [[ctx.s('tags'), String(lines.filter((l) => /^<\w/.test(l.trim())).length)]] });
    },
  }),

  'json-pick': textTool({
    input: { rows: 8, placeholder: '{"id":1,"name":"ali","age":30}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      keys: F('Keys to keep, comma separated (dots reach inside)', 'المفاتيح المطلوبة مفصولة بفواصل (النقطة تدخل للأعماق)'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      noKeys: F('Name at least one key', 'اكتب مفتاحاً واحداً على الأقل'),
      kept: F('Keys kept', 'مفاتيح محفوظة'),
      missing: F('Keys not found', 'مفاتيح غير موجودة'),
    },
    options: [{ name: 'keys', type: 'text', value: '', label: F('Keys to keep, comma separated', 'المفاتيح المطلوبة مفصولة بفواصل') }],
    run(text, o, ctx) {
      let data;
      try { data = JSON.parse(text); } catch { throw new Error(ctx.s('bad')); }
      const keys = String(o.keys || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (!keys.length) throw new Error(ctx.s('noKeys'));
      const rows = Array.isArray(data) ? data : [data];
      const missing = [];
      const picked = rows.map((row) => {
        const o2 = {};
        for (const k of keys) {
          const v = dig(row, k);
          if (v === undefined) { if (!missing.includes(k)) missing.push(k); continue; }
          if (k.includes('.')) {
            const parts = k.split('.');
            let cur = o2;
            parts.slice(0, -1).forEach((p) => { cur[p] = cur[p] || {}; cur = cur[p]; });
            cur[parts[parts.length - 1]] = v;
          } else o2[k] = v;
        }
        return o2;
      });
      const body = JSON.stringify(Array.isArray(data) ? picked : picked[0], null, 2);
      return out(body, ctx.s('kept', { n: keys.length - missing.length }), {
        name: 'picked.json',
        kv: [[ctx.s('kept'), String(keys.length - missing.length)], [ctx.s('missing'), missing.join(', ') || '—']],
      });
    },
  }),

  'json-to-html-table': textTool({
    input: { rows: 8, placeholder: '[{"name":"ali","age":30}]' },
    strings: {
      label: F('Paste a JSON array of objects', 'الصق مصفوفة JSON من كائنات'),
      bad: F('Paste a JSON array of objects', 'الصق مصفوفة JSON من كائنات'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
    },
    run(text, o, ctx) {
      let data;
      try { data = JSON.parse(text); } catch { throw new Error(ctx.s('bad')); }
      if (!Array.isArray(data) || !data.length || data.some((r) => !r || typeof r !== 'object' || Array.isArray(r))) throw new Error(ctx.s('bad'));
      const keys = [...new Set(data.flatMap((r) => Object.keys(r)))];
      const lines = ['<table>', '  <thead>', '    <tr>', ...keys.map((k) => `      <th>${escHtml(k)}</th>`), '    </tr>', '  </thead>', '  <tbody>'];
      for (const row of data) {
        lines.push('    <tr>');
        for (const k of keys) {
          const v = row[k];
          lines.push(`      <td>${v === undefined || v === null ? '' : escHtml(typeof v === 'object' ? JSON.stringify(v) : v)}</td>`);
        }
        lines.push('    </tr>');
      }
      lines.push('  </tbody>', '</table>');
      return out(lines.join('\n'), ctx.s('rows', { n: data.length }), {
        name: 'table.html', kv: [[ctx.s('rows'), String(data.length)], [ctx.s('columns'), String(keys.length)]],
      });
    },
  }),

  'json-stats': textTool({
    input: { rows: 8, placeholder: '{"a":1,"b":{"c":[1,2,3]}}' },
    strings: {
      label: F('Paste JSON', 'الصق JSON'),
      bad: F('That is not valid JSON', 'هذا ليس JSON صالحاً'),
      depth: F('Deepest level', 'أعمق مستوى'),
      keys: F('Keys', 'المفاتيح'),
      values: F('Leaf values', 'القيم النهائية'),
      arrays: F('Arrays', 'المصفوفات'),
      size: F('Size', 'الحجم'),
      type: F('Top level type', 'نوع المستوى الأعلى'),
    },
    run(text, o, ctx) {
      let data;
      try { data = JSON.parse(text); } catch { throw new Error(ctx.s('bad')); }
      let keys = 0, values = 0, arrays = 0, depth = 0;
      const walk = (v, d) => {
        depth = Math.max(depth, d);
        if (Array.isArray(v)) { arrays++; v.forEach((x) => walk(x, d + 1)); return; }
        if (v && typeof v === 'object') {
          for (const [k, x] of Object.entries(v)) { keys++; walk(x, d + 1); }
          return;
        }
        values++;
      };
      walk(data, 1);
      const size = new TextEncoder().encode(text).length;
      const type = Array.isArray(data) ? 'array' : data === null ? 'null' : typeof data;
      return out(`${ctx.s('depth')}: ${depth}`, ctx.s('type'), {
        name: 'stats.txt',
        kv: [[ctx.s('type'), type], [ctx.s('depth'), String(depth)], [ctx.s('keys'), String(keys)], [ctx.s('values'), String(values)], [ctx.s('arrays'), String(arrays)], [ctx.s('size'), `${size} bytes`]],
      });
    },
  }),

  'html-table-to-json': textTool({
    input: { rows: 10, placeholder: '<table><tr><th>name</th><th>age</th></tr><tr><td>ali</td><td>30</td></tr></table>' },
    strings: {
      label: F('Paste HTML that contains a table', 'الصق HTML يحتوي جدولاً'),
      numbers: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      bad: F('No table found in that HTML', 'لم أجد جدولاً في هذا HTML'),
      empty: F('The table has no rows', 'الجدول بلا صفوف'),
    },
    options: [{ name: 'numbers', type: 'checkbox', value: true, label: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام') }],
    run(text, o, ctx) {
      const src = String(text);
      const tableMatch = src.match(/<table[\s\S]*?<\/table>/i);
      if (!tableMatch) throw new Error(ctx.s('bad'));
      const rows = [...tableMatch[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((m) => {
        const cells = [...m[0].matchAll(/<(t[hd])[^>]*>([\s\S]*?)<\/\1>/gi)];
        return cells.map((c) => ({ th: c[1].toLowerCase() === 'th', text: c[2].replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() }));
      }).filter((r) => r.length);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const firstIsHeader = rows[0].every((c) => c.th);
      const keys = firstIsHeader ? rows[0].map((c, i) => c.text || `column${i + 1}`) : rows[0].map((_, i) => `column${i + 1}`);
      const body = (firstIsHeader ? rows.slice(1) : rows).map((r) => {
        const obj = {};
        keys.forEach((k, i) => {
          const raw = r[i] ? r[i].text : '';
          obj[k] = o.numbers !== false && /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw;
        });
        return obj;
      });
      return out(JSON.stringify(body, null, 2), ctx.s('rows', { n: body.length }), {
        name: 'table.json', kv: [[ctx.s('rows'), String(body.length)], [ctx.s('columns'), String(keys.length)]],
      });
    },
  }),

  'xml-minify': textTool({
    input: { rows: 10, placeholder: '<root>\n  <item>1</item>\n</root>' },
    strings: {
      label: F('Paste XML', 'الصق XML'),
      saved: F('Saved', 'وفرت'),
      before: F('Before', 'قبل'),
      after: F('After', 'بعد'),
      empty: F('Nothing to minify', 'لا شيء لتصغيره'),
    },
    run(text, o, ctx) {
      const src = String(text);
      if (!src.trim()) throw new Error(ctx.s('empty'));
      const body = src
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/>\s+</g, '><')
        .trim();
      const before = new TextEncoder().encode(src).length;
      const after = new TextEncoder().encode(body).length;
      return out(body, ctx.s('saved', { n: before - after }), {
        name: 'minified.xml', kv: [[ctx.s('before'), `${before} bytes`], [ctx.s('after'), `${after} bytes`], [ctx.s('saved'), `${before - after} bytes`]],
      });
    },
  }),
};

export default tools;
