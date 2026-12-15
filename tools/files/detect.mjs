/* tools/files/detect.mjs — what a file really is, from its first bytes. */
import { mountFileTool, readBytes } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const SIGS = [
  { name: 'PDF', mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
  { name: 'PNG image', mime: 'image/png', bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] },
  { name: 'JPEG image', mime: 'image/jpeg', bytes: [0xFF, 0xD8, 0xFF] },
  { name: 'GIF image', mime: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] },
  { name: 'BMP image', mime: 'image/bmp', bytes: [0x42, 0x4D] },
  { name: 'TIFF image', mime: 'image/tiff', bytes: [0x49, 0x49, 0x2A, 0x00] },
  { name: 'ICO icon', mime: 'image/x-icon', bytes: [0x00, 0x00, 0x01, 0x00] },
  { name: 'ZIP archive', mime: 'application/zip', bytes: [0x50, 0x4B, 0x03, 0x04] },
  { name: 'GZIP archive', mime: 'application/gzip', bytes: [0x1F, 0x8B] },
  { name: '7-Zip archive', mime: 'application/x-7z-compressed', bytes: [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C] },
  { name: 'RAR archive', mime: 'application/vnd.rar', bytes: [0x52, 0x61, 0x72, 0x21] },
  { name: 'WASM module', mime: 'application/wasm', bytes: [0x00, 0x61, 0x73, 0x6D] },
  { name: 'SQLite database', mime: 'application/vnd.sqlite3', bytes: [0x53, 0x51, 0x4C, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6F, 0x72, 0x6D, 0x61, 0x74, 0x20, 0x33, 0x00] },
  { name: 'ELF binary', mime: 'application/x-elf', bytes: [0x7F, 0x45, 0x4C, 0x46] },
  { name: 'Windows executable', mime: 'application/x-msdownload', bytes: [0x4D, 0x5A] },
  { name: 'FLAC audio', mime: 'audio/flac', bytes: [0x66, 0x4C, 0x61, 0x43] },
  { name: 'Ogg media', mime: 'application/ogg', bytes: [0x4F, 0x67, 0x67, 0x53] },
];

const ASCII = (bytes) => bytes.every((b) => b === 9 || b === 10 || b === 13 || (b >= 32 && b < 127));

export function sniff(bytes) {
  for (const s of SIGS) {
    if (s.bytes.every((b, i) => bytes[i] === b)) return { name: s.name, mime: s.mime };
  }
  const head = bytes.subarray(0, 12);
  if (head.length >= 12 && String.fromCharCode(...head.slice(4, 8)) === 'ftyp') {
    const brand = String.fromCharCode(...head.slice(8, 12));
    const isVideo = /^(isom|mp41|mp42|avc1|M4V|qt)/.test(brand);
    return { name: isVideo ? 'MP4 video' : 'MP4 container', mime: isVideo ? 'video/mp4' : 'application/mp4' };
  }
  if (bytes.length > 4 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF') {
    const kind = String.fromCharCode(...bytes.subarray(8, 12));
    if (kind === 'WEBP') return { name: 'WebP image', mime: 'image/webp' };
    if (kind === 'WAVE') return { name: 'WAV audio', mime: 'audio/wav' };
    return { name: 'RIFF container', mime: 'application/riff' };
  }
  if (bytes.length > 3 && String.fromCharCode(...bytes.subarray(0, 3)) === 'ID3') return { name: 'MP3 audio', mime: 'audio/mpeg' };
  const sample = bytes.subarray(0, Math.min(512, bytes.length));
  if (sample.length && ASCII(sample)) {
    const text = String.fromCharCode(...sample);
    if (/^\s*<(\?xml|svg|!doctype html|html)/i.test(text)) return { name: text.toLowerCase().includes('svg') ? 'SVG image' : 'HTML document', mime: text.toLowerCase().includes('svg') ? 'image/svg+xml' : 'text/html' };
    return { name: 'Text', mime: 'text/plain' };
  }
  return { name: 'Unknown', mime: 'application/octet-stream' };
}

export const tools = {
  'file-type-detect': {
    strings: {
      drop: F('Choose any file', 'اختر أي ملف'),
      dropHint: F('The type is read from the bytes, not the name', 'يُقرأ النوع من البايتات لا من الاسم'),
      noFile: F('Choose a file first', 'اختر ملفاً أولاً'),
      run: F('Identify it', 'تعرّف عليه'),
      done: F('{t}', '{t}'),
      type: F('Type', 'النوع'),
      mime: F('MIME type', 'نوع MIME'),
      size: F('Size', 'الحجم'),
      ext: F('Name says', 'الاسم يقول'),
      first: F('First bytes', 'أول البايتات'),
      mismatch: F('The name and the contents disagree', 'الاسم والمحتوى لا يتفقان'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          const bytes = await readBytes(files[0]);
          const kind = sniff(bytes);
          const ext = (String(files[0].name).split('.').pop() || '').toLowerCase();
          const hex = [...bytes.subarray(0, 8)].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
          return {
            text: `${kind.name} (${kind.mime})`,
            note: ctx.s('done', { t: kind.name }),
            kv: [
              [ctx.s('type'), kind.name],
              [ctx.s('mime'), kind.mime],
              [ctx.s('size'), `${bytes.length} B`],
              [ctx.s('ext'), ext || '—'],
              [ctx.s('first'), hex],
            ],
          };
        },
      });
    },
  },
};

export default tools;
