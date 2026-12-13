/* tools/web/cookies.mjs — read a Cookie header into pairs. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function parseCookies(input) {
  let s = String(input).trim();
  s = s.replace(/^cookie:\s*/i, '');
  if (!s) return [];
  return s.split(';').map((p) => p.trim()).filter(Boolean).map((pair) => {
    const eq = pair.indexOf('=');
    if (eq < 0) return [pair, ''];
    return [pair.slice(0, eq).trim(), pair.slice(eq + 1).trim()];
  });
}

export const tools = {
  'cookie-parse': {
    strings: {
      label: F('A Cookie header', 'ترويسة Cookie'),
      run: F('Read the cookies', 'اقرأ الكوكيز'),
      done: F('Read {n} cookies', 'قُرئ {n} كوكي'),
      count: F('Cookies', 'الكوكيز'),
      names: F('Different names', 'أسماء مختلفة'),
      bad: F('Paste a cookie header first', 'الصق ترويسة كوكيز أولاً'),
      none: F('There are no cookies in that', 'لا توجد كوكيز في ذلك'),
      noValue: F('no value', 'بلا قيمة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: 'session=abc123; theme=dark', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim();
          if (!raw) throw new Error(ctx.s('bad'));
          const pairs = parseCookies(raw);
          if (!pairs.length) throw new Error(ctx.s('none'));
          const body = pairs.map(([k, v]) => (v === '' ? `${k}: ${ctx.s('noValue')}` : `${k} = ${v}`)).join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: pairs.length }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'cookies.txt' }],
            kv: [
              [ctx.s('count'), String(pairs.length)],
              [ctx.s('names'), String(new Set(pairs.map((p) => p[0])).size)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
