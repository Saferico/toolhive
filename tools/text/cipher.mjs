/* tools/text/cipher.mjs — Morse code and the Caesar shift, both directions. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...',
  8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
  '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-',
  '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
};
const FROM = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

function encodeMorse(text) {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  const out = [];
  const skipped = new Set();
  for (const w of words) {
    const letters = [];
    for (const ch of w) {
      if (MORSE[ch]) letters.push(MORSE[ch]);
      else skipped.add(ch);
    }
    if (letters.length) out.push(letters.join(' '));
  }
  return { text: out.join(' / '), skipped: [...skipped] };
}

function decodeMorse(text) {
  const words = text.trim().split(/\s*\/\s*|\s{3,}/);
  const out = [];
  const skipped = new Set();
  for (const w of words) {
    if (!w.trim()) continue;
    const letters = [];
    for (const code of w.trim().split(/\s+/)) {
      if (FROM[code]) letters.push(FROM[code]);
      else skipped.add(code);
    }
    out.push(letters.join(''));
  }
  return { text: out.join(' '), skipped: [...skipped] };
}

function shiftChar(ch, n) {
  const code = ch.charCodeAt(0);
  if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + n + 26) % 26) + 65);
  if (code >= 97 && code <= 122) return String.fromCharCode(((code - 97 + n + 26) % 26) + 97);
  return ch;
}

export const tools = {
  'morse-code': {
    strings: {
      label: F('Text, or Morse code', 'نص، أو شيفرة مورس'),
      run: F('Translate', 'ترجم'),
      done: F('Translated', 'تمت الترجمة'),
      bad: F('Type some text, or Morse made of dots, dashes and slashes', 'اكتب نصاً، أو مورساً من نقاط وشرطات ومائلة'),
      dir: F('Direction', 'الاتجاه'),
      chars: F('Characters', 'الأحرف'),
      skipped: F('Skipped', 'تم تجاهله'),
      mode: F('Mode', 'الوضع'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 4, placeholder: 'SOS  /  ... --- ...', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'dir', type: 'select', value: 'auto', label: ctx.s('dir'), options: [
            { value: 'auto', label: F('Detect automatically', 'تعرّف تلقائي')[ctx.lang] },
            { value: 'encode', label: F('Text to Morse', 'نص إلى مورس')[ctx.lang] },
            { value: 'decode', label: F('Morse to text', 'مورس إلى نص')[ctx.lang] },
          ] },
        ],
        run: (text, o) => {
          const raw = text.trim();
          if (!raw) throw new Error(ctx.s('bad'));
          let mode = o.dir;
          if (mode === 'auto') mode = /^[.\-\/\s]+$/.test(raw) ? 'decode' : 'encode';
          const res = mode === 'decode' ? decodeMorse(raw) : encodeMorse(raw);
          if (!res.text) throw new Error(ctx.s('bad'));
          return {
            text: res.text,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(res.text, 'text/plain;charset=utf-8'), name: mode === 'decode' ? 'morse-decoded.txt' : 'morse-code.txt' }],
            kv: [
              [ctx.s('mode'), mode === 'decode' ? F('Morse to text', 'مورس إلى نص')[ctx.lang] : F('Text to Morse', 'نص إلى مورس')[ctx.lang]],
              [ctx.s('chars'), String(res.text.replace(/\s/g, '').length)],
              [ctx.s('skipped'), res.skipped.length ? res.skipped.join(' ') : '0'],
            ],
          };
        },
      });
    },
  },

  'caesar-cipher': {
    strings: {
      label: F('Text to shift', 'النص المطلوب إزاحته'),
      run: F('Shift it', 'أزحه'),
      done: F('Shifted', 'تمت الإزاحة'),
      bad: F('Type some text first', 'اكتب نصاً أولاً'),
      shift: F('Shift', 'الإزاحة'),
      dir: F('Direction', 'الاتجاه'),
      letters: F('Letters shifted', 'أحرف تمت إزاحتها'),
      rot: F('ROT13', 'ROT13'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 5, placeholder: 'Hello, World!', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'shift', type: 'number', value: 13, label: ctx.s('shift'), help: ctx.s('rot') + ' = 13' },
          { name: 'dir', type: 'select', value: 'encode', label: ctx.s('dir'), options: [
            { value: 'encode', label: F('Encode (shift forward)', 'تشفير (إزاحة للأمام)')[ctx.lang] },
            { value: 'decode', label: F('Decode (shift back)', 'فك (إزاحة للخلف)')[ctx.lang] },
          ] },
        ],
        run: (text, o) => {
          if (!text.trim()) throw new Error(ctx.s('bad'));
          const raw = Math.trunc(Number(o.shift));
          if (!Number.isFinite(raw)) throw new Error(ctx.s('bad'));
          const shift = ((o.dir === 'decode' ? -raw : raw) % 26 + 26) % 26;
          let letters = 0;
          const body = [...text].map((ch) => {
            const out = shiftChar(ch, shift);
            if (out !== ch) letters += 1;
            return out;
          }).join('');
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'caesar.txt' }],
            kv: [
              [ctx.s('shift'), String(((raw % 26) + 26) % 26)],
              [ctx.s('letters'), String(letters)],
              [ctx.s('dir'), o.dir === 'decode' ? F('Decode', 'فك')[ctx.lang] : F('Encode', 'تشفير')[ctx.lang]],
            ],
          };
        },
      });
    },
  },
};

export default tools;
