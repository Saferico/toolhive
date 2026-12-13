/* tools/dev/encode2.mjs — encoders and decoders that are not in the first set.
 *
 * base32 (RFC 4648), base58 (the Bitcoin alphabet), base64url (RFC 4648 §5),
 * ASCII85 (the Adobe/PostScript encoding), and the classical letter ciphers.
 * Each pair shares one implementation, so encode and decode always agree.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { L } from '../_labels.mjs';

const F = (en, ar) => ({ en, ar });
const enc = new TextEncoder();
const dec = new TextDecoder();

/* ------------------------------------------------------------------ base32 */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(bytes) {
  let bits = 0, value = 0, out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  while (out.length % 8 !== 0) out += '=';
  return out;
}

function base32Decode(text) {
  const clean = text.replace(/[\s=]/g, '').toUpperCase();
  if (!/^[A-Z2-7]*$/.test(clean)) throw new Error('bad');
  let bits = 0, value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) throw new Error('bad');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/* ------------------------------------------------------------------ base58 */
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function base58Encode(bytes) {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  let n = 0n;
  for (const b of bytes) n = (n << 8n) | BigInt(b);
  let out = '';
  while (n > 0n) {
    const r = Number(n % 58n);
    n /= 58n;
    out = B58[r] + out;
  }
  return '1'.repeat(zeros) + out;
}

function base58Decode(text) {
  const clean = text.replace(/\s/g, '');
  let zeros = 0;
  while (zeros < clean.length && clean[zeros] === '1') zeros++;
  let n = 0n;
  for (const ch of clean) {
    const idx = B58.indexOf(ch);
    if (idx < 0) throw new Error('bad');
    n = n * 58n + BigInt(idx);
  }
  const body = [];
  while (n > 0n) {
    body.unshift(Number(n & 255n));
    n >>= 8n;
  }
  return new Uint8Array([...new Array(zeros).fill(0), ...body]);
}

/* --------------------------------------------------------------- base64url */
function base64urlEncode(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(text) {
  const clean = text.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) throw new Error('bad');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/* ---------------------------------------------------------------- ASCII85 */
function ascii85Encode(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const chunk = bytes.subarray(i, i + 4);
    const pad = 4 - chunk.length;
    let n = 0;
    for (let j = 0; j < 4; j++) n = n * 256 + (chunk[j] ?? 0);
    if (chunk.length === 4 && n === 0) { out += 'z'; continue; }
    const digits = [];
    for (let j = 0; j < 5; j++) { digits.unshift(String.fromCharCode(33 + (n % 85))); n = Math.floor(n / 85); }
    out += digits.join('').slice(0, 5 - pad);
  }
  return out;
}

function ascii85Decode(text) {
  const clean = text.replace(/^<~|~>$/g, '').replace(/\s/g, '');
  let out = [];
  let group = [];
  for (const ch of clean) {
    if (ch === 'z' && group.length === 0) { out.push(0, 0, 0, 0); continue; }
    const code = ch.charCodeAt(0);
    if (code < 33 || code > 117) throw new Error('bad');
    group.push(code - 33);
    if (group.length === 5) {
      let n = 0;
      for (const d of group) n = n * 85 + d;
      out.push((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
      group = [];
    }
  }
  if (group.length === 1) throw new Error('bad');
  if (group.length > 1) {
    const keep = group.length - 1;
    while (group.length < 5) group.push(84);
    let n = 0;
    for (const d of group) n = n * 85 + d;
    const bytes = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    out.push(...bytes.slice(0, keep));
  }
  return new Uint8Array(out);
}

/* --------------------------------------------------------------- the tools */
const LABELS = {
  label: F('Your text', 'نصك'),
  run: F('Convert', 'حوّل'),
  done: F('Converted', 'تم التحويل'),
  bad: F('That is not valid for this encoding', 'هذا غير صالح لهذا الترميز'),
  bytes: F('Input size', 'حجم المدخل'),
  out: F('Output size', 'حجم الناتج'),
  format: F('Format', 'الصيغة'),
};

function encodeTool(name, encode, note) {
  return {
    strings: { ...LABELS, done: note },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'Hello, world', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const bytes = enc.encode(text);
          let out;
          try { out = encode(bytes); } catch { throw new Error(ctx.s('bad')); }
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: `${name}.txt` }],
            kv: [[ctx.s('format'), name], [ctx.s('bytes'), `${bytes.length}`], [ctx.s('out'), `${out.length}`]],
          };
        },
      });
    },
  };
}

function decodeTool(name, decode, note) {
  return {
    strings: { ...LABELS, done: note },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: '', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          let bytes;
          try { bytes = decode(text); } catch { throw new Error(ctx.s('bad')); }
          let out;
          try {
            out = dec.decode(bytes, { fatal: true });
          } catch {
            out = dec.decode(bytes);
          }
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: new Blob([bytes], { type: 'application/octet-stream' }), name: `${name}.bin` }],
            kv: [[ctx.s('format'), name], [ctx.s('bytes'), `${bytes.length}`], [ctx.s('out'), `${[...out].length}`]],
          };
        },
      });
    },
  };
}

/* --------------------------------------------------------------- ciphers */
function shiftLetters(text, fn) {
  return [...text].map((ch) => {
    const code = ch.codePointAt(0);
    if (code >= 65 && code <= 90) return String.fromCharCode(65 + fn(code - 65));
    if (code >= 97 && code <= 122) return String.fromCharCode(97 + fn(code - 97));
    return ch;
  }).join('');
}

function vigenere(text, key, direction) {
  const k = [...key.toUpperCase()].filter((c) => c >= 'A' && c <= 'Z').map((c) => c.charCodeAt(0) - 65);
  if (!k.length) throw new Error('nokey');
  let i = 0;
  return [...text].map((ch) => {
    const code = ch.codePointAt(0);
    const shift = k[i % k.length] * direction;
    if (code >= 65 && code <= 90) { i++; return String.fromCharCode(65 + ((code - 65 + shift + 26) % 26)); }
    if (code >= 97 && code <= 122) { i++; return String.fromCharCode(97 + ((code - 97 + shift + 26) % 26)); }
    return ch;
  }).join('');
}

const cipherStrings = {
  label: F('Your text', 'نصك'),
  run: F('Convert', 'حوّل'),
  done: F('Converted', 'تم التحويل'),
  mode: F('Direction', 'الاتجاه'),
  encrypt: F('Encrypt', 'تشفير'),
  decrypt: F('Decrypt', 'فك التشفير'),
  key: F('Key word', 'الكلمة المفتاحية'),
  nokey: F('Enter a key word with letters in it', 'أدخل كلمة مفتاحية تحتوي على حروف'),
};

function cipherTool(name, apply, withMode = true) {
  return {
    strings: cipherStrings,
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'Hello, world', dir: 'ltr' },
        action: ctx.s('run'),
        options: withMode ? [
          { name: 'mode', type: 'select', value: 'encrypt', label: ctx.s('mode'), options: [
            { value: 'encrypt', label: ctx.s('encrypt') }, { value: 'decrypt', label: ctx.s('decrypt') }] },
        ] : null,
        run: (text, o) => {
          const out = apply(text, withMode && o.mode === 'decrypt' ? -1 : 1, ctx);
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: `${name}.txt` }],
          };
        },
      });
    },
  };
}

const tools = {
  'base32-encode': encodeTool('base32', base32Encode, F('Encoded to base32', 'تم الترميز إلى base32')),
  'base32-decode': decodeTool('base32', base32Decode, F('Decoded from base32', 'تم فك ترميز base32')),
  'base58-encode': encodeTool('base58', base58Encode, F('Encoded to base58', 'تم الترميز إلى base58')),
  'base58-decode': decodeTool('base58', base58Decode, F('Decoded from base58', 'تم فك ترميز base58')),
  'base64url-encode': encodeTool('base64url', base64urlEncode, F('Encoded to base64url', 'تم الترميز إلى base64url')),
  'base64url-decode': decodeTool('base64url', base64urlDecode, F('Decoded from base64url', 'تم فك ترميز base64url')),
  'ascii85-encode': encodeTool('ascii85', ascii85Encode, F('Encoded to ASCII85', 'تم الترميز إلى ASCII85')),
  'ascii85-decode': decodeTool('ascii85', ascii85Decode, F('Decoded from ASCII85', 'تم فك ترميز ASCII85')),

  'rot13': {
    strings: { ...cipherStrings, mode: F('Direction', 'الاتجاه') },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'Hello, World!', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const out = shiftLetters(text, (n) => (n + 13) % 26);
          return { text: out, note: ctx.s('done'), downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: 'rot13.txt' }] };
        },
      });
    },
  },
  'rot47': {
    strings: { ...cipherStrings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'Hello', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const out = [...text].map((ch) => {
            const c = ch.codePointAt(0);
            if (c < 33 || c > 126) return ch;
            return String.fromCharCode(33 + ((c - 33 + 47) % 94));
          }).join('');
          return { text: out, note: ctx.s('done'), downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: 'rot47.txt' }] };
        },
      });
    },
  },
  'atbash-cipher': cipherTool('atbash', (text) => shiftLetters(text, (n) => 25 - n), false),
  'vigenere-cipher': {
    strings: { ...cipherStrings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'ATTACKATDAWN', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'key', type: 'text', value: '', label: ctx.s('key'), dir: 'ltr' },
          { name: 'mode', type: 'select', value: 'encrypt', label: ctx.s('mode'), options: [
            { value: 'encrypt', label: ctx.s('encrypt') }, { value: 'decrypt', label: ctx.s('decrypt') }] },
        ],
        run: (text, o) => {
          if (!o.key || !/[a-z]/i.test(o.key)) throw new Error(ctx.s('nokey'));
          const out = vigenere(text, o.key, o.mode === 'decrypt' ? -1 : 1);
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: 'vigenere.txt' }],
            kv: [[ctx.s('key'), o.key.toUpperCase()], [ctx.s('mode'), o.mode === 'decrypt' ? ctx.s('decrypt') : ctx.s('encrypt')]],
          };
        },
      });
    },
  },

  'unicode-escape': {
    strings: {
      label: F('Your text', 'نصك'),
      run: F('Escape', 'حوّل'),
      done: F('Escaped', 'تم التحويل'),
      all: F('Escape every character, not only the non-ASCII ones', 'حوّل كل حرف إلى ترميز، وليس غير ASCII فقط'),
      out: F('Escaped length', 'طول الناتج'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'café', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'all', type: 'checkbox', value: false, label: ctx.s('all') }],
        run: (text, o) => {
          let out = '';
          for (const ch of text) {
            const c = ch.codePointAt(0);
            if (o.all || c > 126 || c < 32) {
              if (c > 0xffff) {
                const v = c - 0x10000;
                out += `\\u${(0xd800 + (v >> 10)).toString(16).padStart(4, '0')}\\u${(0xdc00 + (v & 0x3ff)).toString(16).padStart(4, '0')}`;
              } else out += `\\u${c.toString(16).padStart(4, '0')}`;
            } else out += ch;
          }
          return { text: out, note: ctx.s('done'), downloads: [{ blob: blobFromText(`${out}\n`, 'text/plain;charset=utf-8'), name: 'unicode-escaped.txt' }] };
        },
      });
    },
  },
  'unicode-unescape': {
    strings: {
      label: F('Escaped text', 'نص مُرمّز'),
      run: F('Unescape', 'أعد التحويل'),
      done: F('Unescaped', 'تمت الإعادة'),
      bad: F('That does not look like an escaped string', 'هذا لا يبدو نصاً مُرمّزاً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'caf\\u00e9', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const simple = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0', '\\': '\\', '"': '"', "'": "'" };
          const out = text
            .replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
            .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
            .replace(/\\([nrtbfv0\\"'])/g, (_, c) => simple[c] ?? c);
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(out, 'text/plain;charset=utf-8'), name: 'unescaped.txt' }],
            kv: [[L(ctx, 'codePoints'), String([...out].length)]],
          };
        },
      });
    },
  },
};

export { tools };
export default tools;
