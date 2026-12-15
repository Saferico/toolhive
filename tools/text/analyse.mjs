/* tools/text/analyse.mjs — replace in bulk, measure words and lines, and compare two strings. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);
const nonEmpty = (t) => linesOf(t).filter((l) => l.trim() !== '');
const words = (t) => String(t).split(/\s+/).filter(Boolean);

const levenshtein = (a, b) => {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
};

export const tools = {
  'text-replace-many': textTool({
    input: { rows: 8, placeholder: 'Hello NAME, your plan is PLAN.' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      pairs: F('Replacements as find=replace, one per line', 'الاستبدالات بالشكل ابحث=استبدل، سطر لكل واحد'),
      replaced: F('Replacements made', 'الاستبدالات المنفذة'),
      empty: F('No find=replace pairs found', 'لم أجد أزواج ابحث=استبدل'),
      none: F('Nothing to replace in', 'لا نص للاستبدال فيه'),
    },
    options: [{ name: 'pairs', type: 'text', value: 'NAME=Haithem, PLAN=Pro', label: F('Replacements as find=replace', 'الاستبدالات بالشكل ابحث=استبدل') }],
    run(text, o, ctx) {
      if (!String(text).length) throw new Error(ctx.s('none'));
      const pairs = String(o.pairs || '').split(',').map((p) => {
        const i = p.indexOf('=');
        return i < 0 ? null : [p.slice(0, i).trim(), p.slice(i + 1).trim()];
      }).filter(Boolean);
      if (!pairs.length) throw new Error(ctx.s('empty'));
      let body = String(text);
      let made = 0;
      for (const [find, repl] of pairs) {
        if (!find) continue;
        const before = body;
        body = body.split(find).join(repl);
        made += before.split(find).length - 1;
      }
      return out(body, ctx.s('replaced') + ': ' + made, { name: 'replaced.txt', kv: [[ctx.s('replaced'), String(made)]] });
    },
  }),

  'text-find-positions': textTool({
    input: { rows: 8, placeholder: 'one two one three one' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      needle: F('Text to find', 'النص المطلوب إيجاده'),
      case: F('Ignore case', 'تجاهل حالة الأحرف'),
      found: F('Matches', 'المطابقات'),
      none: F('No matches found', 'لا مطابقات'),
      empty: F('Nothing to search in', 'لا نص للبحث فيه'),
    },
    options: [
      { name: 'needle', type: 'text', value: 'one', label: F('Text to find', 'النص المطلوب إيجاده') },
      { name: 'case', type: 'checkbox', value: true, label: F('Ignore case', 'تجاهل حالة الأحرف') },
    ],
    run(text, o, ctx) {
      const hay = String(text);
      if (!hay.length) throw new Error(ctx.s('empty'));
      const needle = String(o.needle || '');
      if (!needle) throw new Error(ctx.s('none'));
      const haystack = o.case ? hay.toLowerCase() : hay;
      const target = o.case ? needle.toLowerCase() : needle;
      const hits = [];
      let at = haystack.indexOf(target);
      while (at >= 0) {
        const line = hay.slice(0, at).split('\n').length;
        hits.push(`${at}\tline ${line}`);
        at = haystack.indexOf(target, at + target.length);
      }
      if (!hits.length) throw new Error(ctx.s('none'));
      return out(hits.join('\n'), ctx.s('found') + ': ' + hits.length, { name: 'positions.txt', kv: [[ctx.s('found'), String(hits.length)]] });
    },
  }),

  'text-limit-words': textTool({
    input: { rows: 8, placeholder: 'A sentence that runs on and on and on' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      max: F('Longest text in words', 'أقصى عدد كلمات'),
      kept: F('Words kept', 'الكلمات المحفوظة'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    options: [{ name: 'max', type: 'number', value: 10, min: 1, max: 5000, label: F('Longest text in words', 'أقصى عدد كلمات') }],
    run(text, o, ctx) {
      const list = words(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const max = Math.max(1, Number(o.max) || 10);
      const kept = list.slice(0, max);
      const body = kept.join(' ') + (list.length > max ? '…' : '');
      return out(body, ctx.s('kept') + ': ' + kept.length, { name: 'short.txt', kv: [[ctx.s('kept'), String(kept.length)]] });
    },
  }),

  'text-character-breakdown': textTool({
    input: { rows: 8, placeholder: 'Hi there, 42!' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      letters: F('Letters', 'الأحرف'),
      digits: F('Digits', 'الأرقام'),
      spaces: F('Spaces', 'المسافات'),
      punctuation: F('Punctuation', 'الترقيم'),
      other: F('Other', 'أخرى'),
      total: F('Total', 'الإجمالي'),
      empty: F('Nothing to count', 'لا شيء للعد'),
    },
    run(text, o, ctx) {
      const s = String(text);
      if (!s.length) throw new Error(ctx.s('empty'));
      const counts = { letters: 0, digits: 0, spaces: 0, punctuation: 0, other: 0 };
      for (const ch of s) {
        if (/[\p{L}]/u.test(ch)) counts.letters++;
        else if (/\d/.test(ch)) counts.digits++;
        else if (/\s/.test(ch)) counts.spaces++;
        else if (/[\p{P}\p{S}]/u.test(ch)) counts.punctuation++;
        else counts.other++;
      }
      const body = [
        `${ctx.s('letters')}: ${counts.letters}`,
        `${ctx.s('digits')}: ${counts.digits}`,
        `${ctx.s('spaces')}: ${counts.spaces}`,
        `${ctx.s('punctuation')}: ${counts.punctuation}`,
        `${ctx.s('other')}: ${counts.other}`,
        `${ctx.s('total')}: ${s.length}`,
      ].join('\n');
      return out(body, ctx.s('total') + ': ' + s.length, {
        name: 'characters.txt',
        kv: [[ctx.s('letters'), String(counts.letters)], [ctx.s('digits'), String(counts.digits)], [ctx.s('spaces'), String(counts.spaces)], [ctx.s('total'), String(s.length)]],
      });
    },
  }),

  'text-column': textTool({
    input: { rows: 8, placeholder: 'Ali 30 Cairo\nSara 28 Alex' },
    strings: {
      label: F('Paste lines with columns separated by spaces', 'الصق أسطراً تفصل أعمدتها مسافات'),
      n: F('Which column (1 = first)', 'أي عمود (1 = الأول)'),
      lines: F('Lines', 'الأسطر'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    options: [{ name: 'n', type: 'number', value: 1, min: 1, max: 50, label: F('Which column', 'أي عمود') }],
    run(text, o, ctx) {
      const list = nonEmpty(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const n = Math.max(1, Number(o.n) || 1);
      const body = list.map((l) => l.trim().split(/\s+/)[n - 1] ?? '').join('\n');
      return out(body, ctx.s('lines') + ': ' + list.length, { name: 'column.txt', kv: [[ctx.s('lines'), String(list.length)]] });
    },
  }),

  'text-anagram-check': textTool({
    input: { rows: 4, placeholder: 'listen\nsilent' },
    strings: {
      label: F('Two words, one per line', 'كلمتان، سطر لكل واحدة'),
      answer: F('Anagrams?', 'جناس ناقص؟'),
      yes: F('Yes, they use the same letters', 'نعم، تستخدمان الحروف نفسها'),
      no: F('No, the letters differ', 'لا، الحروف مختلفة'),
      bad: F('Write two words, one per line', 'اكتب كلمتين، سطر لكل واحدة'),
    },
    run(text, o, ctx) {
      const list = nonEmpty(text).map((l) => l.trim());
      if (list.length < 2) throw new Error(ctx.s('bad'));
      const key = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').split('').sort().join('');
      const same = key(list[0]) === key(list[1]);
      const body = same ? ctx.s('yes') : ctx.s('no');
      return out(body, ctx.s('answer') + ': ' + body, { name: 'anagram.txt', kv: [[ctx.s('answer'), body]] });
    },
  }),

  'vowel-count': textTool({
    input: { rows: 6, placeholder: 'The quick brown fox' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      vowels: F('Vowels', 'حروف العلة'),
      consonants: F('Consonants', 'الحروف الساكنة'),
      share: F('Vowel share (%)', 'نسبة العلة (%)'),
      empty: F('No letters found', 'لم أجد حروفاً'),
    },
    run(text, o, ctx) {
      const letters = (String(text).match(/[a-z]/gi) || []);
      if (!letters.length) throw new Error(ctx.s('empty'));
      const vowels = letters.filter((c) => /[aeiou]/i.test(c)).length;
      const share = Math.round((vowels / letters.length) * 1000) / 10;
      return out(String(vowels), ctx.s('vowels') + ': ' + vowels, {
        name: 'vowels.txt',
        kv: [[ctx.s('vowels'), String(vowels)], [ctx.s('consonants'), String(letters.length - vowels)], [ctx.s('share'), String(share)]],
      });
    },
  }),

  'hapax-words': textTool({
    input: { rows: 8, placeholder: 'one two two three three three' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      case: F('Ignore case', 'تجاهل حالة الأحرف'),
      once: F('Words used once', 'كلمات ظهرت مرة'),
      total: F('Different words', 'كلمات مختلفة'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    options: [{ name: 'case', type: 'checkbox', value: true, label: F('Ignore case', 'تجاهل حالة الأحرف') }],
    run(text, o, ctx) {
      const list = words(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const counts = new Map();
      for (const w of list) {
        const key = o.case ? w.toLowerCase() : w;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const once = [...counts.entries()].filter(([, n]) => n === 1).map(([w]) => w);
      return out(once.join('\n'), ctx.s('once') + ': ' + once.length, {
        name: 'hapax.txt',
        kv: [[ctx.s('once'), String(once.length)], [ctx.s('total'), String(counts.size)]],
      });
    },
  }),

  'doubled-words': textTool({
    input: { rows: 8, placeholder: 'this is is a test' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      found: F('Doubled words', 'الكلمات المكررة'),
      none: F('No doubled words found', 'لا كلمات مكررة متتابعة'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    run(text, o, ctx) {
      const list = words(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const hits = [];
      for (let i = 1; i < list.length; i++) {
        if (list[i].toLowerCase() === list[i - 1].toLowerCase()) hits.push(`${list[i - 1]} ${list[i]}`);
      }
      const body = hits.length ? hits.join('\n') : ctx.s('none');
      return out(body, ctx.s('found') + ': ' + hits.length, { name: 'doubled.txt', kv: [[ctx.s('found'), String(hits.length)]] });
    },
  }),

  'text-to-json-lines': textTool({
    input: { rows: 8, placeholder: 'one\ntwo' },
    strings: {
      label: F('One value per line', 'قيمة في كل سطر'),
      items: F('Items', 'العناصر'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    run(text, o, ctx) {
      const list = nonEmpty(text).map((l) => l.trim());
      if (!list.length) throw new Error(ctx.s('empty'));
      const body = list.map((l) => JSON.stringify(l)).join('\n');
      return out(body, ctx.s('items') + ': ' + list.length, { name: 'lines.jsonl', kv: [[ctx.s('items'), String(list.length)]] });
    },
  }),

  'text-split-by-word': textTool({
    input: { rows: 8, placeholder: 'one and two and three' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      word: F('Split at', 'اقسم عند'),
      parts: F('Parts', 'الأجزاء'),
      empty: F('Nothing to split', 'لا شيء للقسمة'),
      noword: F('Write the word to split at', 'اكتب الكلمة المطلوب القسمة عندها'),
    },
    options: [{ name: 'word', type: 'text', value: 'and', label: F('Split at', 'اقسم عند') }],
    run(text, o, ctx) {
      const body = String(text);
      if (!body.length) throw new Error(ctx.s('empty'));
      const word = String(o.word || '');
      if (!word) throw new Error(ctx.s('noword'));
      const parts = body.split(word).map((p) => p.trim()).filter(Boolean);
      return out(parts.join('\n'), ctx.s('parts') + ': ' + parts.length, { name: 'parts.txt', kv: [[ctx.s('parts'), String(parts.length)]] });
    },
  }),

  'text-strip-brackets': textTool({
    input: { rows: 6, placeholder: 'Hello (world) [again] {and}' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      style: F('What to do', 'ما المطلوب'),
      remove: F('Remove the brackets, keep the text', 'احذف الأقواس وأبقِ النص'),
      inside: F('Remove the brackets and their text', 'احذف الأقواس وما داخلها'),
      kept: F('Brackets removed', 'الأقواس المحذوفة'),
      empty: F('Nothing to clean', 'لا شيء للتنظيف'),
    },
    options: [{
      name: 'style', type: 'select', value: 'remove', label: F('What to do', 'ما المطلوب'),
      options: [{ value: 'remove', label: F('Remove the brackets', 'احذف الأقواس') }, { value: 'inside', label: F('Remove brackets and text', 'احذف الأقواس وما داخلها') }],
    }],
    run(text, o, ctx) {
      const before = String(text);
      if (!before.trim()) throw new Error(ctx.s('empty'));
      let body = before;
      let kept = 0;
      if (o.style === 'inside') {
        body = body.replace(/\([^)]*\)|\[[^\]]*\]|\{[^}]*\}/g, '');
        kept = (before.match(/[([{]/g) || []).length;
      } else {
        const matches = before.match(/[()[\]{}]/g) || [];
        kept = matches.length;
        body = body.replace(/[()[\]{}]/g, '');
      }
      return out(body.replace(/[ \t]{2,}/g, ' '), ctx.s('kept') + ': ' + kept, { name: 'clean.txt', kv: [[ctx.s('kept'), String(kept)]] });
    },
  }),

  'text-wrap-css': textTool({
    input: { rows: 6, placeholder: 'A long line of text to wrap' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      width: F('Column width (ch)', 'عرض العمود (ch)'),
      css: F('CSS', 'CSS'),
      empty: F('Nothing to wrap', 'لا شيء للفّ'),
    },
    options: [{ name: 'width', type: 'number', value: 60, min: 10, max: 200, label: F('Column width (ch)', 'عرض العمود (ch)') }],
    run(text, o, ctx) {
      const body = String(text);
      if (!body.trim()) throw new Error(ctx.s('empty'));
      const width = Math.max(10, Number(o.width) || 60);
      const css = `white-space: pre-wrap;\noverflow-wrap: anywhere;\nmax-width: ${width}ch;`;
      return out(css, ctx.s('css'), { name: 'wrap.css', kv: [[ctx.s('width'), String(width)]] });
    },
  }),

  'text-sort-by-length-desc': textTool({
    input: { rows: 8, placeholder: 'aaa\na\naa' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      order: F('Order', 'الترتيب'),
      longest: F('Longest first', 'الأطول أولاً'),
      shortest: F('Shortest first', 'الأقصر أولاً'),
      lines: F('Lines', 'الأسطر'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    options: [{
      name: 'order', type: 'select', value: 'longest', label: F('Order', 'الترتيب'),
      options: [{ value: 'longest', label: F('Longest first', 'الأطول أولاً') }, { value: 'shortest', label: F('Shortest first', 'الأقصر أولاً') }],
    }],
    run(text, o, ctx) {
      const list = nonEmpty(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      const sorted = [...list].sort((a, b) => (o.order === 'shortest' ? a.length - b.length : b.length - a.length) || a.localeCompare(b));
      return out(sorted.join('\n'), ctx.s('lines') + ': ' + sorted.length, { name: 'by-length.txt', kv: [[ctx.s('lines'), String(sorted.length)]] });
    },
  }),

  'text-group-by-first-letter': textTool({
    input: { rows: 8, placeholder: 'apple\navocado\nbanana' },
    strings: {
      label: F('One word per line', 'كلمة في كل سطر'),
      groups: F('Groups', 'المجموعات'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    run(text, o, ctx) {
      const list = nonEmpty(text).map((l) => l.trim());
      if (!list.length) throw new Error(ctx.s('empty'));
      const groups = new Map();
      for (const w of list) {
        const key = w.charAt(0).toUpperCase() || '#';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(w);
      }
      const body = [...groups.keys()].sort().map((k) => `${k}: ${groups.get(k).join(', ')}`).join('\n');
      return out(body, ctx.s('groups') + ': ' + groups.size, { name: 'groups.txt', kv: [[ctx.s('groups'), String(groups.size)]] });
    },
  }),

  'text-bigram-count': textTool({
    input: { rows: 8, placeholder: 'the cat and the dog' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      top: F('How many pairs to show', 'كم زوجاً نعرض'),
      pairs: F('Word pairs', 'أزواج الكلمات'),
      empty: F('Not enough words for pairs', 'كلمات غير كافية للأزواج'),
    },
    options: [{ name: 'top', type: 'number', value: 10, min: 1, max: 100, label: F('How many pairs to show', 'كم زوجاً نعرض') }],
    run(text, o, ctx) {
      const list = words(text).map((w) => w.toLowerCase());
      if (list.length < 2) throw new Error(ctx.s('empty'));
      const counts = new Map();
      for (let i = 1; i < list.length; i++) {
        const key = `${list[i - 1]} ${list[i]}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, Math.max(1, Number(o.top) || 10));
      const body = top.map(([k, n]) => `${String(n).padStart(3)}  ${k}`).join('\n');
      return out(body, ctx.s('pairs') + ': ' + top.length, { name: 'bigrams.txt', kv: [[ctx.s('pairs'), String(top.length)]] });
    },
  }),

  'text-trigram-count': textTool({
    input: { rows: 8, placeholder: 'one two three four two three' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      top: F('How many triples to show', 'كم ثلاثية نعرض'),
      triples: F('Word triples', 'ثلاثيات الكلمات'),
      empty: F('Not enough words for triples', 'كلمات غير كافية للثلاثيات'),
    },
    options: [{ name: 'top', type: 'number', value: 10, min: 1, max: 100, label: F('How many triples to show', 'كم ثلاثية نعرض') }],
    run(text, o, ctx) {
      const list = words(text).map((w) => w.toLowerCase());
      if (list.length < 3) throw new Error(ctx.s('empty'));
      const counts = new Map();
      for (let i = 2; i < list.length; i++) {
        const key = `${list[i - 2]} ${list[i - 1]} ${list[i]}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, Math.max(1, Number(o.top) || 10));
      const body = top.map(([k, n]) => `${String(n).padStart(3)}  ${k}`).join('\n');
      return out(body, ctx.s('triples') + ': ' + top.length, { name: 'trigrams.txt', kv: [[ctx.s('triples'), String(top.length)]] });
    },
  }),

  'text-common-prefix': textTool({
    input: { rows: 8, placeholder: 'report-2024\nreport-2025' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      prefix: F('Common start', 'البداية المشتركة'),
      none: F('None', 'لا شيء'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    run(text, o, ctx) {
      const list = nonEmpty(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      let prefix = list[0];
      for (const l of list) while (!l.startsWith(prefix)) prefix = prefix.slice(0, -1);
      const body = prefix || ctx.s('none');
      return out(body, ctx.s('prefix') + ': ' + body, { name: 'prefix.txt', kv: [[ctx.s('prefix'), body]] });
    },
  }),

  'text-common-suffix': textTool({
    input: { rows: 8, placeholder: 'file-1.txt\nfile-2.txt' },
    strings: {
      label: F('One item per line', 'عنصر في كل سطر'),
      suffix: F('Common end', 'النهاية المشتركة'),
      none: F('None', 'لا شيء'),
      empty: F('No lines found', 'لم أجد أسطراً'),
    },
    run(text, o, ctx) {
      const list = nonEmpty(text);
      if (!list.length) throw new Error(ctx.s('empty'));
      let suffix = list[0];
      for (const l of list) while (!l.endsWith(suffix)) suffix = suffix.slice(1);
      const body = suffix || ctx.s('none');
      return out(body, ctx.s('suffix') + ': ' + body, { name: 'suffix.txt', kv: [[ctx.s('suffix'), body]] });
    },
  }),

  'text-levenshtein': textTool({
    input: { rows: 4, placeholder: 'kitten\nsitting' },
    strings: {
      label: F('Two strings, one per line', 'نصان، سطر لكل واحد'),
      distance: F('Distance', 'المسافة'),
      similarity: F('Similarity (%)', 'التشابه (%)'),
      bad: F('Write two strings, one per line', 'اكتب نصين، سطر لكل واحد'),
    },
    run(text, o, ctx) {
      const list = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (list.length < 2) throw new Error(ctx.s('bad'));
      const [a, b] = list;
      const d = levenshtein(a, b);
      const longest = Math.max(a.length, b.length) || 1;
      const sim = Math.round((1 - d / longest) * 1000) / 10;
      return out(String(d), ctx.s('distance') + ': ' + d, { name: 'distance.txt', kv: [[ctx.s('distance'), String(d)], [ctx.s('similarity'), String(sim)]] });
    },
  }),

  'text-hamming-distance': textTool({
    input: { rows: 4, placeholder: 'karolin\nkathrin' },
    strings: {
      label: F('Two strings of equal length, one per line', 'نصان متساويان في الطول، سطر لكل واحد'),
      distance: F('Different characters', 'الأحرف المختلفة'),
      bad: F('Write two strings, one per line', 'اكتب نصين، سطر لكل واحد'),
      length: F('The two strings must be the same length', 'النصان يجب أن يتساويا في الطول'),
    },
    run(text, o, ctx) {
      const list = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (list.length < 2) throw new Error(ctx.s('bad'));
      const [a, b] = list;
      if (a.length !== b.length) throw new Error(ctx.s('length'));
      let d = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
      return out(String(d), ctx.s('distance') + ': ' + d, { name: 'hamming.txt', kv: [[ctx.s('distance'), String(d)]] });
    },
  }),

  'text-jaccard': textTool({
    input: { rows: 4, placeholder: 'the cat sat\nthe dog sat' },
    strings: {
      label: F('Two texts, one per line', 'نصان، سطر لكل واحد'),
      score: F('Jaccard score', 'معامل جاكار'),
      shared: F('Shared words', 'كلمات مشتركة'),
      bad: F('Write two texts, one per line', 'اكتب نصين، سطر لكل واحد'),
      empty: F('No words found', 'لم أجد كلمات'),
    },
    run(text, o, ctx) {
      const list = linesOf(text).map((l) => l.trim()).filter(Boolean);
      if (list.length < 2) throw new Error(ctx.s('bad'));
      const setA = new Set(words(list[0]).map((w) => w.toLowerCase()));
      const setB = new Set(words(list[1]).map((w) => w.toLowerCase()));
      if (!setA.size || !setB.size) throw new Error(ctx.s('empty'));
      const shared = [...setA].filter((w) => setB.has(w));
      const union = new Set([...setA, ...setB]);
      const score = Math.round((shared.length / union.size) * 1000) / 1000;
      return out(String(score), ctx.s('score') + ': ' + score, { name: 'jaccard.txt', kv: [[ctx.s('score'), String(score)], [ctx.s('shared'), String(shared.length)]] });
    },
  }),
};
