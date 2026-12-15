/* tools/web/auth.mjs — the Authorization header for HTTP basic auth. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'basic-auth-header': {
    strings: {
      label: F('user:password', 'المستخدم:كلمة المرور'),
      run: F('Build the header', 'أنشئ الترويسة'),
      done: F('Header ready', 'الترويسة جاهزة'),
      bad: F('Write it as user:password', 'اكتبها بالصيغة المستخدم:كلمة المرور'),
      header: F('Header', 'الترويسة'),
      encoded: F('Encoded', 'المُرمّز'),
      user: F('User', 'المستخدم'),
      length: F('Length', 'الطول'),
      warning: F('Basic auth sends the password in the clear over plain HTTP. Use HTTPS.', 'المصادقة الأساسية ترسل كلمة المرور مكشوفة عبر HTTP. استخدم HTTPS.'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'ada:secret', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = String(text).trim();
          const idx = raw.indexOf(':');
          if (idx < 1) throw new Error(ctx.s('bad'));
          const user = raw.slice(0, idx);
          const encoded = btoa(raw);
          const header = `Authorization: Basic ${encoded}`;
          return {
            text: header,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(header + '\n', 'text/plain;charset=utf-8'), name: 'authorization.txt' }],
            kv: [
              [ctx.s('header'), header],
              [ctx.s('encoded'), encoded],
              [ctx.s('user'), user],
              [ctx.s('length'), String(encoded.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
