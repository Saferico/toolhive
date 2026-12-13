/* tools/web/url.mjs — break a URL into the parts that matter. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'url-parser': {
    strings: {
      label: F('A full URL', 'رابط كامل'),
      run: F('Break it down', 'حلّله'),
      done: F('Parsed', 'تم التحليل'),
      bad: F('That is not a valid URL. Include the scheme, like https://', 'هذا ليس رابطاً صالحاً. أضف البروتوكول مثل https://'),
      scheme: F('Scheme', 'البروتوكول'),
      host: F('Host', 'المضيف'),
      port: F('Port', 'المنفذ'),
      path: F('Path', 'المسار'),
      query: F('Query parameters', 'معاملات الاستعلام'),
      hash: F('Fragment', 'الجزء'),
      origin: F('Origin', 'الأصل'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: 'https://example.com:8443/a/b?x=1&y=two#top', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim();
          let u;
          try { u = new URL(raw); } catch { throw new Error(ctx.s('bad')); }
          if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) throw new Error(ctx.s('bad'));
          const params = [...u.searchParams.entries()];
          const body = [
            `${ctx.s('scheme')}: ${u.protocol.replace(':', '')}`,
            `${ctx.s('host')}: ${u.hostname}`,
            `${ctx.s('port')}: ${u.port || '—'}`,
            `${ctx.s('path')}: ${u.pathname}`,
            ...params.map(([k, v]) => `${ctx.s('query')}: ${k} = ${v}`),
            `${ctx.s('hash')}: ${u.hash ? u.hash.slice(1) : '—'}`,
          ].join('\n');
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'url-parts.txt' }],
            kv: [
              [ctx.s('origin'), u.origin],
              [ctx.s('path'), u.pathname],
              [ctx.s('query'), String(params.length)],
              [ctx.s('hash'), u.hash ? u.hash.slice(1) : '—'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
