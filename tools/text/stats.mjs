/* tools/text/stats.mjs — measurements of a piece of text.
 *
 * Every number here is counted, not estimated, except syllables: those use the
 * standard vowel-group rule and the tools say so on the page, because English
 * spelling cannot be counted exactly by rule.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { L as LBL } from '../_labels.mjs';

const F = (en, ar) => ({ en, ar });

const words = (s) => s.split(/\s+/).filter(Boolean);
const wordList = (s) => (s.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu) || []);
const sentences = (s) => s.split(/(?<=[.!?؟…])\s+/).map((x) => x.trim()).filter(Boolean);
const paragraphs = (s) => s.trim() ? s.trim().split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean) : [];

export function syllablesIn(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  let groups = w
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '')
    .match(/[aeiouy]{1,3}/g);
  let n = groups ? groups.length : 1;
  if (n === 0) n = 1;
  return n;
}

const totalSyllables = (list) => list.reduce((a, w) => a + syllablesIn(w), 0);

const S = {
  run: F('Measure', 'قِس'),
  done: F('Measured', 'تم القياس'),
  empty: F('Type or paste some text first', 'اكتب أو الصق نصاً أولاً'),
};

function statTool({ label, placeholder, run, note, extraStrings = {} }) {
  return {
    strings: { ...S, ...L, label, ...extraStrings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 10, placeholder },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const out = run(text, ctx);
          const body = typeof out === 'string' ? out : out.text;
          return {
            text: body,
            note: note ? ctx.s(note) : ctx.s('done'),
            downloads: [{ blob: blobFromText(`${body}\n`, 'text/plain;charset=utf-8'), name: `${label.en.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt` }],
            kv: out.kv,
          };
        },
      });
    },
  };
}

const L = {
  words: F('Words', 'الكلمات'),
  chars: F('Characters', 'الأحرف'),
  sentences: F('Sentences', 'الجمل'),
  paragraphs: F('Paragraphs', 'الفقرات'),
  avgWords: F('Words per sentence', 'كلمات لكل جملة'),
  avgLen: F('Average word length', 'متوسط طول الكلمة'),
  unique: F('Unique words', 'كلمات مختلفة'),
  ratio: F('Unique ratio', 'نسبة التكرار'),
  syl: F('Syllables', 'المقاطع'),
  sylPerWord: F('Syllables per word', 'مقاطع لكل كلمة'),
  lines: F('Lines', 'الأسطر'),
  blank: F('Blank lines', 'أسطر فارغة'),
  longest: F('Longest word', 'أطول كلمة'),
  longestLen: F('Its length', 'طوله'),
  ease: F('Reading ease', 'سهولة القراءة'),
  grade: F('US grade level', 'المستوى الدراسي'),
  minutes: F('At 200 words a minute', 'بمعدل 200 كلمة في الدقيقة'),
  upper: F('Uppercase letters', 'أحرف كبيرة'),
  lower: F('Lowercase letters', 'أحرف صغيرة'),
  digits: F('Digits', 'أرقام'),
  spaces: F('Spaces', 'مسافات'),
  punct: F('Punctuation marks', 'علامات ترقيم'),
  other: F('Other characters', 'أحرف أخرى'),
  sum: F('Sum of the digits', 'مجموع الأرقام'),
  emoji: F('Emoji found', 'الرموز التعبيرية'),
  list: F('What was found', 'ما تم إيجاده'),
};

const tools = {
  'sentence-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'Hello there. How are you? Fine!',
    extraStrings: { sentences: L.sentences },
    run: (text, ctx) => {
      const sents = sentences(text);
      const w = words(text).length;
      const out = `${sents.length} ${sents.length === 1 ? 'sentence' : 'sentences'}`;
      return {
        text: out,
        kv: [
          [ctx.s('sentences'), String(sents.length)],
          [ctx.s('words'), String(w)],
          [ctx.s('avgWords'), sents.length ? (w / sents.length).toFixed(2) : '0'],
        ],
      };
    },
  }),
  'paragraph-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'First paragraph.\n\nSecond paragraph.',
    run: (text, ctx) => {
      const paras = paragraphs(text);
      const w = words(text).length;
      return {
        text: `${paras.length} ${paras.length === 1 ? 'paragraph' : 'paragraphs'}`,
        kv: [
          [ctx.s('paragraphs'), String(paras.length)],
          [ctx.s('words'), String(w)],
          [ctx.s('sentences'), String(sentences(text).length)],
        ],
      };
    },
  }),
  'line-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'one\ntwo\n\nfour',
    run: (text, ctx) => {
      const lines = text.split(/\r?\n/);
      const blank = lines.filter((l) => !l.trim()).length;
      return {
        text: `${lines.length} ${lines.length === 1 ? 'line' : 'lines'}`,
        kv: [
          [ctx.s('lines'), String(lines.length)],
          [ctx.s('blank'), String(blank)],
          [ctx.s('chars'), String([...text].length)],
        ],
      };
    },
  }),
  'reading-time': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'Paste the article here',
    run: (text, ctx) => {
      const w = words(text).length;
      const seconds = Math.round((w / 200) * 60);
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return {
        text: `${m} min ${s} s`,
        kv: [
          [ctx.s('words'), String(w)],
          [ctx.s('minutes'), `${m} min ${s} s`],
          [LBL(ctx, 'at150'), `${Math.floor(Math.round((w / 150) * 60) / 60)} min ${Math.round((w / 150) * 60) % 60} s`],
        ],
      };
    },
  }),
  'unique-word-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'one two two three three three',
    run: (text, ctx) => {
      const list = wordList(text);
      const seen = new Set(list);
      return {
        text: `${seen.size} unique ${seen.size === 1 ? 'word' : 'words'}`,
        kv: [
          [ctx.s('unique'), String(seen.size)],
          [ctx.s('words'), String(list.length)],
          [ctx.s('ratio'), list.length ? (seen.size / list.length).toFixed(2) : '0'],
        ],
      };
    },
  }),
  'average-word-length': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'The quick brown fox',
    run: (text, ctx) => {
      const list = wordList(text);
      const letters = list.reduce((a, w) => a + [...w].length, 0);
      const avg = list.length ? letters / list.length : 0;
      return {
        text: `${avg.toFixed(2)} letters`,
        kv: [
          [ctx.s('avgLen'), avg.toFixed(2)],
          [ctx.s('words'), String(list.length)],
          [ctx.s('chars'), String(letters)],
        ],
      };
    },
  }),
  'longest-word': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'I saw a magnificent elephant today',
    run: (text, ctx) => {
      const list = wordList(text);
      if (!list.length) throw new Error('empty');
      let best = list[0];
      for (const w of list) if ([...w].length > [...best].length) best = w;
      const len = [...best].length;
      const ties = [...new Set(list.filter((w) => [...w].length === len))];
      return {
        text: best,
        kv: [
          [ctx.s('longest'), best],
          [ctx.s('longestLen'), String(len)],
          [LBL(ctx, 'allWords'), ties.join(', ')],
        ],
      };
    },
  }),
  'syllable-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'The cat sat on the mat',
    note: 'note',
    extraStrings: { note: F('Counted with the vowel-group rule, so treat it as an estimate', 'محسوب بقاعدة مجموعات الحروف المتحركة، فاعتبره تقديراً') },
    run: (text, ctx) => {
      const list = wordList(text);
      const total = totalSyllables(list);
      return {
        text: `${total} ${total === 1 ? 'syllable' : 'syllables'}`,
        kv: [
          [ctx.s('syl'), String(total)],
          [ctx.s('words'), String(list.length)],
          [ctx.s('sylPerWord'), list.length ? (total / list.length).toFixed(2) : '0'],
        ],
      };
    },
  }),
  'readability-score': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'The cat sat on the mat.',
    extraStrings: { ease: L.ease, grade: L.grade },
    run: (text, ctx) => {
      const list = wordList(text);
      const sents = sentences(text).length || 1;
      const w = list.length || 1;
      const syl = totalSyllables(list) || 1;
      const ease = 206.835 - 1.015 * (w / sents) - 84.6 * (syl / w);
      const grade = 0.39 * (w / sents) + 11.8 * (syl / w) - 15.59;
      return {
        text: ease.toFixed(1),
        kv: [
          [ctx.s('ease'), ease.toFixed(1)],
          [ctx.s('grade'), grade.toFixed(1)],
          [ctx.s('words'), String(list.length)],
          [ctx.s('sentences'), String(sents)],
          [ctx.s('syl'), String(totalSyllables(list))],
        ],
      };
    },
  }),
  'case-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'AbC 123!',
    run: (text, ctx) => {
      let upper = 0, lower = 0, digits = 0, spaces = 0, punct = 0, other = 0;
      for (const ch of text) {
        if (/\p{Lu}/u.test(ch)) upper++;
        else if (/\p{Ll}/u.test(ch)) lower++;
        else if (/\p{Nd}/u.test(ch)) digits++;
        else if (/\s/u.test(ch)) spaces++;
        else if (/\p{P}/u.test(ch)) punct++;
        else other++;
      }
      return {
        text: `${upper} upper, ${lower} lower, ${digits} digits, ${spaces} spaces, ${punct} punctuation, ${other} other`,
        kv: [
          [ctx.s('upper'), String(upper)],
          [ctx.s('lower'), String(lower)],
          [ctx.s('digits'), String(digits)],
          [ctx.s('spaces'), String(spaces)],
          [ctx.s('punct'), String(punct)],
          [ctx.s('other'), String(other)],
        ],
      };
    },
  }),
  'digit-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'a1b22c333',
    run: (text, ctx) => {
      const digits = [...text].filter((c) => /\p{Nd}/u.test(c));
      const sum = digits.reduce((a, c) => a + Number(c), 0);
      return {
        text: `${digits.length} ${digits.length === 1 ? 'digit' : 'digits'}`,
        kv: [
          [ctx.s('digits'), String(digits.length)],
          [ctx.s('sum'), String(sum)],
          [LBL(ctx, 'averageValue'), digits.length ? (sum / digits.length).toFixed(2) : '0'],
        ],
      };
    },
  }),
  'punctuation-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'Hi, there! How are you?',
    run: (text, ctx) => {
      const marks = [...text].filter((c) => /\p{P}/u.test(c));
      const counts = new Map();
      for (const m of marks) counts.set(m, (counts.get(m) || 0) + 1);
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      return {
        text: `${marks.length} ${marks.length === 1 ? 'mark' : 'marks'}`,
        kv: [
          [ctx.s('punct'), String(marks.length)],
          ...top.map(([m, n]) => [m, String(n)]),
        ],
      };
    },
  }),
  'emoji-count': statTool({
    label: F('Your text', 'نصك'),
    placeholder: 'hi 😀🎉 there',
    run: (text, ctx) => {
      const found = text.match(/\p{Extended_Pictographic}(\uFE0F|\u200D\p{Extended_Pictographic})*/gu) || [];
      return {
        text: `${found.length} ${found.length === 1 ? 'emoji' : 'emoji'}`,
        kv: [
          [ctx.s('emoji'), String(found.length)],
          [ctx.s('list'), found.length ? found.join(' ') : '—'],
          [ctx.s('chars'), String([...text].length)],
        ],
      };
    },
  }),
};

export { tools };
export default tools;
