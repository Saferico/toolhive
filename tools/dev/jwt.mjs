/* tools/dev/jwt.mjs — sign a JWT with HMAC, in the page, with a secret that never leaves it. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function b64url(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function signJwt(payload, secret, alg) {
  const header = { alg, typ: 'JWT' };
  const body = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const hash = alg === 'HS256' ? 'SHA-256' : alg === 'HS384' ? 'SHA-384' : 'SHA-512';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)));
  return `${body}.${b64url(sig)}`;
}

export const tools = {
  'jwt-sign': {
    strings: {
      label: F('The payload, as JSON', 'الحمولة بصيغة JSON'),
      run: F('Sign it', 'وقّع'),
      done: F('Signed with {a}', 'وُقّع بـ {a}'),
      bad: F('The payload must be a JSON object', 'يجب أن تكون الحمولة كائن JSON'),
      noSecret: F('Type a secret to sign with', 'اكتب سراً للتوقيع به'),
      secret: F('Secret', 'السر'),
      alg: F('Algorithm', 'الخوارزمية'),
      length: F('Token length', 'طول الرمز'),
      segments: F('Segments', 'الأجزاء'),
      sigBytes: F('Signature bytes', 'بايتات التوقيع'),
      warning: F('Keep the secret out of the page when you are done', 'أزل السر من الصفحة بعد الانتهاء'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: '{\n  "sub": "1234567890",\n  "name": "Ada",\n  "iat": 1516239022\n}', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'secret', type: 'text', value: 'your-256-bit-secret', label: ctx.s('secret') },
          { name: 'alg', type: 'select', value: 'HS256', label: ctx.s('alg'), options: ['HS256', 'HS384', 'HS512'].map((v) => ({ value: v, label: v })) },
        ],
        run: async (text, o) => {
          const secret = String(o.secret || '');
          if (!secret) throw new Error(ctx.s('noSecret'));
          let payload;
          try { payload = JSON.parse(text); } catch { throw new Error(ctx.s('bad')); }
          if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error(ctx.s('bad'));
          const alg = ['HS256', 'HS384', 'HS512'].includes(o.alg) ? o.alg : 'HS256';
          const token = await signJwt(payload, secret, alg);
          return {
            text: token,
            note: ctx.s('done', { a: alg }),
            downloads: [{ blob: blobFromText(token + '\n', 'text/plain;charset=utf-8'), name: 'token.txt' }],
            kv: [
              [ctx.s('alg'), alg],
              [ctx.s('length'), String(token.length)],
              [ctx.s('segments'), String(token.split('.').length)],
              [ctx.s('sigBytes'), String(alg === 'HS256' ? 32 : alg === 'HS384' ? 48 : 64)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
