/* tools/files/files.mjs — file sizes, names and MIME types. */
import { textTool, F, out } from '../_kit.mjs';

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];
function human(bytes) {
  let v = bytes, i = 0;
  while (v >= 1024 && i < UNITS.length - 1) { v /= 1024; i++; }
  const s = i === 0 ? String(v) : (Math.round(v * 10) / 10).toString();
  return `${s} ${UNITS[i]}`;
}

const MIME = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif', txt: 'text/plain', csv: 'text/csv',
  json: 'application/json', html: 'text/html', css: 'text/css', js: 'text/javascript',
  mjs: 'text/javascript', zip: 'application/zip', gz: 'application/gzip', mp3: 'audio/mpeg',
  mp4: 'video/mp4', wav: 'audio/wav', webm: 'video/webm', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', ico: 'image/x-icon', wasm: 'application/wasm',
};

export const tools = {
  'file-size-convert': textTool({
    strings: { label: F('A size in bytes', 'حجم بالبايت'), done: F('Converted', 'تم التحويل'), bad: F('Enter a whole number of bytes', 'أدخل عدداً صحيحاً من البايت') },
    input: { rows: 2, placeholder: '1536' },
    run: (text, o, ctx) => {
      const raw = text.trim().replace(/[,_ ]/g, '');
      if (!/^\d+$/.test(raw)) throw new Error(ctx.s('bad'));
      const bytes = Number(raw);
      const kv = UNITS.map((u, i) => [u, String(Math.round((bytes / 1024 ** i) * 1e6) / 1e6)]);
      return out(human(bytes), `${ctx.s('done')} · ${human(bytes)}`, { name: 'size.txt', kv });
    },
  }),
  'filename-sanitize': textTool({
    strings: { label: F('A file name', 'اسم ملف'), done: F('Cleaned', 'تم التنظيف') },
    input: { rows: 2, placeholder: 'Report: Q3/2024 (final).pdf' },
    run: (text, o, ctx) => {
      const name = text.trim();
      const dot = name.lastIndexOf('.');
      const base = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
      const clean = base.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '');
      const result = ext ? `${clean}.${ext}` : clean;
      return out(result, `${ctx.s('done')} · ${result.length} chars`, { name: 'filename.txt', kv: [['Clean name', result], ['Length', String(result.length)]] });
    },
  }),
  'mime-lookup': textTool({
    strings: { label: F('A file extension or name', 'امتداد أو اسم ملف'), done: F('Found', 'تم'), bad: F('No MIME type known for that extension', 'لا يوجد نوع MIME معروف لهذا الامتداد') },
    input: { rows: 2, placeholder: '.pdf or report.docx' },
    run: (text, o, ctx) => {
      const s = text.trim().toLowerCase();
      const ext = s.includes('.') ? s.split('.').pop() : s.replace(/^\./, '');
      const mime = MIME[ext];
      if (!mime) throw new Error(ctx.s('bad'));
      return out(mime, `${ctx.s('done')} · .${ext}`, { name: 'mime.txt', kv: [['Extension', '.' + ext], ['MIME type', mime]] });
    },
  }),
  'line-endings': textTool({
    strings: { label: F('Paste text to inspect', 'الصق نصاً للفحص'), done: F('Converted', 'تم التحويل') },
    input: { rows: 6, placeholder: 'one\r\ntwo\nthree' },
    options: [{ name: 'target', type: 'select', value: 'lf', label: F('Convert to', 'التحويل إلى'), options: [
      { value: 'lf', label: { en: 'LF (Unix)', ar: 'LF (يونكس)' } },
      { value: 'crlf', label: { en: 'CRLF (Windows)', ar: 'CRLF (ويندوز)' } }] }],
    run: (text, o, ctx) => {
      const crlf = (text.match(/\r\n/g) || []).length;
      const lf = (text.match(/(?<!\r)\n/g) || []).length;
      const cr = (text.match(/\r(?!\n)/g) || []).length;
      const converted = text.replace(/\r\n|\r|\n/g, o.target === 'crlf' ? '\r\n' : '\n');
      return out(converted, `${ctx.s('done')} · CRLF ${crlf}, LF ${lf}`, {
        name: o.target === 'crlf' ? 'windows.txt' : 'unix.txt',
        kv: [['CRLF', String(crlf)], ['LF', String(lf)], ['Lone CR', String(cr)], ['Lines', String(text.split(/\r\n|\r|\n/).length)]],
      });
    },
  }),
};

export default tools;
