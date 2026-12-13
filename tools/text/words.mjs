/* tools/text/words.mjs — write a whole number out in English or Arabic. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const EN_SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

function enGroup(n) {
  const out = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) out.push(EN_ONES[h] + ' hundred');
  if (r) {
    if (r < 20) out.push(EN_ONES[r]);
    else {
      const t = EN_TENS[Math.floor(r / 10)];
      const o = r % 10;
      out.push(o ? t + '-' + EN_ONES[o] : t);
    }
  }
  return out.join(' ');
}

function enWords(n) {
  if (n === 0) return 'zero';
  const groups = [];
  let rest = n;
  let scale = 0;
  while (rest > 0) {
    const g = rest % 1000;
    if (g) groups.unshift([g, scale]);
    rest = Math.floor(rest / 1000);
    scale += 1;
  }
  return groups.map(([g, s]) => [enGroup(g), EN_SCALES[s]].filter(Boolean).join(' ')).join(' ');
}

const AR_ONES = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة',
  'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const AR_HUNDREDS = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];
const AR_SCALES = [
  null,
  ['ألف', 'ألفان', 'آلاف', 'ألفاً'],
  ['مليون', 'مليونان', 'ملايين', 'مليوناً'],
  ['مليار', 'ملياران', 'مليارات', 'ملياراً'],
  ['تريليون', 'تريليونان', 'تريليونات', 'تريليوناً'],
];

function arGroup(n) {
  const out = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) out.push(AR_HUNDREDS[h]);
  if (r) {
    if (r < 20) out.push(AR_ONES[r]);
    else {
      const t = AR_TENS[Math.floor(r / 10)];
      const o = r % 10;
      out.push(o ? AR_ONES[o] + ' و' + t : t);
    }
  }
  return out.join(' و');
}

function arScaled(g, s) {
  if (!s) return arGroup(g);
  const forms = AR_SCALES[s];
  if (g === 1) return forms[0];
  if (g === 2) return forms[1];
  if (g <= 10) return arGroup(g) + ' ' + forms[2];
  return arGroup(g) + ' ' + forms[3];
}

function arWords(n) {
  if (n === 0) return 'صفر';
  const parts = [];
  let rest = n;
  let scale = 0;
  const groups = [];
  while (rest > 0) {
    const g = rest % 1000;
    if (g) groups.unshift([g, scale]);
    rest = Math.floor(rest / 1000);
    scale += 1;
  }
  for (const [g, s] of groups) parts.push(arScaled(g, s));
  return parts.join(' و');
}

export const tools = {
  'number-to-words': {
    strings: {
      label: F('A whole number', 'عدد صحيح'),
      run: F('Write it out', 'اكتبه بالحروف'),
      done: F('Written out', 'تمت الكتابة'),
      bad: F('Enter a whole number, digits only', 'أدخل عدداً صحيحاً بالأرقام فقط'),
      lang: F('Language of the words', 'لغة الكتابة'),
      digits: F('Digits', 'الأرقام'),
      words: F('Words', 'الحروف'),
      group: F('Groups of three', 'مجموعات من ثلاثة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '1234', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'lang', type: 'select', value: 'en', label: ctx.s('lang'), options: [
            { value: 'en', label: F('English', 'الإنجليزية')[ctx.lang] },
            { value: 'ar', label: F('Arabic', 'العربية')[ctx.lang] },
          ] },
        ],
        run: (text, o) => {
          const raw = text.trim().replace(/[, _]/g, '');
          if (!/^-?\d+$/.test(raw)) throw new Error(ctx.s('bad'));
          const neg = raw.startsWith('-');
          const digits = raw.replace(/^-/, '').replace(/^0+(?=\d)/, '');
          if (digits.length > 15) throw new Error(ctx.s('bad'));
          const n = Number(digits);
          const body = o.lang === 'ar' ? arWords(n) : enWords(n);
          const words = neg ? (o.lang === 'ar' ? 'سالب ' + body : 'minus ' + body) : body;
          const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
          return {
            text: words,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(words, 'text/plain;charset=utf-8'), name: 'number-in-words.txt' }],
            kv: [
              [ctx.s('digits'), neg ? '-' + grouped : grouped],
              [ctx.s('group'), String(Math.ceil(digits.length / 3))],
              [ctx.s('words'), String(words.split(/\s+/).filter(Boolean).length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
