/* tools/text/transform.mjs — text in, text out. One pure function per tool. */
import { mountTextTool, h } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const LBL = { label: F('Your text', 'نصك'), run: F('Run', 'تشغيل'), done: F('Done', 'تم'), copy: F('Copy', 'نسخ') };

function textTool({ strings = {}, options, input = {}, run, live }) {
  return {
    strings: { ...LBL, ...strings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: input.rows || 10, placeholder: input.placeholder || '' },
        action: ctx.s('run'),
        live,
        options: (options || []).map((o) => ({
          ...o,
          label: typeof o.label === 'object' ? o.label[ctx.lang] : o.label,
          options: o.options ? o.options.map((x) => ({ value: x.value, label: typeof x.label === 'object' ? x.label[ctx.lang] : x.label })) : undefined,
        })),
        run: (text, o) => run(text, o, ctx),
      });
    },
  };
}

const words = (s) => s.split(/\s+/).filter(Boolean);
const sentences = (s) => s.split(/(?<=[.!?؟])\s+/).filter((x) => x.trim());
const titleCase = (s) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
const camel = (s) => words(s).map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('');
const pascal = (s) => words(s).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
const delim = (d) => (s) => words(s).map((w) => w.toLowerCase()).join(d);
const sortLines = (s, o) => {
  let lines = s.split('\n');
  if (o.trim) lines = lines.filter((l) => l.trim() !== '');
  const key = o.by === 'length' ? (l) => l.length : o.by === 'number' ? (l) => parseFloat(l) || 0 : (l) => l;
  lines.sort((a, b) => {
    const ka = key(a), kb = key(b);
    const cmp = typeof ka === 'number' ? ka - kb : String(ka).localeCompare(String(kb), o.locale || undefined, { numeric: o.by === 'number', sensitivity: o.case ? 'variant' : 'base' });
    return o.desc ? -cmp : cmp;
  });
  return lines.join('\n');
};

export const tools = {
  'case-upper': textTool({ strings: { done: F('Converted to UPPER CASE', 'تم التحويل إلى أحرف كبيرة') }, run: (s) => s.toUpperCase() }),
  'case-lower': textTool({ strings: { done: F('Converted to lower case', 'تم التحويل إلى أحرف صغيرة') }, run: (s) => s.toLowerCase() }),
  'case-title': textTool({ strings: { done: F('Converted to Title Case', 'تم التحويل إلى حالة العنوان') }, run: (s) => titleCase(s) }),
  'case-sentence': textTool({
    strings: { done: F('Converted to Sentence case', 'تم التحويل إلى حالة الجملة') },
    run: (s) => s.toLowerCase().replace(/(^\s*\w|[.!?؟]\s*\w)/g, (c) => c.toUpperCase()),
  }),
  'case-camel': textTool({ strings: { done: F('Converted to camelCase', 'تم التحويل إلى camelCase') }, run: (s) => camel(s) }),
  'case-pascal': textTool({ strings: { done: F('Converted to PascalCase', 'تم التحويل إلى PascalCase') }, run: (s) => pascal(s) }),
  'case-snake': textTool({ strings: { done: F('Converted to snake_case', 'تم التحويل إلى snake_case') }, run: delim('_') }),
  'case-kebab': textTool({ strings: { done: F('Converted to kebab-case', 'تم التحويل إلى kebab-case') }, run: delim('-') }),
  'case-constant': textTool({ strings: { done: F('Converted to CONSTANT_CASE', 'تم التحويل إلى CONSTANT_CASE') }, run: (s) => delim('_')(s).toUpperCase() }),
  'case-dot': textTool({ strings: { done: F('Converted to dot.case', 'تم التحويل إلى dot.case') }, run: delim('.') }),
  'case-alternating': textTool({
    strings: { done: F('Converted to aLtErNaTiNg case', 'تم التحويل إلى حالة متبادلة') },
    run: (s) => [...s].map((c, i) => (i % 2 ? c.toLowerCase() : c.toUpperCase())).join(''),
  }),
  'case-inverse': textTool({
    strings: { done: F('Case swapped', 'تم تبديل حالة الأحرف') },
    run: (s) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''),
  }),

  'word-count': textTool({
    live: true,
    strings: { label: F('Your text', 'نصك'), done: F('Counted live as you type', 'يُحسب مباشرة أثناء الكتابة') },
    run: (s) => {
      const w = words(s).length;
      const chars = [...s].length;
      const noSpaces = [...s.replace(/\s/g, '')].length;
      const lines = s ? s.split('\n').length : 0;
      const sents = s.trim() ? sentences(s.trim()).length : 0;
      const paras = s.trim() ? s.trim().split(/\n\s*\n/).filter(Boolean).length : 0;
      const secs = Math.round((w / 200) * 60);
      const readTime = w === 0 ? '0 s' : secs < 60 ? `${Math.max(5, secs)} s` : `${Math.round(secs / 60)} min`;
      return {
        kv: [
          ['Words', String(w)], ['Characters', String(chars)], ['Characters (no spaces)', String(noSpaces)],
          ['Sentences', String(sents)], ['Paragraphs', String(paras)], ['Lines', String(lines)],
          ['Reading time', readTime],
        ],
      };
    },
  }),
  'character-count': textTool({
    live: true,
    strings: { done: F('Counted live', 'يُحسب مباشرة') },
    run: (s) => ({ kv: [['Characters', String([...s].length)], ['Bytes (UTF-8)', String(new TextEncoder().encode(s).length)], ['Without spaces', String([...s.replace(/\s/g, '')].length)]] }),
  }),
  'text-reverse': textTool({ strings: { done: F('Reversed', 'تم العكس') }, run: (s) => [...s].reverse().join('') }),
  'text-reverse-words': textTool({ strings: { done: F('Word order reversed', 'تم عكس ترتيب الكلمات') }, run: (s) => words(s).reverse().join(' ') }),

  'sort-lines': textTool({
    strings: { done: F('Lines sorted', 'تم ترتيب الأسطر') },
    options: [
      { name: 'by', type: 'select', value: 'text', label: F('Sort by', 'الترتيب حسب'), options: [
        { value: 'text', label: F('Alphabetical', 'أبجدي') }, { value: 'number', label: F('Numeric', 'رقمي') }, { value: 'length', label: F('Line length', 'طول السطر') }] },
      { name: 'desc', type: 'checkbox', value: false, label: F('Descending', 'تنازلي') },
      { name: 'trim', type: 'checkbox', value: true, label: F('Drop blank lines', 'حذف الأسطر الفارغة') },
    ],
    run: sortLines,
  }),
  'remove-duplicates': textTool({
    strings: { done: F('Duplicates removed', 'تم حذف التكرارات') },
    options: [
      { name: 'trim', type: 'checkbox', value: true, label: F('Drop blank lines too', 'حذف الأسطر الفارغة أيضاً') },
      { name: 'ci', type: 'checkbox', value: false, label: F('Ignore case', 'تجاهل حالة الأحرف') },
    ],
    run: (s, o) => {
      const seen = new Set();
      const out = [];
      for (const line of s.split('\n')) {
        if (o.trim && !line.trim()) continue;
        const k = o.ci ? line.trim().toLowerCase() : line;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(line);
      }
      return out.join('\n');
    },
  }),
  'remove-blank-lines': textTool({ strings: { done: F('Blank lines removed', 'تم حذف الأسطر الفارغة') }, run: (s) => s.split('\n').filter((l) => l.trim()).join('\n') }),
  'remove-line-breaks': textTool({
    strings: { done: F('Line breaks removed', 'تم حذف فواصل الأسطر') },
    options: [{ name: 'sep', type: 'select', value: ' ', label: F('Join with', 'الوصل بـ'), options: [
      { value: ' ', label: F('Space', 'مسافة') }, { value: '', label: F('Nothing', 'لا شيء') }, { value: ', ', label: F('Comma', 'فاصلة') }] }],
    run: (s, o) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(o.sep),
  }),
  'remove-extra-spaces': textTool({ strings: { done: F('Extra spaces collapsed', 'تم تقليص المسافات') }, run: (s) => s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim() }),
  'trim-lines': textTool({ strings: { done: F('Lines trimmed', 'تم تقليم الأسطر') }, run: (s) => s.split('\n').map((l) => l.trim()).join('\n') }),
  'add-line-numbers': textTool({
    strings: { done: F('Lines numbered', 'تم ترقيم الأسطر') },
    options: [
      { name: 'start', type: 'number', value: 1, min: 0, label: F('Start at', 'يبدأ من') },
      { name: 'sep', type: 'select', value: '. ', label: F('After the number', 'بعد الرقم'), options: [
        { value: '. ', label: '. ' }, { value: ') ', label: ') ' }, { value: ' | ', label: ' | ' }, { value: '\t', label: F('Tab', 'مسافة جدولة') }] },
    ],
    run: (s, o) => s.split('\n').map((l, i) => `${Number(o.start) + i}${o.sep}${l}`).join('\n'),
  }),
  'add-prefix-suffix': textTool({
    strings: { done: F('Affixes added', 'تمت الإضافة') },
    options: [
      { name: 'prefix', type: 'text', value: '', label: F('Prefix', 'بادئة') },
      { name: 'suffix', type: 'text', value: '', label: F('Suffix', 'لاحقة') },
    ],
    run: (s, o) => s.split('\n').map((l) => `${o.prefix || ''}${l}${o.suffix || ''}`).join('\n'),
  }),
  'find-replace': textTool({
    strings: { done: F('Replaced', 'تم الاستبدال') },
    options: [
      { name: 'find', type: 'text', value: '', label: F('Find', 'بحث') },
      { name: 'with', type: 'text', value: '', label: F('Replace with', 'استبدال بـ') },
      { name: 'ci', type: 'checkbox', value: false, label: F('Ignore case', 'تجاهل حالة الأحرف') },
      { name: 'regex', type: 'checkbox', value: false, label: F('Treat find as a regular expression', 'اعتبرها تعبيراً نمطياً') },
    ],
    run: (s, o) => {
      if (!o.find) return s;
      const re = o.regex ? new RegExp(o.find, o.ci ? 'gi' : 'g') : new RegExp(o.find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), o.ci ? 'gi' : 'g');
      return s.replace(re, o.with);
    },
  }),
  'word-frequency': textTool({
    strings: { done: F('Top words', 'الكلمات الأكثر تكراراً') },
    options: [{ name: 'count', type: 'number', value: 20, min: 1, max: 200, label: F('How many words', 'عدد الكلمات') }],
    run: (s, o) => {
      const stop = new Set('the a an and or of to in is it for on with as at be this that from by not are was but if you'.split(' '));
      const counts = new Map();
      for (const w of words(s.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, ' '))) {
        if (w.length < 2 || stop.has(w)) continue;
        counts.set(w, (counts.get(w) || 0) + 1);
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, Number(o.count) || 20);
      if (!top.length) return 'No words to count.';
      const width = Math.max(...top.map(([w]) => w.length));
      return top.map(([w, n]) => `${w.padEnd(width)}  ${String(n).padStart(4)}`).join('\n');
    },
  }),
  'letter-frequency': textTool({
    strings: { done: F('Letter counts', 'عدد الحروف') },
    run: (s) => {
      const counts = new Map();
      for (const c of s.toLowerCase()) if (/\p{L}/u.test(c)) counts.set(c, (counts.get(c) || 0) + 1);
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1]);
      return top.length ? top.map(([c, n]) => `${c}  ${n}`).join('\n') : 'No letters to count.';
    },
  }),
  'extract-emails': textTool({ strings: { done: F('Email addresses found', 'عناوين البريد الموجودة') }, run: (s) => (s.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).join('\n') }),
  'extract-urls': textTool({ strings: { done: F('Links found', 'الروابط الموجودة') }, run: (s) => (s.match(/https?:\/\/[^\s<>"')]+/g) || []).join('\n') }),
  'extract-numbers': textTool({
    strings: { done: F('Numbers found', 'الأرقام الموجودة') },
    options: [{ name: 'decimals', type: 'checkbox', value: true, label: F('Include decimals', 'تضمين الأعداد العشرية') }],
    run: (s, o) => (s.match(o.decimals ? /-?\d+(?:[.,]\d+)?/g : /-?\d+/g) || []).join('\n'),
  }),
  'text-to-slug': textTool({
    strings: { done: F('Slug ready', 'الـ slug جاهز') },
    options: [{ name: 'sep', type: 'select', value: '-', label: F('Separator', 'الفاصل'), options: [{ value: '-', label: '-' }, { value: '_', label: '_' }] }],
    run: (s, o) => s.normalize('NFKD').toLowerCase()
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, o.sep)
      .replace(new RegExp(`^${o.sep}+|${o.sep}+$`, 'g'), ''),
  }),
  'remove-punctuation': textTool({ strings: { done: F('Punctuation removed', 'تم حذف الترقيم') }, run: (s) => s.replace(/[\p{P}\p{S}]/gu, '') }),
  'lines-to-html-list': textTool({
    strings: { done: F('HTML list ready', 'قائمة HTML جاهزة') },
    options: [{ name: 'ordered', type: 'checkbox', value: false, label: F('Numbered list', 'قائمة مرقمة') }],
    run: (s, o) => {
      const lines = s.split('\n').filter((l) => l.trim());
      const tag = o.ordered ? 'ol' : 'ul';
      const esc = (x) => x.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      return `<${tag}>\n${lines.map((l) => `  <li>${esc(l.trim())}</li>`).join('\n')}\n</${tag}>`;
    },
  }),
  'text-palindrome': textTool({
    strings: { done: F('Checked', 'تم الفحص') },
    run: (s) => {
      const clean = s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      const rev = [...clean].reverse().join('');
      return { kv: [['Normalised', clean.slice(0, 120) || '—'], ['Palindrome', clean && clean === rev ? 'yes' : 'no'], ['Length', String([...clean].length)]] };
    },
  }),
  'text-to-char-codes': textTool({
    strings: { done: F('Code points listed', 'تم سرد الرموز') },
    options: [{ name: 'base', type: 'select', value: '10', label: F('Number base', 'نظام الأرقام'), options: [
      { value: '10', label: F('Decimal', 'عشري') }, { value: '16', label: F('Hex', 'ست عشري') }, { value: '2', label: F('Binary', 'ثنائي') }] }],
    run: (s, o) => [...s].map((c) => c.codePointAt(0).toString(Number(o.base))).join(' '),
  }),
  'char-codes-to-text': textTool({
    strings: { done: F('Text rebuilt', 'تم بناء النص') },
    options: [{ name: 'base', type: 'select', value: '10', label: F('Number base', 'نظام الأرقام'), options: [
      { value: '10', label: F('Decimal', 'عشري') }, { value: '16', label: F('Hex', 'ست عشري') }, { value: '2', label: F('Binary', 'ثنائي') }] }],
    run: (s, o) => s.split(/[\s,]+/).filter(Boolean).map((n) => String.fromCodePoint(parseInt(n, Number(o.base)))).join(''),
  }),
  'text-truncate': textTool({
    strings: { done: F('Truncated', 'تم الاقتطاع') },
    options: [
      { name: 'max', type: 'number', value: 160, min: 1, max: 100000, label: F('Max characters', 'أقصى عدد أحرف') },
      { name: 'ellipsis', type: 'checkbox', value: true, label: F('Add … at the end', 'إضافة … في النهاية') },
    ],
    run: (s, o) => {
      const chars = [...s];
      if (chars.length <= Number(o.max)) return s;
      return chars.slice(0, Number(o.max)).join('') + (o.ellipsis ? '…' : '');
    },
  }),
  'wrap-text': textTool({
    strings: { done: F('Wrapped', 'تم التغليف') },
    options: [{ name: 'width', type: 'number', value: 80, min: 10, max: 500, label: F('Line width', 'عرض السطر') }],
    run: (s, o) => {
      const width = Number(o.width) || 80;
      return s.split('\n').map((para) => {
        const out = [];
        let line = '';
        for (const w of para.split(/\s+/).filter(Boolean)) {
          if ((line + ' ' + w).trim().length > width) { out.push(line.trim()); line = w; } else line += ' ' + w;
        }
        if (line.trim()) out.push(line.trim());
        return out.join('\n');
      }).join('\n');
    },
  }),
  'text-split': textTool({
    strings: { done: F('Split into lines', 'تم التقسيم إلى أسطر') },
    options: [{ name: 'delim', type: 'text', value: ',', label: F('Split on', 'التقسيم عند') }],
    run: (s, o) => s.split(o.delim || ',').map((x) => x.trim()).join('\n'),
  }),
  'text-join': textTool({
    strings: { done: F('Joined into one line', 'تم الدمج في سطر واحد') },
    options: [{ name: 'delim', type: 'text', value: ', ', label: F('Join with', 'الوصل بـ') }],
    run: (s, o) => s.split('\n').map((x) => x.trim()).filter(Boolean).join(o.delim ?? ', '),
  }),
};
