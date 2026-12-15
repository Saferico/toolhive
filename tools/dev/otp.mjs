/* tools/dev/otp.mjs — one-time passwords: TOTP, HOTP and the otpauth:// URI. */
import { textTool, out, F } from '../_kit.mjs';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Decode(input) {
  const clean = String(input).toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '');
  let bits = 0, value = 0;
  const bytes = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error(`not base32: ${ch}`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(bytes);
}

async function hmacSha1(key, msg) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, msg);
  return new Uint8Array(sig);
}

export async function hotpCode(secret, counter, digits = 6) {
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setUint32(0, Math.floor(counter / 4294967296));
  view.setUint32(4, counter >>> 0);
  const mac = await hmacSha1(secret, new Uint8Array(buf));
  const off = mac[mac.length - 1] & 0x0f;
  const bin = ((mac[off] & 0x7f) * 16777216) + (mac[off + 1] << 16) + (mac[off + 2] << 8) + mac[off + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}

function secretOrFail(text, ctx) {
  const s = String(text).trim();
  if (!s) throw new Error(ctx.s('badSecret'));
  try {
    const bytes = base32Decode(s);
    if (!bytes.length) throw new Error('empty');
    return bytes;
  } catch { throw new Error(ctx.s('badSecret')); }
}

export const tools = {
  'totp-generate': textTool({
    input: { rows: 2, placeholder: 'JBSWY3DPEHPK3PXP' },
    options: [
      { name: 'digits', type: 'select', value: '6', label: F('Digits', 'عدد الأرقام'), options: [{ value: '6', label: F('6 digits', '6 أرقام') }, { value: '8', label: F('8 digits', '8 أرقام') }] },
      { name: 'period', type: 'number', value: '30', label: F('Period in seconds', 'المدة بالثواني') },
      { name: 'at', type: 'number', value: '', label: F('At unix time (blank for now)', 'عند توقيت يونكس (اتركه فارغاً للآن)') },
    ],
    strings: {
      label: F('Base32 secret', 'السر بصيغة Base32'),
      digits: F('Digits', 'عدد الأرقام'),
      period: F('Period in seconds', 'المدة بالثواني'),
      at: F('At unix time (blank for now)', 'عند توقيت يونكس (اتركه فارغاً للآن)'),
      code: F('Code', 'الرمز'),
      counter: F('Counter', 'العداد'),
      left: F('Seconds left', 'الثواني المتبقية'),
      uri: F('otpauth URI', 'رابط otpauth'),
      badSecret: F('That is not a base32 secret. Use letters A-Z and digits 2-7.', 'هذا ليس سراً بصيغة Base32. استخدم الحروف A-Z والأرقام 2-7.'),
      badDigits: F('Digits must be 6 or 8', 'الأرقام يجب أن تكون 6 أو 8'),
    },
    async run(text, o, ctx) {
      const secret = secretOrFail(text, ctx);
      const digits = Number(o.digits || 6);
      if (digits !== 6 && digits !== 8) throw new Error(ctx.s('badDigits'));
      const period = Number(o.period || 30) || 30;
      const now = o.at === null || o.at === undefined || o.at === '' ? Math.floor(Date.now() / 1000) : Number(o.at);
      if (!Number.isFinite(now)) throw new Error(ctx.s('badSecret'));
      const counter = Math.floor(now / period);
      const code = await hotpCode(secret, counter, digits);
      const left = period - (now % period);
      return out(code, ctx.s('code'), {
        name: 'totp.txt',
        kv: [[ctx.s('code'), code], [ctx.s('counter'), String(counter)], [ctx.s('left'), String(left)]],
      });
    },
  }),

  'hotp-generate': textTool({
    input: { rows: 2, placeholder: 'JBSWY3DPEHPK3PXP' },
    strings: {
      label: F('Base32 secret', 'السر بصيغة Base32'),
      digits: F('Digits', 'عدد الأرقام'),
      counter: F('Counter', 'العداد'),
      code: F('Code', 'الرمز'),
      badSecret: F('That is not a base32 secret. Use letters A-Z and digits 2-7.', 'هذا ليس سراً بصيغة Base32. استخدم الحروف A-Z والأرقام 2-7.'),
    },
    options: [
      { name: 'digits', type: 'select', value: '6', label: F('Digits', 'عدد الأرقام'), options: [{ value: '6', label: F('6 digits', '6 أرقام') }, { value: '8', label: F('8 digits', '8 أرقام') }] },
      { name: 'counter', type: 'number', value: '0', label: F('Counter', 'العداد') },
    ],
    async run(text, o, ctx) {
      const secret = secretOrFail(text, ctx);
      const digits = Number(o.digits || 6);
      const counter = Math.max(0, Math.floor(Number(o.counter || 0)));
      const code = await hotpCode(secret, counter, digits);
      return out(code, ctx.s('code'), { name: 'hotp.txt', kv: [[ctx.s('code'), code], [ctx.s('counter'), String(counter)]] });
    },
  }),

  'otpauth-uri': textTool({
    input: { rows: 2, placeholder: 'JBSWY3DPEHPK3PXP' },
    strings: {
      label: F('Base32 secret', 'السر بصيغة Base32'),
      issuer: F('Issuer (company)', 'الجهة (الشركة)'),
      account: F('Account (email or user)', 'الحساب (البريد أو المستخدم)'),
      digits: F('Digits', 'عدد الأرقام'),
      period: F('Period in seconds', 'المدة بالثواني'),
      bad: F('Fill in a base32 secret, an issuer and an account', 'أدخل سراً بصيغة Base32 واسماً للجهة والحساب'),
      uri: F('otpauth URI', 'رابط otpauth'),
    },
    options: [
      { name: 'issuer', type: 'text', value: '', label: F('Issuer (company)', 'الجهة (الشركة)') },
      { name: 'account', type: 'text', value: '', label: F('Account (email or user)', 'الحساب (البريد أو المستخدم)') },
      { name: 'digits', type: 'select', value: '6', label: F('Digits', 'عدد الأرقام'), options: [{ value: '6', label: F('6 digits', '6 أرقام') }, { value: '8', label: F('8 digits', '8 أرقام') }] },
      { name: 'period', type: 'number', value: '30', label: F('Period in seconds', 'المدة بالثواني') },
    ],
    run(text, o, ctx) {
      const secret = String(text).trim().toUpperCase().replace(/[\s=]/g, '');
      const issuer = String(o.issuer || '').trim();
      const account = String(o.account || '').trim();
      if (!secret || !issuer || !account) throw new Error(ctx.s('bad'));
      try { if (!base32Decode(secret).length) throw new Error('x'); } catch { throw new Error(ctx.s('bad')); }
      const label = encodeURIComponent(`${issuer}:${account}`);
      const q = new URLSearchParams({
        secret, issuer, algorithm: 'SHA1', digits: String(o.digits || 6), period: String(Number(o.period) || 30),
      });
      const uri = `otpauth://totp/${label}?${q.toString()}`;
      return out(uri, ctx.s('uri'), { name: 'otpauth.txt' });
    },
  }),
};

export default tools;
