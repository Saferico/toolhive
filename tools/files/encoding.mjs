/* tools/files/encoding.mjs — which encoding a text file really uses. */
import { mountFileTool, readBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const BOMS = [
  { bytes: [0xEF, 0xBB, 0xBF], name: 'UTF-8 with BOM', encoding: 'utf-8' },
  { bytes: [0xFF, 0xFE], name: 'UTF-16 little-endian', encoding: 'utf-16le' },
  { bytes: [0xFE, 0xFF], name: 'UTF-16 big-endian', encoding: 'utf-16be' },
];

export function detectEncoding(bytes) {
  for (const b of BOMS) {
    if (b.bytes.every((x, i) => bytes[i] === x)) return { name: b.name, encoding: b.encoding, bom: b.bytes.length };
  }
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { name: 'UTF-8', encoding: 'utf-8', bom: 0 };
  } catch {
    return { name: 'Windows-1252 (or Latin-1)', encoding: 'windows-1252', bom: 0 };
  }
}

export const tools = {
  'file-encoding': {
    strings: {
      drop: F('Choose a text file', 'اختر ملفاً نصياً'),
      dropHint: F('Read from the bytes: BOM, then UTF-8, then Windows-1252', 'يُقرأ من البايتات: BOM ثم UTF-8 ثم Windows-1252'),
      noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
      run: F('Detect it', 'اكتشفه'),
      done: F('{e}', '{e}'),
      encoding: F('Encoding', 'الترميز'),
      bom: F('BOM bytes', 'بايتات BOM'),
      size: F('Size', 'الحجم'),
      chars: F('Characters', 'الأحرف'),
      lines: F('Lines', 'الأسطر'),
      preview: F('First lines', 'أول الأسطر'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: '.txt,.csv,.json,.md,.html,.css,.js,.xml,.srt,text/*',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          const bytes = await readBytes(files[0]);
          const info = detectEncoding(bytes);
          const text = new TextDecoder(info.encoding).decode(bytes.subarray(info.bom));
          return {
            text: text.slice(0, 2000),
            note: ctx.s('done', { e: info.name }),
            kv: [
              [ctx.s('encoding'), info.name],
              [ctx.s('bom'), String(info.bom)],
              [ctx.s('size'), `${bytes.length} B`],
              [ctx.s('chars'), String([...text].length)],
              [ctx.s('lines'), String(text.split('\n').length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
