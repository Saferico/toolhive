/* tools/text/translit.mjs — Arabic script to Latin letters, for slugs and search. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const MAP = {
  'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'aa', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
  'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z',
  'ع': "'", 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w',
  'ي': 'y', 'ى': 'a', 'ة': 'a', 'ء': "'", 'ؤ': 'w', 'ئ': 'y', 'لا': 'la',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

export function transliterate(text) {
  let out = '';
  for (const ch of text) {
    if (MAP[ch] !== undefined) { out += MAP[ch]; continue; }
    const code = ch.codePointAt(0);
    if ((code >= 0x064b && code <= 0x065f) || code === 0x0640 || code === 0x0670) continue;
    out += ch;
  }
  return out;
}

export const tools = {
  'transliterate-arabic': {
    strings: {
      label: F('Paste Arabic text', 'الصق نصاً عربياً'),
      run: F('Transliterate', 'انقل الحروف'),
      done: F('{n} Arabic letters', '{n} حرفاً عربياً'),
      empty: F('Paste some Arabic first', 'الصق نصاً عربياً أولاً'),
      none: F('There are no Arabic letters in that text', 'لا توجد حروف عربية في هذا النص'),
      slug: F('Slug form', 'صيغة الرابط'),
      letters: F('Arabic letters', 'حروف عربية'),
      length: F('Length', 'الطول'),
      sample: F('سلام عليكم', 'سلام عليكم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: ctx.s('sample'), dir: 'rtl' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const arabic = [...text].filter((ch) => /[\u0600-\u06FF]/.test(ch)).length;
          if (!arabic) throw new Error(ctx.s('none'));
          const out = transliterate(text);
          const slug = out.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-|-$/g, '');
          return {
            text: out,
            note: ctx.s('done', { n: arabic }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/plain;charset=utf-8'), name: 'transliterated.txt' }],
            kv: [
              [ctx.s('slug'), slug],
              [ctx.s('letters'), String(arabic)],
              [ctx.s('length'), String(out.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
