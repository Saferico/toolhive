/* tools/web/url2.mjs — add and remove query parameters on a link. */
import { textTool, out, F } from '../_kit.mjs';

const parseUrl = (text, ctx) => {
  try { return new URL(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};

export const tools = {
  'url-add-query': textTool({
    input: { rows: 2, placeholder: 'https://example.com/search' },
    strings: {
      label: F('The link', 'الرابط'),
      params: F('Parameters as key=value&key2=value2', 'المعاملات بالشكل مفتاح=قيمة&مفتاح2=قيمة2'),
      full: F('Full link', 'الرابط الكامل'),
      count: F('Parameters now', 'المعاملات الآن'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    options: [{ name: 'params', type: 'text', value: 'utm_source=instinct', label: F('Parameters', 'المعاملات') }],
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const pairs = String(o.params || '').split('&').map((p) => p.trim()).filter(Boolean);
      for (const pair of pairs) {
        const i = pair.indexOf('=');
        if (i < 0) u.searchParams.append(pair, '');
        else u.searchParams.set(pair.slice(0, i), pair.slice(i + 1));
      }
      const body = u.toString();
      return out(body, ctx.s('count') + ': ' + [...u.searchParams.keys()].length, { name: 'link.txt', kv: [[ctx.s('full'), body], [ctx.s('count'), String([...u.searchParams.keys()].length)]] });
    },
  }),

  'url-remove-query': textTool({
    input: { rows: 2, placeholder: 'https://example.com/?utm_source=x&id=7' },
    strings: {
      label: F('The link', 'الرابط'),
      names: F('Parameter names to remove, comma separated', 'أسماء المعاملات المطلوب حذفها، مفصولة بفاصلة'),
      full: F('Full link', 'الرابط الكامل'),
      removed: F('Parameters removed', 'المعاملات المحذوفة'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    options: [{ name: 'names', type: 'text', value: 'utm_source, utm_medium, utm_campaign, utm_term, utm_content', label: F('Names to remove', 'الأسماء المطلوب حذفها') }],
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const names = String(o.names || '').split(',').map((n) => n.trim()).filter(Boolean);
      let n = 0;
      for (const name of names) {
        if (u.searchParams.has(name)) { u.searchParams.delete(name); n++; }
      }
      const body = u.toString();
      return out(body, ctx.s('removed') + ': ' + n, { name: 'link.txt', kv: [[ctx.s('full'), body], [ctx.s('removed'), String(n)]] });
    },
  }),
};
