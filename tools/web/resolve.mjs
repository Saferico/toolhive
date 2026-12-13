/* tools/web/resolve.mjs — resolve a relative link against a base URL. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'url-resolve': {
    strings: {
      label: F('The link to resolve', 'الرابط المطلوب حلّه'),
      base: F('Base URL', 'الرابط الأساسي'),
      run: F('Resolve it', 'احلّه'),
      done: F('Resolved', 'تم'),
      result: F('Full URL', 'الرابط الكامل'),
      origin: F('Origin', 'الأصل'),
      path: F('Path', 'المسار'),
      query: F('Query', 'الاستعلام'),
      fragment: F('Fragment', 'الجزء'),
      none: F('none', 'لا يوجد'),
      bad: F('Type a link to resolve', 'اكتب رابطاً لحلّه'),
      badBase: F('The base URL is not valid', 'الرابط الأساسي غير صالح'),
      badRef: F('That link cannot be resolved against this base', 'لا يمكن حل هذا الرابط مقابل هذا الأساس'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '../images/logo.png', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'base', type: 'text', value: 'https://example.com/blog/post/index.html', label: ctx.s('base') }],
        run: (text, o) => {
          const ref = text.trim();
          if (!ref) throw new Error(ctx.s('bad'));
          let base;
          try { base = new URL(String(o.base).trim()); } catch { throw new Error(ctx.s('badBase')); }
          let out;
          try { out = new URL(ref, base); } catch { throw new Error(ctx.s('badRef')); }
          const body = out.href;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'resolved-url.txt' }],
            kv: [
              [ctx.s('result'), out.href],
              [ctx.s('origin'), out.origin],
              [ctx.s('path'), out.pathname],
              [ctx.s('query'), out.search ? out.search.slice(1) : ctx.s('none')],
              [ctx.s('fragment'), out.hash ? out.hash.slice(1) : ctx.s('none')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
