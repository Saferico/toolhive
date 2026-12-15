/* tools/dev/hashes2.mjs — extra checksums: CRC-16, FNV-1a, Murmur3, SSH keys, PEM. */
import { textTool, out, F } from '../_kit.mjs';

const bytesOf = (s) => new TextEncoder().encode(s);

export function crc16(bytes, init = 0xffff, poly = 0x1021) {
  let crc = init;
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000) ? ((crc << 1) ^ poly) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc;
}

export function fnv1a32(bytes) {
  let h = 0x811c9dc5;
  for (const b of bytes) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

export function fnv1a64(bytes) {
  let h = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (const b of bytes) { h ^= BigInt(b); h = (h * prime) & mask; }
  return h;
}

export function murmur3(bytes, seed = 0) {
  let h = seed >>> 0;
  const c1 = 0xcc9e2d51, c2 = 0x1b873593;
  const len = bytes.length;
  const blocks = len - (len % 4);
  for (let i = 0; i < blocks; i += 4) {
    let k = (bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16) | (bytes[i + 3] << 24)) >>> 0;
    k = Math.imul(k, c1); k = (k << 15) | (k >>> 17); k = Math.imul(k, c2);
    h ^= k; h = (h << 13) | (h >>> 19); h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
  }
  let k = 0;
  const tail = len & 3;
  if (tail === 3) k ^= bytes[blocks + 2] << 16;
  if (tail >= 2) k ^= bytes[blocks + 1] << 8;
  if (tail >= 1) {
    k ^= bytes[blocks];
    k = Math.imul(k, c1); k = (k << 15) | (k >>> 17); k = Math.imul(k, c2); h ^= k;
  }
  h ^= len;
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

const hex = (n, w = 4) => n.toString(16).toUpperCase().padStart(w, '0');

export const tools = {
  'crc16-checksum': textTool({
    strings: {
      ccitt: F('CRC-16/CCITT-FALSE', 'CRC-16/CCITT-FALSE'),
      modbus: F('CRC-16/MODBUS', 'CRC-16/MODBUS'),
      bytes: F('Bytes', 'البايتات'),
    },
    run(text, o, ctx) {
      const b = bytesOf(text);
      const a = crc16(b, 0xffff, 0x1021);
      const m = crc16(b, 0xffff, 0xa001);
      return out(`CRC-16/CCITT-FALSE  0x${hex(a)}\nCRC-16/MODBUS       0x${hex(m)}`, ctx.s('ccitt'), {
        name: 'crc16.txt',
        kv: [[ctx.s('ccitt'), `0x${hex(a)}`], [ctx.s('modbus'), `0x${hex(m)}`], [ctx.s('bytes'), String(b.length)]],
      });
    },
  }),

  'fnv1a-hash': textTool({
    strings: { h32: F('FNV-1a 32', 'FNV-1a 32'), h64: F('FNV-1a 64', 'FNV-1a 64') },
    run(text, o, ctx) {
      const b = bytesOf(text);
      const a = fnv1a32(b), d = fnv1a64(b);
      return out(`FNV-1a 32  0x${hex(a, 8).toLowerCase()}\nFNV-1a 64  0x${d.toString(16).padStart(16, '0')}`, ctx.s('h32'), {
        name: 'fnv1a.txt',
        kv: [[ctx.s('h32'), `0x${hex(a, 8).toLowerCase()}`], [ctx.s('h64'), `0x${d.toString(16).padStart(16, '0')}`]],
      });
    },
  }),

  'murmur3-hash': textTool({
    strings: { out: F('MurmurHash3 x86 32-bit', 'MurmurHash3 x86 32-bit'), seed: F('Seed', 'البذرة') },
    options: [{ name: 'seed', type: 'number', value: '0', label: F('Seed', 'البذرة') }],
    run(text, o, ctx) {
      const seed = Number(o.seed || 0) >>> 0;
      const h = murmur3(bytesOf(text), seed);
      const v = `0x${h.toString(16).padStart(8, '0')}`;
      return out(v, ctx.s('out'), { name: 'murmur3.txt', kv: [[ctx.s('out'), v], [ctx.s('seed'), String(seed)]] });
    },
  }),

  'ssh-fingerprint': textTool({
    input: { rows: 4, placeholder: 'ssh-ed25519 AAAAC3Nza... user@host' },
    strings: {
      label: F('Paste a public key line', 'الصق سطر المفتاح العام'),
      sha: F('SHA-256 fingerprint', 'بصمة SHA-256'),
      type: F('Key type', 'نوع المفتاح'),
      bits: F('Key bytes', 'بايتات المفتاح'),
      bad: F('That does not look like an OpenSSH public key line', 'هذا لا يبدو سطر مفتاح عام من OpenSSH'),
    },
    async run(text, o, ctx) {
      const line = String(text).trim();
      const parts = line.split(/\s+/);
      if (parts.length < 2 || !/^ssh-|^ecdsa-|^sk-/.test(parts[0])) throw new Error(ctx.s('bad'));
      let raw;
      try { raw = Uint8Array.from(atob(parts[1]), (c) => c.charCodeAt(0)); } catch { throw new Error(ctx.s('bad')); }
      if (!raw.length) throw new Error(ctx.s('bad'));
      const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
      const shaB64 = btoa(String.fromCharCode(...sha)).replace(/=+$/, '');
      return out(`SHA256:${shaB64}`, ctx.s('sha'), {
        name: 'fingerprint.txt',
        kv: [[ctx.s('sha'), `SHA256:${shaB64}`], [ctx.s('type'), parts[0]], [ctx.s('bits'), String(raw.length)]],
      });
    },
  }),

  'pem-decode': textTool({
    input: { rows: 8, placeholder: '-----BEGIN CERTIFICATE-----' },
    strings: {
      label: F('Paste a PEM block', 'الصق كتلة PEM'),
      type: F('PEM type', 'نوع PEM'),
      size: F('DER size', 'حجم DER'),
      first: F('First bytes', 'أول البايتات'),
      sha: F('SHA-256 of DER', 'بصمة SHA-256 للـ DER'),
      bad: F('No PEM block found. It needs a BEGIN and END line.', 'لم أجد كتلة PEM. تحتاج سطر بداية ونهاية.'),
    },
    async run(text, o, ctx) {
      const m = String(text).match(/-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/);
      if (!m) throw new Error(ctx.s('bad'));
      const body = m[2].replace(/[^A-Za-z0-9+/=]/g, '');
      let raw;
      try { raw = Uint8Array.from(atob(body), (c) => c.charCodeAt(0)); } catch { throw new Error(ctx.s('bad')); }
      const sha = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
      const shaHex = [...sha].map((b) => b.toString(16).padStart(2, '0')).join('');
      const first = [...raw.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
      return out(`${ctx.s('type')}: ${m[1]}\n${ctx.s('size')}: ${raw.length}\n${ctx.s('first')}: ${first}\n${ctx.s('sha')}: ${shaHex}`, ctx.s('type'), {
        name: 'pem.txt',
        kv: [[ctx.s('type'), m[1]], [ctx.s('size'), String(raw.length)], [ctx.s('first'), first], [ctx.s('sha'), shaHex]],
      });
    },
  }),
};

export default tools;
