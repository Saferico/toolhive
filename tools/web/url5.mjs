/* tools/web/url5.mjs — sort parameters, encode a whole link, read a meta refresh, build a canonical link. */
import { textTool, out, F } from '../_kit.mjs';

const parseUrl = (text, ctx) => {
  try { return new URL(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};

export const tools = {
  'url-query-sort': textTool({
    input: { rows: 2, placeholder: 'https://example.com/?b=2&a=1' },
    strings: {
      label: F('The link', 'الرابط'),
      full: F('Full link', 'الرابط الكامل'),
      params: F('Parameters', 'المعاملات'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
      none: F('That link has no parameters to sort', 'لا معاملات في هذا الرابط لترتيبها'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const pairs = [...u.searchParams.entries()];
      if (!pairs.length) throw new Error(ctx.s('none'));
      pairs.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
      u.search = '';
      pairs.forEach(([k, v]) => u.searchParams.append(k, v));
      const body = u.toString();
      return out(body, ctx.s('params') + ': ' + pairs.length, { name: 'link.txt', kv: [[ctx.s('full'), body], [ctx.s('params'), String(pairs.length)]] });
    },
  }),

  'url-encode-all': textTool({
    input: { rows: 2, placeholder: 'https://example.com/a b?q=café' },
    strings: {
      label: F('The link', 'الرابط'),
      full: F('Encoded link', 'الرابط المرمّز'),
      changed: F('Changed', 'تغيّر'),
      same: F('Already clean', 'نظيف بالفعل'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim();
      if (!raw) throw new Error(ctx.s('bad'));
      const encoded = encodeURI(raw);
      const body = encoded;
      return out(body, encoded === raw ? ctx.s('same') : ctx.s('full') + ': ' + body, {
        name: 'link.txt',
        kv: [[ctx.s('full'), body], [ctx.s('changed'), encoded === raw ? ctx.s('same') : 'yes']],
      });
    },
  }),

  'meta-refresh-parse': textTool({
    input: { rows: 2, placeholder: '<meta http-equiv="refresh" content="5; url=/next">' },
    strings: {
      label: F('Paste the meta refresh tag or its content', 'الصق وسم meta refresh أو محتواه'),
      seconds: F('Delay (seconds)', 'التأخير (ثوان)'),
      target: F('Goes to', 'ينتقل إلى'),
      none: F('No redirect in that text', 'لا تحويل في هذا النص'),
    },
    run(text, o, ctx) {
      const src = String(text);
      const m = src.match(/content\s*=\s*("([^"]*)"|'([^']*)')/i) || src.match(/^\s*(\d+)\s*;\s*url=(.+)$/i);
      const content = m ? (m[2] ?? m[3] ?? m[1]) : '';
      const parsed = String(content).match(/^\s*(\d+)\s*;\s*url\s*=\s*['"]?([^'"]+)['"]?\s*$/i);
      if (!parsed) throw new Error(ctx.s('none'));
      const seconds = Number(parsed[1]);
      const target = parsed[2].trim();
      return out(target, ctx.s('seconds') + ': ' + seconds, {
        name: 'refresh.txt',
        kv: [[ctx.s('seconds'), String(seconds)], [ctx.s('target'), target]],
      });
    },
  }),

  'canonical-from-title': textTool({
    input: { rows: 3, placeholder: 'https://example.com/blog/\nMy First Post' },
    strings: {
      label: F('Site link, then the page title', 'رابط الموقع، ثم عنوان الصفحة'),
      tag: F('Canonical tag', 'وسم canonical'),
      link: F('The link', 'الرابط'),
      bad: F('Put a full site link on the first line', 'ضع رابط موقع كامل في السطر الأول'),
    },
    run(text, o, ctx) {
      const list = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!list.length) throw new Error(ctx.s('bad'));
      let u;
      try { u = new URL(list[0]); } catch { throw new Error(ctx.s('bad')); }
      const slug = (list[1] || 'page').toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '') || 'page';
      u.search = '';
      u.hash = '';
      u.pathname = `${u.pathname.replace(/\/+$/, '')}/${slug}`;
      const link = u.toString();
      const tag = `<link rel="canonical" href="${link.replace(/"/g, '&quot;')}">`;
      return out(tag, ctx.s('tag'), { name: 'canonical.txt', kv: [[ctx.s('link'), link]] });
    },
  }),
};
