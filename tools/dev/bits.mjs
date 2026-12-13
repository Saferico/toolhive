/* tools/dev/bits.mjs — the bit and byte layer under everything else.
 *
 * Numbers are read as decimal, 0x hex or 0b binary. Bit widths are explicit
 * where they matter (reversal, two's complement) because the answer depends on
 * the width you mean.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { L } from '../_labels.mjs';

const F = (en, ar) => ({ en, ar });

const S = {
  run: F('Calculate', 'احسب'),
  done: F('Done', 'تم'),
  bad: F('Enter a whole number, decimal or 0x hex or 0b binary', 'أدخل عدداً صحيحاً عشرياً أو 0x أو 0b'),
  decimal: F('Decimal', 'عشري'),
  hex: F('Hex', 'ست عشري'),
  binary: F('Binary', 'ثنائي'),
  width: F('Width in bits', 'العرض بالبتات'),
};

function parseNum(raw) {
  const s = String(raw).trim().replace(/[_\s]/g, '');
  if (!s) throw new Error('bad');
  let v;
  if (/^-?0x[0-9a-f]+$/i.test(s)) v = parseInt(s.replace(/^-?0x/i, ''), 16) * (s.startsWith('-') ? -1 : 1);
  else if (/^-?0b[01]+$/i.test(s)) v = parseInt(s.replace(/^-?0b/i, ''), 2) * (s.startsWith('-') ? -1 : 1);
  else if (/^-?\d+$/.test(s)) v = Number(s);
  else throw new Error('bad');
  if (!Number.isSafeInteger(v)) throw new Error('bad');
  return v;
}

const bitsOf = (v, width) => {
  const n = BigInt.asUintN(width, BigInt(v));
  return n.toString(2).padStart(width, '0');
};

function tool({ label, placeholder, options, run }) {
  return {
    strings: { ...S, label },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder, dir: 'ltr' },
        action: ctx.s('run'),
        options,
        run: (text, o) => {
          let out;
          try {
            out = run(text, o, ctx);
          } catch (err) {
            if (err.message === 'bad') throw new Error(ctx.s('bad'));
            throw err;
          }
          return {
            text: out.text,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out.text}\n`, 'text/plain;charset=utf-8'), name: out.name || 'bits.txt' }],
            kv: out.kv,
          };
        },
      });
    },
  };
}

const WIDTHS = [8, 16, 32, 64];

const tools = {
  'bitwise-calculator': tool({
    label: F('Two numbers, separated by a comma', 'عددان مفصولان بفاصلة'),
    placeholder: '12, 10',
    options: [{ name: 'op', type: 'select', value: 'and', label: F('Operation', 'العملية'), options: [
      { value: 'and', label: 'AND' }, { value: 'or', label: 'OR' }, { value: 'xor', label: 'XOR' },
      { value: 'not', label: 'NOT (first number)' }, { value: 'shl', label: 'Shift left' }, { value: 'shr', label: 'Shift right' },
    ] }],
    run: (text, o, ctx) => {
      const parts = String(text).split(/[,;]/);
      const a = parseNum(parts[0]);
      const b = parts[1] !== undefined ? parseNum(parts[1]) : 0;
      let value;
      let label;
      if (o.op === 'and') { value = a & b; label = 'AND'; }
      else if (o.op === 'or') { value = a | b; label = 'OR'; }
      else if (o.op === 'xor') { value = a ^ b; label = 'XOR'; }
      else if (o.op === 'not') { value = ~a; label = 'NOT'; }
      else if (o.op === 'shl') { value = a << b; label = '<<'; }
      else { value = a >> b; label = '>>'; }
      const width = 32;
      const out = o.op === 'not' ? `~${a} = ${value}` : `${a} ${label} ${b} = ${value}`;
      return {
        text: out,
        name: 'bitwise.txt',
        kv: [
          [ctx.s('decimal'), String(value)],
          [ctx.s('hex'), `0x${BigInt.asUintN(width, BigInt(value)).toString(16)}`],
          [ctx.s('binary'), bitsOf(value, width).replace(/^0+(?=.)/, '')],
        ],
      };
    },
  }),
  'bit-count': tool({
    label: F('A number', 'عدد'),
    placeholder: '255',
    run: (text, o, ctx) => {
      const v = parseNum(text);
      if (v < 0) throw new Error('bad');
      let n = v;
      let count = 0;
      while (n > 0) { count += n & 1; n = Math.floor(n / 2); }
      return {
        text: `${count} bits set`,
        name: 'popcount.txt',
        kv: [
          [L(ctx, 'bitsSet'), String(count)],
          [ctx.s('binary'), v.toString(2)],
          [L(ctx, 'bitLength'), String(v === 0 ? 1 : v.toString(2).length)],
        ],
      };
    },
  }),
  'bit-reverse': tool({
    label: F('A number', 'عدد'),
    placeholder: '1',
    options: [{ name: 'width', type: 'select', value: '8', label: F('Width in bits', 'العرض بالبتات'), options: WIDTHS.map((w) => ({ value: String(w), label: `${w} bit` })) }],
    run: (text, o, ctx) => {
      const v = parseNum(text);
      const width = Number(o.width) || 8;
      const bits = bitsOf(v, width);
      const reversed = [...bits].reverse().join('');
      const value = parseInt(reversed, 2);
      return {
        text: `${value}`,
        name: 'bit-reverse.txt',
        kv: [
          [L(ctx, 'reversedValue'), String(value)],
          [L(ctx, 'before'), bits],
          [L(ctx, 'after'), reversed],
          [ctx.s('hex'), `0x${value.toString(16)}`],
        ],
      };
    },
  }),
  'byte-swap': tool({
    label: F('A 32-bit value', 'قيمة 32 بت'),
    placeholder: '0x12345678',
    run: (text, o, ctx) => {
      const v = parseNum(text);
      const u = BigInt.asUintN(32, BigInt(v));
      const swapped = ((u & 0xffn) << 24n) | ((u & 0xff00n) << 8n) | ((u & 0xff0000n) >> 8n) | ((u & 0xff000000n) >> 24n);
      const hex = swapped.toString(16).padStart(8, '0');
      return {
        text: `0x${hex}`,
        name: 'byte-swap.txt',
        kv: [
          [L(ctx, 'swapped'), `0x${hex}`],
          [L(ctx, 'decimal'), swapped.toString()],
          [L(ctx, 'before'), `0x${u.toString(16).padStart(8, '0')}`],
        ],
      };
    },
  }),
  'twos-complement': tool({
    label: F('A negative number', 'عدد سالب'),
    placeholder: '-1',
    options: [{ name: 'width', type: 'select', value: '8', label: F('Width in bits', 'العرض بالبتات'), options: WIDTHS.map((w) => ({ value: String(w), label: `${w} bit` })) }],
    run: (text, o, ctx) => {
      const v = parseNum(text);
      const width = Number(o.width) || 8;
      const min = -(2 ** (width - 1));
      if (v >= 0) throw new Error('bad');
      if (v < min) throw new Error('bad');
      const bits = bitsOf(v, width);
      const hex = BigInt.asUintN(width, BigInt(v)).toString(16).padStart(width / 4, '0');
      return {
        text: bits,
        name: 'twos-complement.txt',
        kv: [
          [ctx.s('binary'), bits],
          [ctx.s('hex'), `0x${hex}`],
          [ctx.s('decimal'), String(v)],
          [L(ctx, 'rangeAtWidth'), `${min} to ${2 ** (width - 1) - 1}`],
        ],
      };
    },
  }),
  'hex-dump': {
    strings: { ...S },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: F('Text to dump', 'النص للتفريغ'), rows: 8, placeholder: 'Hello', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const bytes = new TextEncoder().encode(text);
          const lines = [];
          for (let i = 0; i < bytes.length; i += 16) {
            const chunk = [...bytes.subarray(i, i + 16)];
            const hex = chunk.map((b) => b.toString(16).padStart(2, '0')).join(' ');
            const ascii = chunk.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
            lines.push(`${i.toString(16).padStart(8, '0')}  ${hex}  |${ascii}|`);
          }
          const body = lines.join('\n') || '(no bytes)';
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'dump.txt' }],
            kv: [[L(ctx, 'bytes'), String(bytes.length)], [L(ctx, 'lines'), String(lines.length)]],
          };
        },
      });
    },
  },
  'bytes-to-bits': tool({
    label: F('Text or bytes to expand', 'نص أو بايتات للتفكيك'),
    placeholder: 'A',
    options: [{ name: 'group', type: 'checkbox', value: true, label: F('Put a space between bytes', 'ضع مسافة بين البايتات') }],
    run: (text, o, ctx) => {
      const bytes = new TextEncoder().encode(text);
      const groups = [...bytes].map((b) => b.toString(2).padStart(8, '0'));
      const body = o.group ? groups.join(' ') : groups.join('');
      return {
        text: body,
        name: 'bits.txt',
        kv: [
          [L(ctx, 'bits'), String(bytes.length * 8)],
          [L(ctx, 'bytes'), String(bytes.length)],
          [ctx.s('hex'), [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(' ')],
        ],
      };
    },
  }),
};

export { tools };
export default tools;
