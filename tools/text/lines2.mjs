/* tools/text/lines2.mjs — list work: sort, quote, comment, align, reverse, chunk. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);

export const tools = {
  'sort-words': textTool({
    input: { rows: 6, placeholder: 'pear apple fig apple' },
    strings: {
      label: F('Paste words or a whole paragraph', 'الصق كلمات أو فقرة كاملة'),
      count: F('Words', 'الكلمات'),
      dedupe: F('Remove duplicates', 'احذف المكرر'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    options: [{ name: 'dedupe', type: 'checkbox', value: false, label: F('Remove duplicates', 'احذف المكرر') }],
    run(text, o, ctx) {
      const words = String(text).split(/\s+/).filter(Boolean);
      if (!words.length) throw new Error(ctx.s('empty'));
      const list = o.dedupe ? [...new Set(words)] : words;
      const sorted = list.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
      return out(sorted.join('\n'), ctx.s('count', { n: sorted.length }), { name: 'words.txt', kv: [[ctx.s('count'), String(sorted.length)]] });
    },
  }),

  'sort-by-last-name': textTool({
    input: { rows: 8, placeholder: 'Ali Hassan\nSara Fouad\nOmar Adel' },
    strings: {
      label: F('One full name per line', 'اسم كامل في كل سطر'),
      count: F('Names', 'الأسماء'),
      order: F('Order', 'الترتيب'),
      asc: F('A to Z', 'من الألف إلى الياء'),
      desc: F('Z to A', 'من الياء إلى الألف'),
      empty: F('No names found', 'لم أجد أسماء'),
    },
    options: [{
      name: 'order', type: 'select', value: 'asc', label: F('Order', 'الترتيب'),
      options: [{ value: 'asc', label: F('A to Z', 'من الألف إلى الياء') }, { value: 'desc', label: F('Z to A', 'من الياء إلى الألف') }],
    }],
    run(text, o, ctx) {
      const names = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (!names.length) throw new Error(ctx.s('empty'));
      const surname = (n) => n.split(/\s+/).slice(-1)[0].toLowerCase();
      const sorted = [...names].sort((a, b) => surname(a).localeCompare(surname(b)) || a.localeCompare(b));
      if ((o.order || 'asc') === 'desc') sorted.reverse();
      return out(sorted.join('\n'), ctx.s('count', { n: sorted.length }), { name: 'names.txt', kv: [[ctx.s('count'), String(sorted.length)]] });
    },
  }),

  'comma-separate-lines': textTool({
    input: { rows: 8, placeholder: 'ali\nsara\nomar' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      quote: F('Wrap in', 'ضع بين'),
      none: F('Nothing', 'بدون'),
      single: F('Single quotes', 'علامات مفردة'),
      double: F('Double quotes', 'علامات مزدوجة'),
      items: F('Items', 'العناصر'),
      empty: F('No items found', 'لم أجد عناصر'),
    },
    options: [{
      name: 'quote', type: 'select', value: 'none', label: F('Wrap in', 'ضع بين'),
      options: [{ value: 'none', label: F('Nothing', 'بدون') }, { value: 'single', label: F('Single quotes', 'علامات مفردة') }, { value: 'double', label: F('Double quotes', 'علامات مزدوجة') }],
    }],
    run(text, o, ctx) {
      const items = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (!items.length) throw new Error(ctx.s('empty'));
      const q = o.quote || 'none';
      const wrap = (s) => (q === 'single' ? `'${s.replace(/'/g, "''")}'` : q === 'double' ? `"${s.replace(/"/g, '""')}"` : s);
      return out(items.map(wrap).join(', '), ctx.s('items', { n: items.length }), { name: 'list.txt', kv: [[ctx.s('items'), String(items.length)]] });
    },
  }),

  'lines-to-quotes': textTool({
    input: { rows: 8, placeholder: 'first line\nsecond line' },
    strings: {
      label: F('One line per item', 'سطر لكل عنصر'),
      count: F('Lines', 'الأسطر'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    run(text, o, ctx) {
      const items = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (!items.length) throw new Error(ctx.s('empty'));
      const body = items.map((s) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}",`).join('\n');
      return out(body, ctx.s('count', { n: items.length }), { name: 'quoted.txt', kv: [[ctx.s('count'), String(items.length)]] });
    },
  }),

  'find-longest-line': textTool({
    input: { rows: 8, placeholder: 'a short line\nthe longest line in the file' },
    strings: {
      label: F('Paste your text', 'الصق نصك'),
      longest: F('Longest line', 'أطول سطر'),
      length: F('Characters', 'الأحرف'),
      number: F('Line number', 'رقم السطر'),
      lines: F('Lines', 'الأسطر'),
      empty: F('Nothing to measure', 'لا شيء لقياسه'),
    },
    run(text, o, ctx) {
      const rows = linesOf(text);
      if (!String(text).length) throw new Error(ctx.s('empty'));
      let best = -1, at = 0;
      rows.forEach((l, i) => { if (l.length > best) { best = l.length; at = i; } });
      return out(rows[at], ctx.s('length', { n: best }), {
        name: 'longest.txt',
        kv: [[ctx.s('longest'), rows[at]], [ctx.s('length'), String(best)], [ctx.s('number'), String(at + 1)], [ctx.s('lines'), String(rows.length)]],
      });
    },
  }),

  'count-occurrences': textTool({
    input: { rows: 8, placeholder: 'Paste the text to search' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      needle: F('Word or phrase to count', 'الكلمة أو العبارة المطلوب عدّها'),
      count: F('Occurrences', 'مرات الظهور'),
      linesHit: F('Lines containing it', 'الأسطر التي تحتويه'),
      case: F('Match case', 'مطابقة حالة الأحرف'),
      empty: F('Type a word or phrase to count', 'اكتب كلمة أو عبارة لعدّها'),
      chars: F('Characters', 'الأحرف'),
    },
    options: [
      { name: 'needle', type: 'text', value: '', label: F('Word or phrase to count', 'الكلمة أو العبارة المطلوب عدّها') },
      { name: 'case', type: 'checkbox', value: true, label: F('Match case', 'مطابقة حالة الأحرف') },
    ],
    run(text, o, ctx) {
      const needle = String(o.needle || '');
      if (!needle) throw new Error(ctx.s('empty'));
      const flags = o.case ? 'g' : 'gi';
      const safe = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const hits = String(text).match(new RegExp(safe, flags)) || [];
      const lineHits = linesOf(text).filter((l) => new RegExp(safe, o.case ? '' : 'i').test(l)).length;
      return out(`${ctx.s('count')}: ${hits.length}\n${ctx.s('linesHit')}: ${lineHits}`, ctx.s('count', { n: hits.length }), {
        name: 'counts.txt',
        kv: [[ctx.s('count'), String(hits.length)], [ctx.s('linesHit'), String(lineHits)], [ctx.s('chars'), String(needle.length)]],
      });
    },
  }),

  'extract-hashtags': textTool({
    input: { rows: 6, placeholder: 'Launch day #startup #egypt #startup' },
    strings: {
      label: F('Paste text with hashtags', 'الصق نصاً يحتوي هاشتاجات'),
      found: F('Hashtags', 'الهاشتاجات'),
      unique: F('Drop duplicates', 'احذف المكرر'),
      none: F('No hashtags found', 'لم أجد هاشتاجات'),
    },
    options: [{ name: 'unique', type: 'checkbox', value: true, label: F('Drop duplicates', 'احذف المكرر') }],
    run(text, o, ctx) {
      const found = String(text).match(/#[\p{L}\p{N}_]+/gu) || [];
      if (!found.length) throw new Error(ctx.s('none'));
      const list = o.unique ? [...new Set(found)] : found;
      return out(list.join('\n'), ctx.s('found', { n: list.length }), { name: 'hashtags.txt', kv: [[ctx.s('found'), String(list.length)]] });
    },
  }),

  'extract-phone-numbers': textTool({
    input: { rows: 6, placeholder: 'Call +20 100 123 4567 or 0100 999 8888' },
    strings: {
      label: F('Paste text with phone numbers', 'الصق نصاً يحتوي أرقام هواتف'),
      found: F('Numbers', 'الأرقام'),
      unique: F('Drop duplicates', 'احذف المكرر'),
      none: F('No phone numbers found', 'لم أجد أرقام هواتف'),
    },
    options: [{ name: 'unique', type: 'checkbox', value: true, label: F('Drop duplicates', 'احذف المكرر') }],
    run(text, o, ctx) {
      const raw = String(text).match(/(?:\+|00)?\d[\d\s().-]{6,}\d/g) || [];
      const clean = raw.map((s) => s.trim()).filter((s) => s.replace(/\D/g, '').length >= 7);
      if (!clean.length) throw new Error(ctx.s('none'));
      const list = o.unique ? [...new Set(clean)] : clean;
      return out(list.join('\n'), ctx.s('found', { n: list.length }), { name: 'phones.txt', kv: [[ctx.s('found'), String(list.length)]] });
    },
  }),

  'extract-ip-addresses': textTool({
    input: { rows: 6, placeholder: '203.0.113.9 and 198.51.100.7' },
    strings: {
      label: F('Paste logs or text', 'الصق سجلات أو نصاً'),
      found: F('Addresses', 'العناوين'),
      unique: F('Drop duplicates', 'احذف المكرر'),
      none: F('No IP addresses found', 'لم أجد عناوين IP'),
    },
    options: [{ name: 'unique', type: 'checkbox', value: true, label: F('Drop duplicates', 'احذف المكرر') }],
    run(text, o, ctx) {
      const v4 = (String(text).match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) || []).filter((ip) => ip.split('.').every((n) => Number(n) <= 255));
      const v6 = String(text).match(/\b(?:[0-9a-f]{1,4}:){2,7}[0-9a-f]{1,4}\b/gi) || [];
      const all = [...v4, ...v6];
      if (!all.length) throw new Error(ctx.s('none'));
      const list = o.unique ? [...new Set(all)] : all;
      return out(list.join('\n'), ctx.s('found', { n: list.length }), { name: 'ips.txt', kv: [[ctx.s('found'), String(list.length)]] });
    },
  }),

  'reverse-lines': textTool({
    input: { rows: 8, placeholder: 'one\ntwo\nthree' },
    strings: {
      label: F('Paste your lines', 'الصق أسطرك'),
      count: F('Lines', 'الأسطر'),
      empty: F('Nothing to reverse', 'لا شيء لعكسه'),
    },
    run(text, o, ctx) {
      const rows = linesOf(text);
      if (!String(text).length) throw new Error(ctx.s('empty'));
      const body = rows.slice().reverse().join('\n');
      return out(body, ctx.s('count', { n: rows.length }), { name: 'reversed.txt', kv: [[ctx.s('count'), String(rows.length)]] });
    },
  }),

  'sort-lines-by-length': textTool({
    input: { rows: 8, placeholder: 'longer line here\nshort\nmid length' },
    strings: {
      label: F('Paste your lines', 'الصق أسطرك'),
      order: F('Order', 'الترتيب'),
      asc: F('Shortest first', 'الأقصر أولاً'),
      desc: F('Longest first', 'الأطول أولاً'),
      count: F('Lines', 'الأسطر'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    options: [{
      name: 'order', type: 'select', value: 'asc', label: F('Order', 'الترتيب'),
      options: [{ value: 'asc', label: F('Shortest first', 'الأقصر أولاً') }, { value: 'desc', label: F('Longest first', 'الأطول أولاً') }],
    }],
    run(text, o, ctx) {
      const rows = linesOf(text).filter((l) => l.trim());
      if (!rows.length) throw new Error(ctx.s('empty'));
      const sorted = [...rows].sort((a, b) => a.length - b.length || a.localeCompare(b));
      if ((o.order || 'asc') === 'desc') sorted.reverse();
      return out(sorted.join('\n'), ctx.s('count', { n: sorted.length }), { name: 'lines.txt', kv: [[ctx.s('count'), String(sorted.length)]] });
    },
  }),

  'lines-to-json-array': textTool({
    input: { rows: 8, placeholder: 'ali\nsara\n3' },
    strings: {
      label: F('One value per line', 'قيمة في كل سطر'),
      items: F('Items', 'العناصر'),
      numbers: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    options: [{ name: 'numbers', type: 'checkbox', value: true, label: F('Turn numbers into numbers', 'حوّل الأرقام إلى أرقام') }],
    run(text, o, ctx) {
      const rows = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const arr = rows.map((r) => (o.numbers && /^-?\d+(\.\d+)?$/.test(r) ? Number(r) : r));
      const body = JSON.stringify(arr, null, 2);
      return out(body, ctx.s('items', { n: arr.length }), { name: 'array.json', kv: [[ctx.s('items'), String(arr.length)]] });
    },
  }),

  'chunk-by-length': textTool({
    input: { rows: 8, placeholder: 'Paste a long text to cut into pieces' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      size: F('Characters per piece', 'الأحرف في كل قطعة'),
      keepWords: F('Break between words only', 'اقطع بين الكلمات فقط'),
      pieces: F('Pieces', 'القطع'),
      empty: F('Nothing to cut', 'لا شيء لقطعه'),
      bad: F('Use a piece size between 10 and 20000', 'استخدم حجماً بين 10 و20000 حرف'),
    },
    options: [
      { name: 'size', type: 'number', value: '280', label: F('Characters per piece', 'الأحرف في كل قطعة') },
      { name: 'keepWords', type: 'checkbox', value: true, label: F('Break between words only', 'اقطع بين الكلمات فقط') },
    ],
    run(text, o, ctx) {
      const src = String(text);
      const size = Number(o.size || 280);
      if (!src.length) throw new Error(ctx.s('empty'));
      if (size < 10 || size > 20000) throw new Error(ctx.s('bad'));
      const chunks = [];
      let rest = src;
      while (rest.length > size) {
        let cut = size;
        if (o.keepWords) {
          const space = rest.lastIndexOf(' ', size);
          if (space > size * 0.5) cut = space;
        }
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trimStart();
      }
      if (rest.length) chunks.push(rest);
      return out(chunks.map((c, i) => `--- ${i + 1} ---\n${c}`).join('\n\n'), ctx.s('pieces', { n: chunks.length }), {
        name: 'chunks.txt', kv: [[ctx.s('pieces'), String(chunks.length)]],
      });
    },
  }),
};

export default tools;
