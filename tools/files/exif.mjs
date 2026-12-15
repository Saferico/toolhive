/* tools/files/exif.mjs — read the metadata a photo carries, or strip it out. */
import { mountFileTool, readBytes, h } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const TAGS = {
  0x010F: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x0131: 'Software', 0x0132: 'DateTime',
  0x8769: 'ExifIFD', 0x8825: 'GPSIFD', 0x829A: 'ExposureTime', 0x829D: 'FNumber', 0x8827: 'ISO',
  0x9003: 'DateTimeOriginal', 0x920A: 'FocalLength', 0xA002: 'PixelXDimension', 0xA003: 'PixelYDimension',
  0x0001: 'GPSLatitudeRef', 0x0002: 'GPSLatitude', 0x0003: 'GPSLongitudeRef', 0x0004: 'GPSLongitude',
};

const ORIENTATION = { 1: 'normal', 2: 'mirrored', 3: 'rotated 180', 4: 'mirrored vertical', 5: 'rotated 90 mirrored', 6: 'rotated 90', 7: 'rotated 270 mirrored', 8: 'rotated 270' };

export function appSegments(bytes) {
  const segs = [];
  if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) return segs;
  let i = 2;
  while (i + 3 < bytes.length) {
    if (bytes[i] !== 0xFF) { i += 1; continue; }
    const marker = bytes[i + 1];
    if (marker === 0xDA || marker === 0xD9) break;
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (len < 2) break;
    segs.push({ marker, start: i, end: i + 2 + len });
    i += 2 + len;
  }
  return segs;
}

export function stripExif(bytes) {
  const segs = appSegments(bytes);
  const drop = segs.filter((s) => {
    if (s.marker !== 0xE1) return false;
    const sig = String.fromCharCode(...bytes.slice(s.start + 4, s.start + 10));
    return sig === 'Exif\0\0';
  });
  if (!drop.length) return { bytes, removed: 0 };
  const out = new Uint8Array(bytes.length - drop.reduce((n, s) => n + (s.end - s.start), 0));
  let at = 0, prev = 0;
  for (const s of drop) {
    out.set(bytes.subarray(prev, s.start), at);
    at += s.start - prev;
    prev = s.end;
  }
  out.set(bytes.subarray(prev), at);
  return { bytes: out, removed: drop.length };
}

export function readExif(bytes) {
  const segs = appSegments(bytes);
  for (const s of segs) {
    if (s.marker !== 0xE1) continue;
    const sig = String.fromCharCode(...bytes.slice(s.start + 4, s.start + 10));
    if (sig !== 'Exif\0\0') continue;
    return parseTiff(bytes.subarray(s.start + 10, s.end));
  }
  return {};
}

function parseTiff(buf) {
  if (buf.length < 8) return {};
  const little = buf[0] === 0x49 && buf[1] === 0x49;
  const u16 = (o) => (little ? buf[o] | (buf[o + 1] << 8) : (buf[o] << 8) | buf[o + 1]);
  const u32 = (o) => (little
    ? buf[o] | (buf[o + 1] << 8) | (buf[o + 2] << 16) | (buf[o + 3] << 24)
    : (buf[o] << 24) | (buf[o + 1] << 16) | (buf[o + 2] << 8) | buf[o + 3]) >>> 0;
  if (u16(2) !== 42) return {};
  const out = {};
  const readIfd = (offset, into) => {
    if (offset + 2 > buf.length) return;
    const count = u16(offset);
    for (let i = 0; i < count; i++) {
      const base = offset + 2 + i * 12;
      if (base + 12 > buf.length) return;
      const tag = u16(base);
      const type = u16(base + 2);
      const num = u32(base + 4);
      const size = type === 3 ? 2 : type === 4 ? 4 : type === 5 ? 8 : 1;
      const total = size * num;
      const valueOffset = total <= 4 ? base + 8 : u32(base + 8);
      const read = () => {
        if (type === 2) {
          let s = '';
          for (let k = 0; k < num; k++) {
            const c = buf[valueOffset + k];
            if (!c) break;
            s += String.fromCharCode(c);
          }
          return s.trim();
        }
        if (type === 5) {
          const n = u32(valueOffset), d = u32(valueOffset + 4);
          return d ? n / d : 0;
        }
        if (type === 3) return u16(valueOffset);
        if (type === 4) return u32(valueOffset);
        return buf[valueOffset];
      };
      const name = TAGS[tag];
      if (tag === 0x8769 || tag === 0x8825) { readIfd(u32(base + 8), into); continue; }
      if (name && into[name] === undefined) into[name] = read();
    }
  };
  readIfd(u32(4), out);
  if (typeof out.Orientation === 'number') out.Orientation = `${out.Orientation} (${ORIENTATION[out.Orientation] || 'unknown'})`;
  if (Array.isArray(out.GPSLatitude)) out.GPSLatitude = out.GPSLatitude.map((v) => Number(v).toFixed(4)).join(' ');
  if (Array.isArray(out.GPSLongitude)) out.GPSLongitude = out.GPSLongitude.map((v) => Number(v).toFixed(4)).join(' ');
  if (typeof out.ExposureTime === 'number' && out.ExposureTime > 0) out.ExposureTime = `1/${Math.round(1 / out.ExposureTime)} s`;
  return out;
}

const S = {
  drop: F('Choose a JPEG photo', 'اختر صورة JPEG'),
  dropHint: F('Nothing leaves your device', 'لا شيء يغادر جهازك'),
  noFile: F('Choose a photo first', 'اختر صورة أولاً'),
};

export const tools = {
  'exif-view': {
    strings: {
      ...S,
      run: F('Read the metadata', 'اقرأ البيانات الوصفية'),
      done: F('{n} fields found', '{n} حقلاً'),
      none: F('This photo carries no EXIF metadata', 'هذه الصورة لا تحمل بيانات EXIF'),
      notJpeg: F('That is not a JPEG. Only JPEG photos carry EXIF.', 'هذه ليست صورة JPEG. بيانات EXIF موجودة في صور JPEG فقط.'),
      fields: F('Fields', 'الحقول'),
      size: F('File size', 'حجم الملف'),
      camera: F('Camera', 'الكاميرا'),
      taken: F('Taken', 'تاريخ التصوير'),
      gps: F('Location', 'الموقع'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'image/jpeg,image/jpg',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          const bytes = await readBytes(files[0]);
          if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) throw new Error(ctx.s('notJpeg'));
          const tags = readExif(bytes);
          const names = Object.keys(tags);
          const lines = names.map((k) => `${k}: ${tags[k]}`).join('\n');
          const gps = tags.GPSLatitude && tags.GPSLongitude ? `${tags.GPSLatitude} ${tags.GPSLongitudeRef || ''}, ${tags.GPSLongitude} ${tags.GPSLongitudeRef ? '' : ''}` : '—';
          return {
            text: names.length ? lines : ctx.s('none'),
            note: names.length ? ctx.s('done', { n: names.length }) : ctx.s('none'),
            kv: [
              [ctx.s('fields'), String(names.length)],
              [ctx.s('size'), `${bytes.length} B`],
              [ctx.s('camera'), [tags.Make, tags.Model].filter(Boolean).join(' ') || '—'],
              [ctx.s('taken'), tags.DateTimeOriginal || tags.DateTime || '—'],
              [ctx.s('gps'), gps],
            ],
          };
        },
      });
    },
  },
  'exif-remove': {
    strings: {
      ...S,
      run: F('Remove the metadata', 'أزل البيانات الوصفية'),
      done: F('Removed {n} block, {b} smaller', 'أُزيل {n} جزء، أصغر بـ {b}'),
      none: F('Nothing to remove: this photo has no EXIF', 'لا شيء لإزالته: لا توجد بيانات EXIF'),
      notJpeg: F('That is not a JPEG', 'هذه ليست صورة JPEG'),
      before: F('Size before', 'الحجم قبل'),
      after: F('Size after', 'الحجم بعد'),
      removed: F('Blocks removed', 'الأجزاء المُزالة'),
    },
    mount(root, ctx) {
      return mountFileTool(root, ctx, {
        accept: 'image/jpeg,image/jpg',
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        async run(files) {
          const bytes = await readBytes(files[0]);
          if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) throw new Error(ctx.s('notJpeg'));
          const res = stripExif(bytes);
          const name = String(files[0].name || 'photo.jpg').replace(/\.jpe?g$/i, '') + '-clean.jpg';
          const saved = bytes.length - res.bytes.length;
          return {
            downloads: [{ blob: new Blob([res.bytes], { type: 'image/jpeg' }), name }],
            note: res.removed ? ctx.s('done', { n: res.removed, b: `${saved} B` }) : ctx.s('none'),
            kv: [
              [ctx.s('before'), `${bytes.length} B`],
              [ctx.s('after'), `${res.bytes.length} B`],
              [ctx.s('removed'), String(res.removed)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
