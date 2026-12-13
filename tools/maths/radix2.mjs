/* tools/maths/radix2.mjs — single-direction base conversion.
 *
 * Each tool takes a number written in one base and shows it in another. The
 * arithmetic is done with BigInt, so a 64-bit value or a long hex string
 * converts exactly instead of losing digits past 2^53 the way parseInt does.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const BASES = {
  2: { en: 'binary', ar: 'ثنائي', digits: /^[01]+$/ },
  8: { en: 'octal', ar: 'ثماني', digits: /^[0-7]+$/ },
  10: { en: 'decimal', ar: 'عشري', digits: /^[0-9]+$/ },
  16: { en: 'hexadecimal', ar: 'ست عشري', digits: /^[0-9a-f]+$/ },
};

const MAX_DIGITS = 4096;

function parseBase(text, base) {
  let raw = String(text).trim().toLowerCase().replace(/[\s_,]/g, '');
  if (base === 2) raw = raw.replace(/^0b/, '');
  else if (base === 8) raw = raw.replace(/^0o/, '');
  else if (base === 16) raw = raw.replace(/^0x/, '');
  else raw = raw.replace(/^0d/, '');
  if (!raw) throw new Error('empty');
  if (raw.length > MAX_DIGITS) throw new Error('long');
  if (raw[0] === '-') throw new Error('negative');
  if (!BASES[base].digits.test(raw)) throw new Error('digits');
  let v = 0n;
  const B = BigInt(base);
  for (const ch of raw) v = v * B + BigInt(parseInt(ch, 16));
  return { raw, value: v };
}

function radixTool(from, to) {
  return {
    strings: {
      label: F(`A number in ${BASES[from].en}`, `عدد بـ${BASES[from].ar}`),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      decimal: F('Decimal', 'عشري'),
      hex: F('Hexadecimal', 'ست عشري'),
      octal: F('Octal', 'ثماني'),
      binary: F('Binary', 'ثنائي'),
      bits: F('Bits in the value', 'عدد البتات'),
      bad: F(`That is not a ${BASES[from].en} number: use only ${from === 2 ? '0 and 1' : from === 8 ? 'digits 0 to 7' : from === 16 ? 'digits 0-9 and a-f' : 'digits 0 to 9'}`, `هذا ليس عدداً ${BASES[from].ar}: استخدم فقط ${from === 2 ? '0 و1' : from === 8 ? 'الأرقام من 0 إلى 7' : from === 16 ? 'الأرقام 0-9 وa-f' : 'الأرقام من 0 إلى 9'}`),
      negative: F('Only whole, non-negative numbers can be converted here', 'التحويل هنا للأعداد الصحيحة غير السالبة فقط'),
      long: F('That number has too many digits', 'هذا العدد يحتوي على خانات أكثر من اللازم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: from === 2 ? '11111111' : from === 16 ? 'ff' : '255', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          let parsed;
          try {
            parsed = parseBase(text, from);
          } catch (err) {
            throw new Error(err.message === 'negative' ? ctx.s('negative') : err.message === 'long' ? ctx.s('long') : ctx.s('bad'));
          }
          const { raw, value } = parsed;
          const out = value.toString(to);
          const body = `${raw} (${BASES[from][ctx.lang === 'ar' ? 'ar' : 'en']}) = ${out} (${BASES[to][ctx.lang === 'ar' ? 'ar' : 'en']})`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: `${from}-to-${to}.txt` }],
            kv: [
              [ctx.s('decimal'), value.toString(10)],
              [ctx.s('hex'), value.toString(16)],
              [ctx.s('octal'), value.toString(8)],
              [ctx.s('binary'), value.toString(2).length > 64 ? `${value.toString(2).slice(0, 64)}…` : value.toString(2)],
              [ctx.s('bits'), String(value === 0n ? 1 : value.toString(2).length)],
            ],
          };
        },
      });
    },
  };
}

const tools = {
  'binary-to-decimal': radixTool(2, 10),
  'decimal-to-binary': radixTool(10, 2),
  'decimal-to-hex': radixTool(10, 16),
  'hex-to-decimal': radixTool(16, 10),
  'decimal-to-octal': radixTool(10, 8),
  'octal-to-decimal': radixTool(8, 10),
  'binary-to-hex': radixTool(2, 16),
  'hex-to-binary': radixTool(16, 2),
};

export { tools };
export default tools;
