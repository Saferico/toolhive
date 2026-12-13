/* tools/web/web.mjs — slugs, meta tags, robots and campaign links. */
import { textTool, F, out } from '../_kit.mjs';

const slug = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const tools = {
  slugify: textTool({
    strings: { label: F('A title or phrase', 'عنوان أو عبارة'), done: F('Slugged', 'تم') },
    input: { rows: 2, placeholder: 'Über Café — 2024 edition' },
    run: (text, o, ctx) => {
      const s = slug(text.trim());
      return out(s, `${ctx.s('done')} · ${s.length} chars`, { name: 'slug.txt', kv: [['Slug', s], ['Length', String(s.length)], ['Words', String(s ? s.split('-').length : 0)]] });
    },
  }),
  'meta-tags': textTool({
    strings: { label: F('Title, description and URL, one per line', 'العنوان والوصف والرابط، سطراً لكل واحد'), done: F('Generated', 'تم التوليد'), bad: F('Need at least a title and a URL', 'تحتاج عنواناً ورابطاً على الأقل') },
    input: { rows: 4, placeholder: 'My page\nA short description.\nhttps://example.com/page' },
    run: (text, o, ctx) => {
      const [title, desc, url] = text.split(/\n/).map((l) => l.trim());
      if (!title || !url) throw new Error(ctx.s('bad'));
      const esc = (v) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const lines = [
        `<title>${esc(title)}</title>`,
        `<meta name="description" content="${esc(desc || '')}">`,
        `<link rel="canonical" href="${esc(url)}">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(desc || '')}">`,
        `<meta property="og:url" content="${esc(url)}">`,
        `<meta name="twitter:card" content="summary_large_image">`,
      ];
      const body = lines.join('\n');
      return out(body, `${ctx.s('done')} · ${lines.length} tags`, { name: 'meta-tags.html' });
    },
  }),
  'robots-txt': textTool({
    strings: { label: F('Your site URL', 'رابط موقعك'), done: F('Generated', 'تم التوليد'), bad: F('Enter a full URL starting with https://', 'أدخل رابطاً كاملاً يبدأ بـ https://') },
    input: { rows: 2, placeholder: 'https://example.com' },
    options: [{ name: 'blockAdmin', type: 'checkbox', value: true, label: F('Keep /admin/ out of search', 'استبعد /admin/ من البحث') }],
    run: (text, o, ctx) => {
      const url = text.trim().replace(/\/+$/, '');
      if (!/^https?:\/\//.test(url)) throw new Error(ctx.s('bad'));
      const lines = ['User-agent: *', 'Allow: /'];
      if (o.blockAdmin) lines.push('Disallow: /admin/', 'Disallow: /private/');
      lines.push('', `Sitemap: ${url}/sitemap.xml`);
      const body = lines.join('\n');
      return out(body, `${ctx.s('done')} · robots.txt`, { name: 'robots.txt' });
    },
  }),
  'utm-builder': textTool({
    strings: { label: F('URL, then source, medium and campaign (one per line)', 'الرابط ثم المصدر والوسيط والحملة'), done: F('Built', 'تم البناء'), bad: F('Need a full URL and at least a source', 'تحتاج رابطاً كاملاً ومصدراً على الأقل') },
    input: { rows: 5, placeholder: 'https://example.com/page\nnewsletter\nemail\nspring sale' },
    run: (text, o, ctx) => {
      const [url, source, medium, campaign] = text.split(/\n/).map((l) => l.trim());
      if (!url || !/^https?:\/\//.test(url) || !source) throw new Error(ctx.s('bad'));
      const u = new URL(url);
      u.searchParams.set('utm_source', source);
      if (medium) u.searchParams.set('utm_medium', medium);
      if (campaign) u.searchParams.set('utm_campaign', campaign);
      const out2 = u.toString();
      return out(out2, `${ctx.s('done')} · ${u.searchParams.size} parameters`, { name: 'campaign-link.txt' });
    },
  }),
};

export default tools;
