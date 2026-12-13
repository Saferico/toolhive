/* tools/gen/arabic.mjs — Arabic placeholder text, made in the page. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const WORDS = [
  'الكتاب', 'الطريق', 'المدينة', 'الشمس', 'القمر', 'البحر', 'السماء', 'البيت', 'الحديقة', 'الشجرة',
  'الطفل', 'المعلمة', 'الصديق', 'الرحلة', 'العمل', 'الوقت', 'الصباح', 'المساء', 'الليل', 'النافذة',
  'كتب', 'قرأ', 'ذهب', 'عاد', 'فتح', 'أغلق', 'بدأ', 'انتهى', 'نظر', 'ابتسم',
  'جميل', 'كبير', 'صغير', 'هادئ', 'سريع', 'بطيء', 'قديم', 'جديد', 'قريب', 'بعيد',
  'في', 'على', 'إلى', 'من', 'مع', 'ثم', 'لكن', 'و', 'بعد', 'قبل',
];

export function arabicText(paragraphs, sentencesPer, wordsPer, lead = '', rand = Math.random) {
  const out = [];
  for (let p = 0; p < paragraphs; p++) {
    const lines = [];
    for (let s = 0; s < sentencesPer; s++) {
      if (p === 0 && s === 0 && lead) { lines.push(`${lead}.`); continue; }
      const words = [];
      for (let w = 0; w < wordsPer; w++) words.push(WORDS[Math.floor(rand() * WORDS.length)]);
      lines.push(`${words.join(' ')}.`);
    }
    out.push(lines.join(' '));
  }
  return out.join('\n\n');
}

export const tools = {
  'arabic-lorem': {
    strings: {
      label: F('Start with this line (optional)', 'ابدأ بهذا السطر (اختياري)'),
      run: F('Make the text', 'أنشئ النص'),
      done: F('Made {n} paragraphs', 'أُنشئت {n} فقرات'),
      doneOne: F('Made 1 paragraph', 'أُنشئت فقرة واحدة'),
      paragraphs: F('Paragraphs', 'الفقرات'),
      sentences: F('Sentences per paragraph', 'الجمل في الفقرة'),
      words: F('Words per sentence', 'الكلمات في الجملة'),
      wordsTotal: F('Words', 'الكلمات'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'نص تجريبي', dir: 'auto' },
        action: ctx.s('run'),
        options: [
          { name: 'paragraphs', type: 'number', value: 3, label: ctx.s('paragraphs'), help: '1 – 20' },
          { name: 'sentences', type: 'number', value: 4, label: ctx.s('sentences'), help: '1 – 20' },
          { name: 'words', type: 'number', value: 9, label: ctx.s('words'), help: '3 – 40' },
        ],
        run: (text, o) => {
          const paragraphs = Math.max(1, Math.min(20, Math.trunc(Number(o.paragraphs)) || 1));
          const sentences = Math.max(1, Math.min(20, Math.trunc(Number(o.sentences)) || 1));
          const words = Math.max(3, Math.min(40, Math.trunc(Number(o.words)) || 9));
          const lead = text.trim().replace(/\.$/, '');
          const body = arabicText(paragraphs, sentences, words, lead);
          return {
            text: body,
            note: paragraphs === 1 ? ctx.s('doneOne') : ctx.s('done', { n: paragraphs }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'arabic-text.txt' }],
            kv: [
              [ctx.s('paragraphs'), String(paragraphs)],
              [ctx.s('sentences'), String(sentences)],
              [ctx.s('words'), String(words)],
              [ctx.s('wordsTotal'), String(paragraphs * sentences * words)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
