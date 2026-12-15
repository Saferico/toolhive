/* tools/dev/ascii.mjs — character codes: a range as a table, or any text broken down. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const hex4 = (n) => n.toString(16).toUpperCase().padStart(4, '0');

function parseRange(text) {
  const raw = String(text).trim();
  if (!raw) return [32, 126];
  const m = raw.match(/^(\d{1,7})\s*(?:-|–|to)\s*(\d{1,7})$/i);
  if (m) return [Number(m[1]), Number(m[2])];
  if (/^\d{1,7}$/.test(raw)) return [Number(raw), Number(raw)];
  if ([...raw].length === 1) {
    const cp = raw.codePointAt(0);
    return [cp, cp];
  }
  return null;
}

export const tools = {
  'ascii-table': {
    strings: {
      label: F('A range like 32-126, or a single character', 'نطاق مثل 32-126 أو حرف واحد'),
      run: F('Show the table', 'اعرض الجدول'),
      done: F('{n} characters', '{n} حرفاً'),
      bad: F('Use a range like 65-90, a single number, or one character', 'استخدم نطاقاً مثل 65-90 أو رقماً واحداً أو حرفاً واحداً'),
      wide: F('Ask for 4096 characters or fewer', 'اطلب 4096 حرفاً أو أقل'),
      range: F('Range', 'النطاق'),
      count: F('Characters', 'الأحرف'),
      printable: F('Printable', 'قابلة للطباعة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '65-90', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const r = parseRange(text);
          if (!r) throw new Error(ctx.s('bad'));
          const [lo, hi] = r;
          if (lo < 0 || hi > 0x10ffff || lo > hi) throw new Error(ctx.s('bad'));
          if (hi - lo > 4095) throw new Error(ctx.s('wide'));
          const lines = [];
          let printable = 0;
          for (let cp = lo; cp <= hi; cp++) {
            const ch = String.fromCodePoint(cp);
            const disp = cp < 33 || cp === 127 ? '·' : ch;
            if (cp >= 33 && cp !== 127) printable += 1;
            lines.push(`${String(cp).padStart(3)}  U+${hex4(cp)}  ${disp}`);
          }
          const body = lines.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: lines.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'characters.txt' }],
            kv: [
              [ctx.s('range'), `${lo}-${hi}`],
              [ctx.s('count'), String(lines.length)],
              [ctx.s('printable'), String(printable)],
            ],
          };
        },
      });
    },
  },
  'char-info': {
    strings: {
      label: F('Any text', 'أي نص'),
      run: F('Break it down', 'حلّله'),
      done: F('{n} characters', '{n} حرفاً'),
      empty: F('Type something first', 'اكتب شيئاً أولاً'),
      long: F('Keep it to 500 characters', 'اجعل النص 500 حرف أو أقل'),
      chars: F('Characters', 'الأحرف'),
      bytes: F('UTF-8 bytes', 'بايتات UTF-8'),
      nonAscii: F('Non-ASCII', 'غير ASCII'),
      entities: F('Entities', 'الكيانات'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'A€م', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text) throw new Error(ctx.s('empty'));
          const chars = [...text];
          if (chars.length > 500) throw new Error(ctx.s('long'));
          let byteCount = 0, nonAscii = 0;
          const lines = chars.map((ch) => {
            const cp = ch.codePointAt(0);
            const bytes = new TextEncoder().encode(ch);
            byteCount += bytes.length;
            if (cp > 127) nonAscii += 1;
            const byteHex = [...bytes].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
            const disp = cp < 33 || cp === 127 ? '·' : ch;
            return `${disp}  U+${hex4(cp)}  ${cp}  UTF-8 ${byteHex}  &#${cp};`;
          });
          const body = lines.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: chars.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'characters.txt' }],
            kv: [
              [ctx.s('chars'), String(chars.length)],
              [ctx.s('bytes'), String(byteCount)],
              [ctx.s('nonAscii'), String(nonAscii)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
