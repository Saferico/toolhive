/* tools/dev/hash.mjs — message digests and checksums of text.
 *
 * SHA-1, SHA-256, SHA-384 and SHA-512 come from the browser's own Web Crypto.
 * MD5, CRC-32, Adler-32 and HMAC-SHA256 are implemented here, because Web
 * Crypto deliberately leaves MD5 out and has no CRC. Every digest is shown as
 * hex, and as base64 where the algorithm produces a byte string.
 */
import { mountTextTool, blobFromText, bytesToBase64 } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const enc = new TextEncoder();
const toHex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');

/* --------------------------------------------------------------- Web Crypto */
async function subtle(name, bytes) {
  const buf = await crypto.subtle.digest(name, bytes);
  return new Uint8Array(buf);
}

/* ---------------------------------------------------------------------- MD5 */
/* RFC 1321. Shifts and the sine-derived constant table are the published ones. */
const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);

export function md5(bytes) {
  const len = bytes.length;
  const total = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const view = new DataView(buf.buffer);
  const bits = len * 8;
  view.setUint32(total - 8, bits >>> 0, true);
  view.setUint32(total - 4, Math.floor(bits / 4294967296), true);

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Uint32Array(16);
  const rotl = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
  for (let off = 0; off < total; off += 64) {
    for (let j = 0; j < 16; j++) M[j] = view.getUint32(off + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let f, g;
      if (i < 16) { f = (B & C) | (~B & D); g = i; }
      else if (i < 32) { f = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { f = C ^ (B | ~D); g = (7 * i) % 16; }
      const sum = (A + f + MD5_K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + rotl(sum, MD5_S[i])) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, a0, true);
  ov.setUint32(4, b0, true);
  ov.setUint32(8, c0, true);
  ov.setUint32(12, d0, true);
  return out;
}

/* ------------------------------------------------------------------- CRC-32 */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/* ----------------------------------------------------------------- Adler-32 */
export function adler32(bytes) {
  let a = 1, b = 0;
  for (const byte of bytes) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

/* -------------------------------------------------------------- HMAC-SHA256 */
async function hmacSha256(keyBytes, msgBytes) {
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, msgBytes));
}

/* -------------------------------------------------------------------- tools */
function digestTool(algo, bits, digest) {
  return {
    strings: {
      label: F('Text to hash', 'النص المطلوب بصمته'),
      run: F('Hash it', 'احسب البصمة'),
      done: F('Digest ready', 'البصمة جاهزة'),
      hex: F('Hex', 'ست عشري'),
      base64: F('Base64', 'Base64'),
      algorithm: F('Algorithm', 'الخوارزمية'),
      bytes: F('Input size', 'حجم المدخل'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'Hello, world', dir: 'ltr' },
        action: ctx.s('run'),
        run: async (text) => {
          const bytes = enc.encode(text);
          const out = await digest(bytes);
          const hex = toHex(out);
          return {
            text: hex,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${hex}\n`, 'text/plain;charset=utf-8'), name: `${algo.toLowerCase().replace(/[^a-z0-9]+/g, '')}.txt` }],
            kv: [
              [ctx.s('algorithm'), `${algo} (${bits} bit)`],
              [ctx.s('hex'), hex],
              [ctx.s('base64'), bytesToBase64(out)],
              [ctx.s('bytes'), `${bytes.length} ${ctx.lang === 'ar' ? 'بايت' : 'bytes'}`],
            ],
          };
        },
      });
    },
  };
}

function checksumTool(name, fn, width) {
  return {
    strings: {
      label: F('Text to check', 'النص المطلوب فحصه'),
      run: F('Compute', 'احسب'),
      done: F('Checksum ready', 'المجموع جاهز'),
      hex: F('Checksum (hex)', 'المجموع (ست عشري)'),
      dec: F('Checksum (decimal)', 'المجموع (عشري)'),
      bytes: F('Input size', 'حجم المدخل'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'The quick brown fox jumps over the lazy dog', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const bytes = enc.encode(text);
          const value = fn(bytes);
          const hex = value.toString(16).padStart(width / 4, '0');
          return {
            text: hex,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${hex}\n`, 'text/plain;charset=utf-8'), name: `${name.toLowerCase()}.txt` }],
            kv: [
              [ctx.s('hex'), hex],
              [ctx.s('dec'), String(value)],
              [ctx.s('bytes'), `${bytes.length} ${ctx.lang === 'ar' ? 'بايت' : 'bytes'}`],
            ],
          };
        },
      });
    },
  };
}

const tools = {
  'md5-hash': digestTool('MD5', 128, md5),
  'sha1-hash': digestTool('SHA-1', 160, (b) => subtle('SHA-1', b)),
  'sha256-hash': digestTool('SHA-256', 256, (b) => subtle('SHA-256', b)),
  'sha384-hash': digestTool('SHA-384', 384, (b) => subtle('SHA-384', b)),
  'sha512-hash': digestTool('SHA-512', 512, (b) => subtle('SHA-512', b)),
  'crc32-checksum': checksumTool('CRC-32', crc32, 32),
  'adler32-checksum': checksumTool('Adler-32', adler32, 32),
  'hmac-sha256': {
    strings: {
      label: F('Message', 'الرسالة'),
      key: F('Secret key', 'المفتاح السري'),
      run: F('Sign', 'وقّع'),
      done: F('HMAC ready', 'التوقيع جاهز'),
      empty: F('Enter a secret key first', 'أدخل مفتاحاً سرياً أولاً'),
      hex: F('HMAC (hex)', 'التوقيع (ست عشري)'),
      base64: F('HMAC (base64)', 'التوقيع (Base64)'),
      algorithm: F('Algorithm', 'الخوارزمية'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'what do ya want for nothing?', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'key', type: 'text', value: '', label: ctx.s('key'), dir: 'ltr' }],
        run: async (text, o) => {
          if (!o.key) throw new Error(ctx.s('empty'));
          const out = await hmacSha256(enc.encode(o.key), enc.encode(text));
          const hex = toHex(out);
          return {
            text: hex,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${hex}\n`, 'text/plain;charset=utf-8'), name: 'hmac-sha256.txt' }],
            kv: [
              [ctx.s('algorithm'), 'HMAC-SHA256 (256 bit)'],
              [ctx.s('hex'), hex],
              [ctx.s('base64'), bytesToBase64(out)],
            ],
          };
        },
      });
    },
  },
};

export { tools };
export default tools;
