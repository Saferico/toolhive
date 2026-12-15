/* tools/web/url3.mjs — join paths, strip fragments, read the domain, make a canonical tag. */
import { textTool, out, F } from '../_kit.mjs';

const parseUrl = (text, ctx) => {
  try { return new URL(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};

export const tools = {
  'url-path-join': textTool({
    input: { rows: 2, placeholder: 'https://example.com/blog' },
    strings: {
      label: F('The base link', 'الرابط الأساسي'),
      path: F('Path to add, like /2026/post', 'المسار المضاف، مثل /2026/post'),
      full: F('Full link', 'الرابط الكامل'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    options: [{ name: 'path', type: 'text', value: '/2026/post', label: F('Path to add', 'المسار المضاف') }],
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const add = String(o.path || '').trim();
      const base = u.pathname.replace(/\/+$/, '');
      const extra = add.replace(/^\/+/, '');
      u.pathname = extra ? `${base}/${extra}` : base || '/';
      const body = u.toString();
      return out(body, ctx.s('full') + ': ' + body, { name: 'link.txt', kv: [[ctx.s('full'), body]] });
    },
  }),

  'url-strip-fragment': textTool({
    input: { rows: 2, placeholder: 'https://example.com/a#section' },
    strings: {
      label: F('The link', 'الرابط'),
      full: F('Full link', 'الرابط الكامل'),
      fragment: F('Fragment removed', 'الجزء المحذوف'),
      none: F('None', 'لا شيء'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const frag = u.hash;
      u.hash = '';
      const body = u.toString();
      return out(body, ctx.s('fragment') + ': ' + (frag || ctx.s('none')), {
        name: 'link.txt',
        kv: [[ctx.s('full'), body], [ctx.s('fragment'), frag || ctx.s('none')]],
      });
    },
  }),

  'url-domain-extract': textTool({
    input: { rows: 4, placeholder: 'https://blog.example.co.uk/post\nhttps://x.io/a' },
    strings: {
      label: F('One link per line', 'رابط في كل سطر'),
      domains: F('Domains', 'النطاقات'),
      bad: F('Line {n} is not a full link', 'السطر {n} ليس رابطاً كاملاً'),
      empty: F('No links found', 'لم أجد روابط'),
    },
    run(text, o, ctx) {
      const list = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!list.length) throw new Error(ctx.s('empty'));
      const domains = list.map((l, i) => {
        try { return new URL(l).hostname.replace(/^www\./, ''); } catch { throw new Error(ctx.s('bad', { n: i + 1 })); }
      });
      return out(domains.join('\n'), ctx.s('domains') + ': ' + domains.length, { name: 'domains.txt', kv: [[ctx.s('domains'), String(domains.length)]] });
    },
  }),

  'slug-from-url': textTool({
    input: { rows: 2, placeholder: 'https://example.com/Blog/My First Post/?x=1' },
    strings: {
      label: F('The link', 'الرابط'),
      slug: F('Slug', 'المعرف النصي'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      let path = u.pathname;
      try { path = decodeURIComponent(path); } catch { /* keep the raw path */ }
      const last = path.split('/').filter(Boolean).pop() || u.hostname;
      const slug = last.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '');
      return out(slug, ctx.s('slug') + ': ' + slug, { name: 'slug.txt', kv: [[ctx.s('slug'), slug]] });
    },
  }),

  'canonical-tag': textTool({
    input: { rows: 2, placeholder: 'https://example.com/page?utm_source=x' },
    strings: {
      label: F('The link', 'الرابط'),
      tag: F('Canonical tag', 'وسم canonical'),
      cleaned: F('Cleaned link', 'الرابط المنظف'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      for (const name of [...u.searchParams.keys()]) {
        if (/^utm_/i.test(name) || ['fbclid', 'gclid', 'msclkid'].includes(name)) u.searchParams.delete(name);
      }
      u.hash = '';
      const clean = u.toString();
      const tag = `<link rel="canonical" href="${clean.replace(/"/g, '&quot;')}">`;
      return out(tag, ctx.s('tag'), { name: 'canonical.txt', kv: [[ctx.s('cleaned'), clean]] });
    },
  }),

  'url-add-trailing-slash': textTool({
    input: { rows: 2, placeholder: 'https://example.com/about' },
    strings: {
      label: F('The link', 'الرابط'),
      mode: F('Do', 'الإجراء'),
      add: F('Add the slash', 'أضف الشرطة'),
      remove: F('Remove the slash', 'احذف الشرطة'),
      full: F('Full link', 'الرابط الكامل'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    options: [{
      name: 'mode', type: 'select', value: 'add', label: F('Do', 'الإجراء'),
      options: [{ value: 'add', label: F('Add the slash', 'أضف الشرطة') }, { value: 'remove', label: F('Remove the slash', 'احذف الشرطة') }],
    }],
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const path = u.pathname;
      u.pathname = o.mode === 'remove' ? (path.replace(/\/+$/, '') || '/') : (path.endsWith('/') ? path : `${path}/`);
      const body = u.toString();
      return out(body, ctx.s('full') + ': ' + body, { name: 'link.txt', kv: [[ctx.s('full'), body]] });
    },
  }),
};
