/* tools/dev/checks.mjs — check digits for cards, barcodes, books and bank accounts. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const digitsOnly = (s) => String(s).replace(/[\s-]/g, '');

export function luhnValid(digits) {
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function luhnCheck(partial) {
  let sum = 0, dbl = true;
  for (let i = partial.length - 1; i >= 0; i--) {
    let d = Number(partial[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return (10 - (sum % 10)) % 10;
}

function brand(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'American Express';
  if (/^(6011|65|64[4-9])/.test(digits)) return 'Discover';
  if (/^3(0[0-5]|[68])/.test(digits)) return 'Diners Club';
  if (/^35/.test(digits)) return 'JCB';
  return '—';
}

export function eanCheckDigit(twelve) {
  let sum = 0;
  for (let i = 0; i < twelve.length; i++) sum += Number(twelve[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

const ISBN10 = (s) => String(s).replace(/[\s-]/g, '').toUpperCase();

export function isbn10Valid(code) {
  if (!/^\d{9}[\dX]$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += (10 - i) * (code[i] === 'X' ? 10 : Number(code[i]));
  return sum % 11 === 0;
}

export function isbn10To13(code) {
  const core = '978' + code.slice(0, 9);
  return core + eanCheckDigit(core);
}

export function isbn13To10(code) {
  const core = code.slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += (10 - i) * Number(core[i]);
  const check = (11 - (sum % 11)) % 11;
  return core + (check === 10 ? 'X' : String(check));
}

const IBAN_LEN = {
  AL: 28, AD: 24, AT: 20, AZ: 28, BH: 22, BY: 28, BE: 16, BA: 20, BR: 29, BG: 22, CR: 22, HR: 21,
  CY: 28, CZ: 24, DK: 18, DO: 28, EG: 29, SV: 28, EE: 20, FO: 18, FI: 18, FR: 27, GE: 22, DE: 22,
  GI: 23, GR: 27, GL: 18, GT: 28, HU: 28, IS: 26, IQ: 23, IE: 22, IL: 23, IT: 27, JO: 30, KZ: 20,
  XK: 20, KW: 30, LV: 21, LB: 28, LI: 21, LT: 20, LU: 20, MK: 19, MT: 31, MR: 27, MU: 30, MD: 24,
  MC: 27, ME: 22, NL: 18, NO: 15, PK: 24, PS: 29, PL: 28, PT: 25, QA: 29, RO: 24, LC: 32, SM: 27,
  ST: 25, SA: 24, RS: 22, SC: 31, SK: 24, SI: 19, ES: 24, SE: 24, CH: 21, TL: 23, TN: 24, TR: 26,
  UA: 29, AE: 23, GB: 22, VA: 22, VG: 24,
};

export function ibanCheck(raw) {
  const code = String(raw).replace(/[\s-]/g, '').toUpperCase();
  const country = code.slice(0, 2);
  const expected = IBAN_LEN[country];
  const rearranged = code.slice(4) + code.slice(0, 4);
  let rest = 0n;
  for (const ch of rearranged) {
    const part = /[0-9]/.test(ch) ? ch : String(ch.charCodeAt(0) - 55);
    for (const d of part) rest = (rest * 10n + BigInt(d)) % 97n;
  }
  return {
    code, country, expected, actual: code.length,
    lengthOk: expected !== undefined && code.length === expected,
    known: expected !== undefined,
    valid: rest === 1n,
    check: code.slice(2, 4),
  };
}

export const tools = {
  'luhn-check': {
    strings: {
      label: F('A card number', 'رقم بطاقة'),
      run: F('Check it', 'افحصه'),
      done: F('Checked', 'تم الفحص'),
      bad: F('Enter the digits of a card number', 'أدخل أرقام البطاقة'),
      valid: F('Valid', 'صالح'),
      invalid: F('Not valid', 'غير صالح'),
      checkDigit: F('Check digit', 'رقم التحقق'),
      length: F('Digits', 'الأرقام'),
      brand: F('Brand', 'الجهة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '4242 4242 4242 4242', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const digits = digitsOnly(text);
          if (!/^\d{8,19}$/.test(digits)) throw new Error(ctx.s('bad'));
          const ok = luhnValid(digits);
          const body = ok ? ctx.s('valid') : ctx.s('invalid');
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'luhn.txt' }],
            kv: [
              [ctx.s('valid'), String(ok)],
              [ctx.s('checkDigit'), String(luhnCheck(digits.slice(0, -1)))],
              [ctx.s('length'), String(digits.length)],
              [ctx.s('brand'), brand(digits)],
            ],
          };
        },
      });
    },
  },
  'ean-check': {
    strings: {
      label: F('A barcode number', 'رقم باركود'),
      run: F('Check it', 'افحصه'),
      done: F('Checked', 'تم الفحص'),
      bad: F('Enter 7, 8, 12 or 13 digits', 'أدخل 7 أو 8 أو 12 أو 13 رقماً'),
      valid: F('Valid', 'صالح'),
      invalid: F('Not valid', 'غير صالح'),
      checkDigit: F('Check digit', 'رقم التحقق'),
      type: F('Type', 'النوع'),
      full: F('With check digit', 'مع رقم التحقق'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '4006381333931', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const digits = digitsOnly(text);
          if (!/^\d{7,13}$/.test(digits)) throw new Error(ctx.s('bad'));
          const type = digits.length >= 12 ? (digits.length === 12 ? 'EAN-13' : digits.length === 13 ? 'EAN-13' : 'GTIN') : digits.length === 8 ? 'EAN-8' : 'EAN-8';
          const core = digits.length === 12 || digits.length === 7 ? digits : digits.slice(0, -1);
          const check = digits.length === 12 || digits.length === 7 ? eanCheckDigit(core) : Number(digits.slice(-1));
          const expected = eanCheckDigit(core);
          const ok = expected === check;
          const body = ok ? ctx.s('valid') : ctx.s('invalid');
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'ean.txt' }],
            kv: [
              [ctx.s('valid'), String(ok)],
              [ctx.s('checkDigit'), String(expected)],
              [ctx.s('full'), core + String(expected)],
              [ctx.s('type'), type],
            ],
          };
        },
      });
    },
  },
  'isbn-convert': {
    strings: {
      label: F('An ISBN-10 or ISBN-13', 'ISBN-10 أو ISBN-13'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Enter a valid ISBN-10 or ISBN-13', 'أدخل ISBN-10 أو ISBN-13 صالحاً'),
      ten: F('ISBN-10', 'ISBN-10'),
      thirteen: F('ISBN-13', 'ISBN-13'),
      valid: F('Valid', 'صالح'),
      prefix: F('Prefix', 'البادئة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '0-306-40615-2', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const code = ISBN10(text);
          let ten, thirteen;
          if (/^\d{9}[\dX]$/.test(code)) {
            if (!isbn10Valid(code)) throw new Error(ctx.s('bad'));
            ten = code;
            thirteen = isbn10To13(code);
          } else if (/^97[89]\d{10}$/.test(code)) {
            const core = code.slice(0, 12);
            if (eanCheckDigit(core) !== Number(code.slice(-1))) throw new Error(ctx.s('bad'));
            thirteen = code;
            ten = code.startsWith('978') ? isbn13To10(code) : null;
          } else {
            throw new Error(ctx.s('bad'));
          }
          const body = ten ? `${ctx.s('ten')}: ${ten}\n${ctx.s('thirteen')}: ${thirteen}` : `${ctx.s('thirteen')}: ${thirteen}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'isbn.txt' }],
            kv: [
              [ctx.s('ten'), ten || '—'],
              [ctx.s('thirteen'), thirteen],
              [ctx.s('prefix'), thirteen.slice(0, 3)],
              [ctx.s('valid'), 'true'],
            ],
          };
        },
      });
    },
  },
  'iban-validate': {
    strings: {
      label: F('An IBAN', 'رقم IBAN'),
      run: F('Check it', 'افحصه'),
      done: F('Checked', 'تم الفحص'),
      bad: F('Enter an IBAN: two country letters, two check digits, then the account', 'أدخل IBAN: حرفان للدولة ورقمان للتحقق ثم الحساب'),
      valid: F('Valid', 'صالح'),
      invalid: F('Not valid', 'غير صالح'),
      country: F('Country', 'الدولة'),
      check: F('Check digits', 'أرقام التحقق'),
      length: F('Length', 'الطول'),
      expected: F('Expected length', 'الطول المتوقع'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'GB82 WEST 1234 5698 7654 32', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = String(text).replace(/\s/g, '');
          if (!/^[A-Za-z]{2}\d{2}[A-Za-z0-9]{6,30}$/.test(raw)) throw new Error(ctx.s('bad'));
          const r = ibanCheck(raw);
          const ok = r.valid && r.lengthOk;
          const body = ok ? ctx.s('valid') : ctx.s('invalid');
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${r.code}\n${body}\n`, 'text/plain;charset=utf-8'), name: 'iban.txt' }],
            kv: [
              [ctx.s('valid'), String(ok)],
              [ctx.s('country'), r.country],
              [ctx.s('check'), r.check],
              [ctx.s('length'), String(r.actual)],
              [ctx.s('expected'), r.known ? String(r.expected) : '—'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
