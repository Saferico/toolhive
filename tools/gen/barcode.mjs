/* tools/gen/barcode.mjs — an EAN-13 barcode drawn as SVG in the page. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R = L.map((p) => p.split('').map((c) => (c === '1' ? '0' : '1')).join(''));
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

export function eanCheckDigit(twelve) {
  let sum = 0;
  for (let i = 0; i < twelve.length; i++) sum += Number(twelve[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

export function eanBits(code) {
  if (!/^\d{13}$/.test(code)) throw new Error('BAD');
  const parity = PARITY[Number(code[0])];
  let bits = '101';
  for (let i = 0; i < 6; i++) {
    const d = Number(code[i + 1]);
    bits += parity[i] === 'L' ? L[d] : G[d];
  }
  bits += '01010';
  for (let i = 7; i < 13; i++) bits += R[Number(code[i])];
  bits += '101';
  return bits;
}

export const tools = {
  'barcode-ean13': {
    strings: {
      label: F('12 or 13 digits', '12 أو 13 رقماً'),
      run: F('Draw the barcode', 'ارسم الباركود'),
      done: F('EAN-13 {c}', 'EAN-13 {c}'),
      bad: F('Enter 12 or 13 digits', 'أدخل 12 أو 13 رقماً'),
      digits: F('Digits', 'الأرقام'),
      modules: F('Modules', 'الوحدات'),
      check: F('Check digit', 'رقم التحقق'),
      height: F('Bar height (px)', 'ارتفاع الأعمدة (بكسل)'),
      scale: F('Bar width (px)', 'عرض العمود (بكسل)'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '4006381333931', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'scale', type: 'number', value: 3, min: 1, max: 10, label: ctx.s('scale') },
          { name: 'height', type: 'number', value: 90, min: 20, max: 300, label: ctx.s('height') },
        ],
        run: (text, o) => {
          const raw = String(text).replace(/\s/g, '');
          if (!/^\d{12,13}$/.test(raw)) throw new Error(ctx.s('bad'));
          const code = raw.length === 12 ? raw + eanCheckDigit(raw) : raw;
          if (raw.length === 13 && eanCheckDigit(raw.slice(0, 12)) !== Number(raw[12])) throw new Error(ctx.s('bad'));
          const bits = eanBits(code);
          const scale = Math.max(1, Number(o.scale) || 3);
          const barH = Math.max(20, Number(o.height) || 90);
          const quiet = 10;
          const width = (bits.length + quiet * 2) * scale;
          const height = barH + 22;
          let x = quiet;
          const rects = [];
          for (let i = 0; i < bits.length; i++) {
            if (bits[i] === '1') {
              const guard = i < 3 || (i >= 45 && i < 50) || i >= 92;
              rects.push(`<rect x="${x * scale}" y="0" width="${scale}" height="${guard ? barH + 8 : barH}"/>`);
            }
            x += 1;
          }
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
            + `<rect width="${width}" height="${height}" fill="#ffffff"/>`
            + `<g fill="#000000">${rects.join('')}</g>`
            + `<text x="${width / 2}" y="${height - 4}" font-family="monospace" font-size="12" text-anchor="middle">${code}</text>`
            + '</svg>';
          return {
            text: svg,
            note: ctx.s('done', { c: code }),
            downloads: [{ blob: blobFromText(svg, 'image/svg+xml;charset=utf-8'), name: `${code}.svg` }],
            kv: [
              [ctx.s('digits'), code],
              [ctx.s('modules'), String(bits.length)],
              [ctx.s('check'), String(code[12])],
            ],
          };
        },
      });
    },
  },
};

export default tools;
