/* tools/text/clean2.mjs — text housekeeping: comments, quotes, filters, Arabic, boxes. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);

export const tools = {
  'remove-html-comments': textTool({
    input: { rows: 8, placeholder: '<p>hi</p><!-- old note --><p>bye</p>' },
    strings: {
      label: F('Paste HTML', 'الصق HTML'),
      removed: F('Comments removed', 'تعليقات محذوفة'),
      empty: F('Nothing to clean', 'لا شيء لتنظيفه'),
    },
    run(text, o, ctx) {
      const src = String(text);
      if (!src.trim()) throw new Error(ctx.s('empty'));
      let n = 0;
      const body = src.replace(/<!--[\s\S]*?-->/g, () => { n++; return ''; }).replace(/\n{3,}/g, '\n\n').trim();
      return out(body, ctx.s('removed', { n }), { name: 'clean.html', kv: [[ctx.s('removed'), String(n)]] });
    },
  }),

  'extract-quoted': textTool({
    input: { rows: 8, placeholder: 'He said "hello" and she said \'bye\'.' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      found: F('Quoted strings', 'النصوص المقتبسة'),
      unique: F('Drop duplicates', 'احذف المكرر'),
      none: F('No quoted strings found', 'لم أجد نصوصاً مقتبسة'),
    },
    options: [{ name: 'unique', type: 'checkbox', value: false, label: F('Drop duplicates', 'احذف المكرر') }],
    run(text, o, ctx) {
      const found = [...String(text).matchAll(/"([^"\n]*)"|'([^'\n]*)'|«([^»\n]*)»|“([^”\n]*)”/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]).filter((s) => s !== undefined);
      if (!found.length) throw new Error(ctx.s('none'));
      const list = o.unique ? [...new Set(found)] : found;
      return out(list.join('\n'), ctx.s('found', { n: list.length }), { name: 'quotes.txt', kv: [[ctx.s('found'), String(list.length)]] });
    },
  }),

  'filter-lines': textTool({
    input: { rows: 8, placeholder: 'error: disk full\ninfo: started\ninfo: retry' },
    strings: {
      label: F('Paste your lines', 'الصق أسطرك'),
      mode: F('Keep or drop', 'أبقِ أو احذف'),
      keep: F('Keep lines that match', 'أبقِ الأسطر المطابقة'),
      drop: F('Drop lines that match', 'احذف الأسطر المطابقة'),
      needle: F('Text to look for', 'النص المطلوب البحث عنه'),
      case: F('Match case', 'مطابقة حالة الأحرف'),
      kept: F('Lines kept', 'أسطر محفوظة'),
      dropped: F('Lines dropped', 'أسطر محذوفة'),
      noNeedle: F('Type the text to look for', 'اكتب النص المطلوب البحث عنه'),
    },
    options: [
      { name: 'mode', type: 'select', value: 'keep', label: F('Keep or drop', 'أبقِ أو احذف'), options: [{ value: 'keep', label: F('Keep lines that match', 'أبقِ الأسطر المطابقة') }, { value: 'drop', label: F('Drop lines that match', 'احذف الأسطر المطابقة') }] },
      { name: 'needle', type: 'text', value: '', label: F('Text to look for', 'النص المطلوب البحث عنه') },
      { name: 'case', type: 'checkbox', value: false, label: F('Match case', 'مطابقة حالة الأحرف') },
    ],
    run(text, o, ctx) {
      const needle = String(o.needle || '');
      if (!needle) throw new Error(ctx.s('noNeedle'));
      const rows = linesOf(text);
      const hit = (l) => (o.case ? l.includes(needle) : l.toLowerCase().includes(needle.toLowerCase()));
      const kept = rows.filter((l) => (o.mode === 'drop' ? !hit(l) : hit(l)));
      return out(kept.join('\n'), ctx.s('kept', { n: kept.length }), {
        name: 'filtered.txt', kv: [[ctx.s('kept'), String(kept.length)], [ctx.s('dropped'), String(rows.length - kept.length)]],
      });
    },
  }),

  'text-to-html-paragraphs': textTool({
    input: { rows: 8, placeholder: 'First paragraph.\n\nSecond paragraph with <brackets>.' },
    strings: {
      label: F('Paste plain text', 'الصق نصاً عادياً'),
      paragraphs: F('Paragraphs', 'الفقرات'),
      escape: F('Escape HTML characters', 'شفّر أحرف HTML'),
      empty: F('Nothing to convert', 'لا شيء لتحويله'),
    },
    options: [{ name: 'escape', type: 'checkbox', value: true, label: F('Escape HTML characters', 'شفّر أحرف HTML') }],
    run(text, o, ctx) {
      const src = String(text).trim();
      if (!src) throw new Error(ctx.s('empty'));
      const esc = (s) => (o.escape !== false ? s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : s);
      const paras = src.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      const body = paras.map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n');
      return out(body, ctx.s('paragraphs', { n: paras.length }), { name: 'paragraphs.html', kv: [[ctx.s('paragraphs'), String(paras.length)]] });
    },
  }),

  'text-to-markdown-table': textTool({
    input: { rows: 8, placeholder: 'name,age\nali,30\nsara,28' },
    strings: {
      label: F('Paste rows separated by commas, tabs or pipes', 'الصق صفوفاً مفصولة بفواصل أو جدولة أو خطوط'),
      rows: F('Rows', 'الصفوف'),
      columns: F('Columns', 'الأعمدة'),
      empty: F('No rows found', 'لم أجد صفوفاً'),
    },
    run(text, o, ctx) {
      const rows = linesOf(text).map((l) => l.trim()).filter(Boolean)
        .map((l) => l.split(/\s*[,\t|]\s*/).map((c) => c.replace(/\|/g, '\\|')));
      if (!rows.length) throw new Error(ctx.s('empty'));
      const width = Math.max(...rows.map((r) => r.length));
      const padded = rows.map((r) => [...r, ...Array(width - r.length).fill('')]);
      const body = [
        `| ${padded[0].join(' | ')} |`,
        `| ${padded[0].map(() => '---').join(' | ')} |`,
        ...padded.slice(1).map((r) => `| ${r.join(' | ')} |`),
      ].join('\n');
      return out(body, ctx.s('rows', { n: padded.length }), { name: 'table.md', kv: [[ctx.s('rows'), String(padded.length)], [ctx.s('columns'), String(width)]] });
    },
  }),

  'arabic-normalize': textTool({
    input: { rows: 6, placeholder: 'اَلْعَرَبِيَّةُ ٣٠' },
    strings: {
      label: F('Paste Arabic text', 'الصق نصاً عربياً'),
      tashkeel: F('Remove the short vowels (tashkeel)', 'أزل التشكيل'),
      alef: F('Unify alef forms to ا', 'وحّد أشكال الألف إلى ا'),
      yaa: F('Unify ي and ى to ي', 'وحّد ي وى إلى ي'),
      taa: F('Unify ة to ه', 'وحّد ة إلى ه'),
      tatweel: F('Remove the stretching kashida', 'أزل التطويل'),
      digits: F('Convert ٠١٢ to 012', 'حوّل ٠١٢ إلى 012'),
      changed: F('Characters changed', 'أحرف متغيرة'),
      empty: F('Nothing to normalise', 'لا شيء للتطبيع'),
    },
    options: [
      { name: 'tashkeel', type: 'checkbox', value: true, label: F('Remove the short vowels (tashkeel)', 'أزل التشكيل') },
      { name: 'alef', type: 'checkbox', value: true, label: F('Unify alef forms', 'وحّد أشكال الألف') },
      { name: 'yaa', type: 'checkbox', value: true, label: F('Unify yaa forms', 'وحّد أشكال الياء') },
      { name: 'taa', type: 'checkbox', value: false, label: F('Unify taa marbuta to haa', 'وحّد التاء المربوطة إلى هاء') },
      { name: 'tatweel', type: 'checkbox', value: true, label: F('Remove the kashida', 'أزل التطويل') },
      { name: 'digits', type: 'checkbox', value: true, label: F('Convert Arabic-Indic digits', 'حوّل الأرقام العربية') },
    ],
    run(text, o, ctx) {
      const src = String(text);
      if (!src.trim()) throw new Error(ctx.s('empty'));
      let body = src;
      const before = body;
      if (o.tashkeel !== false) body = body.replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '');
      if (o.tatweel !== false) body = body.replace(/\u0640/g, '');
      if (o.alef !== false) body = body.replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627');
      if (o.yaa !== false) body = body.replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A');
      if (o.taa) body = body.replace(/\u0629/g, '\u0647');
      if (o.digits !== false) body = body.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
      let changed = 0;
      for (let i = 0; i < Math.max(before.length, body.length); i++) if (before[i] !== body[i]) changed++;
      return out(body, ctx.s('changed', { n: changed }), { name: 'arabic.txt', kv: [[ctx.s('changed'), String(changed)]] });
    },
  }),

  'arabic-digits': textTool({
    input: { rows: 4, placeholder: 'السعر ١٢٣٤ جنيه' },
    strings: {
      label: F('Paste text with Arabic-Indic digits', 'الصق نصاً بأرقام عربية'),
      toLatin: F('Arabic to Latin', 'عربي إلى لاتيني'),
      toArabic: F('Latin to Arabic', 'لاتيني إلى عربي'),
      changed: F('Digits changed', 'أرقام متغيرة'),
      none: F('No digits found', 'لم أجد أرقاماً'),
    },
    options: [{
      name: 'direction', type: 'select', value: 'toLatin', label: F('Direction', 'الاتجاه'),
      options: [{ value: 'toLatin', label: F('Arabic to Latin', 'عربي إلى لاتيني') }, { value: 'toArabic', label: F('Latin to Arabic', 'لاتيني إلى عربي') }],
    }],
    run(text, o, ctx) {
      const src = String(text);
      let n = 0;
      const body = o.direction === 'toArabic'
        ? src.replace(/[0-9]/g, (d) => { n++; return String.fromCharCode(0x0660 + Number(d)); })
        : src.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => {
          n++;
          const c = d.charCodeAt(0);
          return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660);
        });
      if (!n) throw new Error(ctx.s('none'));
      return out(body, ctx.s('changed', { n }), { name: 'digits.txt', kv: [[ctx.s('changed'), String(n)]] });
    },
  }),

  'emoji-remove': textTool({
    input: { rows: 6, placeholder: 'Great work 🎉👏 see you tomorrow 🙂' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      removed: F('Emoji removed', 'رموز محذوفة'),
      tidy: F('Tidy the leftover spaces', 'رتّب المسافات المتبقية'),
      empty: F('Nothing to clean', 'لا شيء لتنظيفه'),
    },
    options: [{ name: 'tidy', type: 'checkbox', value: true, label: F('Tidy the leftover spaces', 'رتّب المسافات المتبقية') }],
    run(text, o, ctx) {
      const src = String(text);
      if (!src.trim()) throw new Error(ctx.s('empty'));
      const re = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F1E6}-\u{1F1FF}\u{200D}]/gu;
      let n = 0;
      let body = src.replace(re, () => { n++; return ''; });
      if (o.tidy !== false) body = body.replace(/[ \t]{2,}/g, ' ').replace(/ +([.,!?])/g, '$1').replace(/[ \t]+\n/g, '\n');
      return out(body, ctx.s('removed', { n }), { name: 'no-emoji.txt', kv: [[ctx.s('removed'), String(n)]] });
    },
  }),

  'markdown-links': textTool({
    input: { rows: 8, placeholder: 'See [the docs](https://example.com/docs) and [FAQ](https://example.com/faq).' },
    strings: {
      label: F('Paste markdown', 'الصق Markdown'),
      links: F('Links', 'الروابط'),
      unique: F('Drop duplicates', 'احذف المكرر'),
      format: F('Output', 'الإخراج'),
      both: F('Text and URL', 'النص والرابط'),
      urls: F('URLs only', 'الروابط فقط'),
      none: F('No markdown links found', 'لم أجد روابط Markdown'),
    },
    options: [
      { name: 'format', type: 'select', value: 'both', label: F('Output', 'الإخراج'), options: [{ value: 'both', label: F('Text and URL', 'النص والرابط') }, { value: 'urls', label: F('URLs only', 'الروابط فقط') }] },
      { name: 'unique', type: 'checkbox', value: true, label: F('Drop duplicates', 'احذف المكرر') },
    ],
    run(text, o, ctx) {
      const found = [...String(text).matchAll(/\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => ({ text: m[1], url: m[2] }));
      if (!found.length) throw new Error(ctx.s('none'));
      const list = o.unique !== false ? found.filter((l, i) => found.findIndex((x) => x.url === l.url) === i) : found;
      const body = list.map((l) => (o.format === 'urls' ? l.url : `${l.text || '(no text)'} -> ${l.url}`)).join('\n');
      return out(body, ctx.s('links', { n: list.length }), { name: 'links.txt', kv: [[ctx.s('links'), String(list.length)]] });
    },
  }),

  'text-box': textTool({
    input: { rows: 6, placeholder: 'Deploy\nFriday 18:00' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      style: F('Border', 'الإطار'),
      ascii: F('Plain +-|', 'بسيط +-|'),
      rounded: F('Rounded', 'دائري'),
      double: F('Double line', 'خط مزدوج'),
      hash: F('Hash block', 'كتلة مربعات'),
      lines: F('Lines', 'الأسطر'),
      empty: F('Nothing to box', 'لا شيء لتأطيره'),
    },
    options: [{
      name: 'style', type: 'select', value: 'ascii', label: F('Border', 'الإطار'),
      options: [
        { value: 'ascii', label: F('Plain +-|', 'بسيط +-|') },
        { value: 'rounded', label: F('Rounded', 'دائري') },
        { value: 'double', label: F('Double line', 'خط مزدوج') },
        { value: 'hash', label: F('Hash block', 'كتلة مربعات') },
      ],
    }],
    run(text, o, ctx) {
      const rows = linesOf(text).map((l) => l.replace(/\s+$/, ''));
      if (!String(text).trim()) throw new Error(ctx.s('empty'));
      const w = Math.max(...rows.map((r) => r.length));
      const styles = {
        ascii: { tl: '+', tr: '+', bl: '+', br: '+', h: '-', v: '|' },
        rounded: { tl: '\u256d', tr: '\u256e', bl: '\u2570', br: '\u256f', h: '\u2500', v: '\u2502' },
        double: { tl: '\u2554', tr: '\u2557', bl: '\u255a', br: '\u255d', h: '\u2550', v: '\u2551' },
        hash: { tl: '#', tr: '#', bl: '#', br: '#', h: '#', v: '#' },
      };
      const st = styles[o.style || 'ascii'];
      const top = st.tl + st.h.repeat(w + 2) + st.tr;
      const bottom = st.bl + st.h.repeat(w + 2) + st.br;
      const body = [top, ...rows.map((r) => `${st.v} ${r.padEnd(w)} ${st.v}`), bottom].join('\n');
      return out(body, ctx.s('lines', { n: rows.length }), { name: 'boxed.txt', kv: [[ctx.s('lines'), String(rows.length)]] });
    },
  }),

  'wrap-in-tag': textTool({
    input: { rows: 8, placeholder: 'first line\nsecond line' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      tag: F('Tag name', 'اسم الوسم'),
      cls: F('Class name (optional)', 'اسم الفئة (اختياري)'),
      count: F('Tags', 'الوسوم'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    options: [
      { name: 'tag', type: 'text', value: 'li', label: F('Tag name', 'اسم الوسم') },
      { name: 'cls', type: 'text', value: '', label: F('Class name (optional)', 'اسم الفئة (اختياري)') },
    ],
    run(text, o, ctx) {
      const rows = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const tag = String(o.tag || 'li').replace(/[^\w-]/g, '') || 'li';
      const cls = String(o.cls || '').trim();
      const attr = cls ? ` class="${cls.replace(/"/g, '')}"` : '';
      const body = rows.map((r) => `<${tag}${attr}>${r.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</${tag}>`).join('\n');
      return out(body, ctx.s('count', { n: rows.length }), { name: 'tags.html', kv: [[ctx.s('count'), String(rows.length)]] });
    },
  }),

  'newlines-to-separator': textTool({
    input: { rows: 8, placeholder: 'ali\nsara\nomar' },
    strings: {
      label: F('Paste your lines', 'الصق أسطرك'),
      separator: F('Replace newlines with', 'استبدل الأسطر بـ'),
      comma: F('Comma and space', 'فاصلة ومسافة'),
      semicolon: F('Semicolon', 'فاصلة منقوطة'),
      space: F('A space', 'مسافة'),
      pipe: F('Pipe', 'خط عمودي'),
      html: F('HTML br tag', 'وسم br'),
      items: F('Items', 'العناصر'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    options: [{
      name: 'separator', type: 'select', value: 'comma', label: F('Replace newlines with', 'استبدل الأسطر بـ'),
      options: [
        { value: 'comma', label: F('Comma and space', 'فاصلة ومسافة') },
        { value: 'semicolon', label: F('Semicolon', 'فاصلة منقوطة') },
        { value: 'space', label: F('A space', 'مسافة') },
        { value: 'pipe', label: F('Pipe', 'خط عمودي') },
        { value: 'html', label: F('HTML br tag', 'وسم br') },
      ],
    }],
    run(text, o, ctx) {
      const rows = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const sep = { comma: ', ', semicolon: '; ', space: ' ', pipe: ' | ', html: '<br>\n' }[o.separator || 'comma'];
      return out(rows.join(sep), ctx.s('items', { n: rows.length }), { name: 'joined.txt', kv: [[ctx.s('items'), String(rows.length)]] });
    },
  }),
};

export default tools;
