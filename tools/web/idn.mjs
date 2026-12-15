/* tools/web/idn.mjs — international domain names to and from punycode (RFC 3492). */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const BASE = 36, TMIN = 1, TMAX = 26, SKEW = 38, DAMP = 700, INITIAL_BIAS = 72, INITIAL_N = 128;

function adapt(delta, points, first) {
  let d = first ? Math.floor(delta / DAMP) : delta >> 1;
  d += Math.floor(d / points);
  let k = 0;
  while (d > ((BASE - TMIN) * TMAX) >> 1) {
    d = Math.floor(d / (BASE - TMIN));
    k += BASE;
  }
  return Math.floor(k + ((BASE - TMIN + 1) * d) / (d + SKEW));
}

const encodeDigit = (d) => String.fromCharCode(d + 22 + (d < 26 ? 75 : 0));

function decodeDigit(c) {
  if (c >= 48 && c <= 57) return c - 22;
  if (c >= 65 && c <= 90) return c - 65;
  if (c >= 97 && c <= 122) return c - 97;
  throw new Error('BAD');
}

export function punycodeEncode(input) {
  const cps = [...String(input)].map((c) => c.codePointAt(0));
  const out = [];
  const basic = cps.filter((c) => c < 0x80);
  for (const c of basic) out.push(String.fromCharCode(c));
  let h = basic.length;
  const b = basic.length;
  if (b > 0) out.push('-');
  let n = INITIAL_N, delta = 0, bias = INITIAL_BIAS;
  while (h < cps.length) {
    let m = Infinity;
    for (const c of cps) if (c >= n && c < m) m = c;
    delta += (m - n) * (h + 1);
    n = m;
    for (const c of cps) {
      if (c < n) delta += 1;
      else if (c === n) {
        let q = delta;
        for (let k = BASE; ; k += BASE) {
          const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
          if (q < t) break;
          out.push(encodeDigit(t + ((q - t) % (BASE - t))));
          q = Math.floor((q - t) / (BASE - t));
        }
        out.push(encodeDigit(q));
        bias = adapt(delta, h + 1, h === b);
        delta = 0;
        h += 1;
      }
    }
    delta += 1;
    n += 1;
  }
  return out.join('');
}

export function punycodeDecode(input) {
  const s = String(input);
  const out = [];
  const delim = s.lastIndexOf('-');
  let idx = 0;
  if (delim > 0) {
    for (let j = 0; j < delim; j++) {
      const c = s.charCodeAt(j);
      if (c >= 0x80) throw new Error('BAD');
      out.push(c);
    }
    idx = delim + 1;
  }
  let n = INITIAL_N, i = 0, bias = INITIAL_BIAS;
  while (idx < s.length) {
    const oldi = i;
    let w = 1;
    for (let k = BASE; ; k += BASE) {
      if (idx >= s.length) throw new Error('BAD');
      const digit = decodeDigit(s.charCodeAt(idx));
      idx += 1;
      i += digit * w;
      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
      if (digit < t) break;
      w *= BASE - t;
    }
    bias = adapt(i - oldi, out.length + 1, oldi === 0);
    n += Math.floor(i / (out.length + 1));
    i = i % (out.length + 1);
    if (n > 0x10ffff) throw new Error('BAD');
    out.splice(i, 0, n);
    i += 1;
  }
  return out.map((cp) => String.fromCodePoint(cp)).join('');
}

const labels = (host) => String(host).trim().replace(/\.$/, '').split('.');

export function toAscii(host) {
  return labels(host).map((label) => {
    if (!label) return label;
    if (/^[\x00-\x7f]+$/.test(label)) return label.toLowerCase();
    return 'xn--' + punycodeEncode(label);
  }).join('.');
}

export function toUnicode(host) {
  return labels(host).map((label) => {
    if (/^xn--/i.test(label)) return punycodeDecode(label.slice(4).toLowerCase());
    return label.toLowerCase();
  }).join('.');
}

export const tools = {
  'punycode-encode': {
    strings: {
      label: F('A domain name, in any script', 'اسم نطاق بأي كتابة'),
      run: F('Encode it', 'رمّزه'),
      done: F('Encoded {n} labels', 'تم ترميز {n} اسماً'),
      bad: F('Enter a domain name without spaces or a scheme', 'أدخل اسم نطاق بلا مسافات أو بروتوكول'),
      ascii: F('ASCII form', 'صيغة ASCII'),
      labels: F('Labels', 'الأسماء'),
      changed: F('Labels encoded', 'أسماء مرمّزة'),
      length: F('Length', 'الطول'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'مصر.example', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
          if (!raw || /\s/.test(raw)) throw new Error(ctx.s('bad'));
          let out;
          try { out = toAscii(raw); } catch { throw new Error(ctx.s('bad')); }
          const parts = labels(raw);
          const changed = labels(out).filter((l) => /^xn--/.test(l)).length;
          return {
            text: out,
            note: ctx.s('done', { n: parts.length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/plain;charset=utf-8'), name: 'domain.txt' }],
            kv: [
              [ctx.s('ascii'), out],
              [ctx.s('labels'), String(parts.length)],
              [ctx.s('changed'), String(changed)],
              [ctx.s('length'), String(out.length)],
            ],
          };
        },
      });
    },
  },
  'punycode-decode': {
    strings: {
      label: F('A domain name in xn-- form', 'اسم نطاق بصيغة xn--'),
      run: F('Decode it', 'فكّ الترميز'),
      done: F('Decoded {n} labels', 'تم فك ترميز {n} اسماً'),
      bad: F('Enter an ASCII domain, such as xn--wgbh1c.example', 'أدخل نطاقاً بصيغة ASCII مثل xn--wgbh1c.example'),
      unicode: F('Readable form', 'الصيغة المقروءة'),
      labels: F('Labels', 'الأسماء'),
      decoded: F('Labels decoded', 'أسماء مفكوكة'),
      length: F('Length', 'الطول'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'xn--wgbh1c.example', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
          if (!raw || /\s/.test(raw)) throw new Error(ctx.s('bad'));
          let out;
          try { out = toUnicode(raw); } catch { throw new Error(ctx.s('bad')); }
          const decoded = labels(raw).filter((l) => /^xn--/i.test(l)).length;
          return {
            text: out,
            note: ctx.s('done', { n: labels(raw).length }),
            downloads: [{ blob: blobFromText(out + '\n', 'text/plain;charset=utf-8'), name: 'domain.txt' }],
            kv: [
              [ctx.s('unicode'), out],
              [ctx.s('labels'), String(labels(raw).length)],
              [ctx.s('decoded'), String(decoded)],
              [ctx.s('length'), String(out.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
