/* tools/text/unicode.mjs — normalise Unicode, and see which way a text runs. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const RTL = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
const AR_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/;
const LATIN = /[A-Za-z\u00C0-\u024F]/;

export function classify(text) {
  let rtl = 0, ltr = 0, digits = 0, neutral = 0;
  for (const ch of text) {
    if (RTL.test(ch)) rtl += 1;
    else if (AR_DIGIT.test(ch) || /[0-9]/.test(ch)) digits += 1;
    else if (LATIN.test(ch)) ltr += 1;
    else neutral += 1;
  }
  const direction = rtl && ltr ? 'mixed' : rtl ? 'rtl' : ltr ? 'ltr' : 'neutral';
  return { rtl, ltr, digits, neutral, direction };
}

export const tools = {
  'unicode-normalize': {
    strings: {
      label: F('Paste text', 'الصق نصاً'),
      run: F('Normalise', 'وحّد'),
      done: F('Normalised as {f}', 'وُحّد بصيغة {f}'),
      empty: F('Paste some text first', 'الصق نصاً أولاً'),
      form: F('Form', 'الصيغة'),
      before: F('Code points before', 'نقاط الترميز قبل'),
      after: F('Code points after', 'نقاط الترميز بعد'),
      changed: F('Changed', 'تغيّر'),
      bytes: F('UTF-8 bytes', 'بايتات UTF-8'),
      yes: F('yes', 'نعم'),
      no: F('no', 'لا'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'e\u0301 vs é', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'form', type: 'select', value: 'NFC', label: ctx.s('form'), options: ['NFC', 'NFD', 'NFKC', 'NFKD'].map((v) => ({ value: v, label: v })) }],
        run: (text, o) => {
          if (!text) throw new Error(ctx.s('empty'));
          const form = ['NFC', 'NFD', 'NFKC', 'NFKD'].includes(o.form) ? o.form : 'NFC';
          const out = text.normalize(form);
          const bytes = new TextEncoder().encode(out).length;
          return {
            text: out,
            note: ctx.s('done', { f: form }),
            downloads: [{ blob: blobFromText(out, 'text/plain;charset=utf-8'), name: 'normalised.txt' }],
            kv: [
              [ctx.s('before'), String([...text].length)],
              [ctx.s('after'), String([...out].length)],
              [ctx.s('changed'), out === text ? ctx.s('no') : ctx.s('yes')],
              [ctx.s('bytes'), String(bytes)],
            ],
          };
        },
      });
    },
  },
  'bidi-inspect': {
    strings: {
      label: F('Paste text', 'الصق نصاً'),
      run: F('Inspect it', 'افحصه'),
      done: F('Direction: {d}', 'الاتجاه: {d}'),
      empty: F('Paste some text first', 'الصق نصاً أولاً'),
      rtl: F('Right-to-left characters', 'أحرف من اليمين إلى اليسار'),
      ltr: F('Latin characters', 'أحرف لاتينية'),
      digits: F('Digits', 'الأرقام'),
      neutral: F('Spaces and punctuation', 'مسافات وعلامات'),
      arDigits: F('Arabic-Indic digits', 'أرقام عربية-هندية'),
      mixed: F('mixed', 'مختلط'),
      rtlWord: F('right to left', 'من اليمين إلى اليسار'),
      ltrWord: F('left to right', 'من اليسار إلى اليمين'),
      neutralWord: F('no letters', 'بلا حروف'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'hello مرحبا 123', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text) throw new Error(ctx.s('empty'));
          const c = classify(text);
          const word = c.direction === 'mixed' ? ctx.s('mixed') : c.direction === 'rtl' ? ctx.s('rtlWord') : c.direction === 'ltr' ? ctx.s('ltrWord') : ctx.s('neutralWord');
          const arDigits = [...text].filter((ch) => AR_DIGIT.test(ch)).length;
          return {
            text: word,
            note: ctx.s('done', { d: word }),
            downloads: [{ blob: blobFromText(`${word}\n`, 'text/plain;charset=utf-8'), name: 'direction.txt' }],
            kv: [
              [ctx.s('rtl'), String(c.rtl)],
              [ctx.s('ltr'), String(c.ltr)],
              [ctx.s('digits'), String(c.digits)],
              [ctx.s('neutral'), String(c.neutral)],
              [ctx.s('arDigits'), String(arDigits)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
