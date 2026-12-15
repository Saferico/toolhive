/* tools/web/seo2.mjs — the tags a page needs: structured data, share links, icons, hreflang. */
import { textTool, out, F } from '../_kit.mjs';

const jsonld = (obj) => `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n</script>`;

export const tools = {
  'json-ld-organization': textTool({
    input: { rows: 2, placeholder: 'Acme Ltd' },
    strings: {
      label: F('Company name', 'اسم الشركة'),
      url: F('Website', 'الموقع'),
      logo: F('Logo URL', 'رابط الشعار'),
      phone: F('Phone', 'الهاتف'),
      sameAs: F('Social profiles, comma separated', 'حسابات التواصل مفصولة بفواصل'),
      bad: F('Fill in the company name and the website', 'أدخل اسم الشركة والموقع'),
      type: F('Schema type', 'نوع المخطط'),
    },
    options: [
      { name: 'url', type: 'text', value: '', label: F('Website', 'الموقع') },
      { name: 'logo', type: 'text', value: '', label: F('Logo URL', 'رابط الشعار') },
      { name: 'phone', type: 'text', value: '', label: F('Phone', 'الهاتف') },
      { name: 'sameAs', type: 'text', value: '', label: F('Social profiles, comma separated', 'حسابات التواصل مفصولة بفواصل') },
    ],
    run(text, o, ctx) {
      const name = String(text).trim();
      const url = String(o.url || '').trim();
      if (!name || !url) throw new Error(ctx.s('bad'));
      const obj = { '@context': 'https://schema.org', '@type': 'Organization', name, url };
      if (String(o.logo || '').trim()) obj.logo = String(o.logo).trim();
      if (String(o.phone || '').trim()) obj.telephone = String(o.phone).trim();
      const same = String(o.sameAs || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (same.length) obj.sameAs = same;
      return out(jsonld(obj), ctx.s('type'), { name: 'organization.jsonld' });
    },
  }),

  'json-ld-faq': textTool({
    input: { rows: 10, placeholder: 'Q: Do you ship abroad?\nA: Yes, to most countries.\n\nQ: How long does it take?\nA: Two to five days.' },
    strings: {
      label: F('Questions and answers, Q: and A: lines, blank line between pairs', 'أسئلة وأجوبة بأسطر Q: وA:، وسطر فارغ بين كل زوج'),
      count: F('Questions', 'الأسئلة'),
      bad: F('Write each question as Q: and its answer as A:', 'اكتب كل سؤال بـ Q: وكل جواب بـ A:'),
      empty: F('No question and answer pairs found', 'لم أجد أزواج أسئلة وأجوبة'),
    },
    run(text, o, ctx) {
      const blocks = String(text).split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
      const items = [];
      for (const block of blocks) {
        const q = block.match(/^Q:\s*([\s\S]*?)(?=\nA:)/im);
        const a = block.match(/^A:\s*([\s\S]*)$/im);
        if (!q || !a) throw new Error(ctx.s('bad'));
        items.push({ '@type': 'Question', name: q[1].trim(), acceptedAnswer: { '@type': 'Answer', text: a[1].trim() } });
      }
      if (!items.length) throw new Error(ctx.s('empty'));
      const obj = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items };
      return out(jsonld(obj), ctx.s('count', { n: items.length }), { name: 'faq.jsonld', kv: [[ctx.s('count'), String(items.length)]] });
    },
  }),

  'json-ld-article': textTool({
    input: { rows: 2, placeholder: 'How to choose a water filter' },
    strings: {
      label: F('Article headline', 'عنوان المقال'),
      author: F('Author name', 'اسم الكاتب'),
      url: F('Article URL', 'رابط المقال'),
      image: F('Image URL', 'رابط الصورة'),
      published: F('Published date', 'تاريخ النشر'),
      bad: F('Fill in the headline, the author and the article URL', 'أدخل العنوان والكاتب ورابط المقال'),
      type: F('Schema type', 'نوع المخطط'),
    },
    options: [
      { name: 'author', type: 'text', value: '', label: F('Author name', 'اسم الكاتب') },
      { name: 'url', type: 'text', value: '', label: F('Article URL', 'رابط المقال') },
      { name: 'image', type: 'text', value: '', label: F('Image URL', 'رابط الصورة') },
      { name: 'published', type: 'text', value: '', label: F('Published date', 'تاريخ النشر') },
    ],
    run(text, o, ctx) {
      const headline = String(text).trim();
      const author = String(o.author || '').trim();
      const url = String(o.url || '').trim();
      if (!headline || !author || !url) throw new Error(ctx.s('bad'));
      const obj = { '@context': 'https://schema.org', '@type': 'Article', headline, author: { '@type': 'Person', name: author }, url };
      if (String(o.image || '').trim()) obj.image = String(o.image).trim();
      if (String(o.published || '').trim()) obj.datePublished = String(o.published).trim();
      return out(jsonld(obj), ctx.s('type'), { name: 'article.jsonld' });
    },
  }),

  'hreflang-tags': textTool({
    input: { rows: 6, placeholder: 'en https://example.com/en/\nar https://example.com/ar/' },
    strings: {
      label: F('One line per language: code and URL', 'سطر لكل لغة: الرمز والرابط'),
      count: F('Languages', 'اللغات'),
      bad: F('Write one line per language as: en https://example.com/en/', 'اكتب سطراً لكل لغة بالشكل: en https://example.com/en/'),
      empty: F('No language lines found', 'لم أجد أسطر لغات'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const pairs = [];
      for (const line of rows) {
        const m = line.match(/^([A-Za-z-]{2,10})\s+(https?:\/\/\S+)$/);
        if (!m) throw new Error(ctx.s('bad'));
        pairs.push([m[1], m[2]]);
      }
      if (!pairs.length) throw new Error(ctx.s('empty'));
      const lines = pairs.map(([code, url]) => `<link rel="alternate" hreflang="${code}" href="${url}">`);
      const first = pairs.find(([c]) => c === 'en') || pairs[0];
      lines.push(`<link rel="alternate" hreflang="x-default" href="${first[1]}">`);
      return out(lines.join('\n'), ctx.s('count', { n: pairs.length }), { name: 'hreflang.html', kv: [[ctx.s('count'), String(pairs.length)]] });
    },
  }),

  'favicon-links': textTool({
    input: { rows: 2, placeholder: 'https://example.com' },
    strings: {
      label: F('Your site URL', 'رابط موقعك'),
      bad: F('Use a full URL like https://example.com', 'استخدم رابطاً كاملاً مثل https://example.com'),
      tags: F('Tags', 'الوسوم'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim();
      if (!/^https?:\/\/\S+$/.test(raw)) throw new Error(ctx.s('bad'));
      const base = raw.replace(/\/+$/, '');
      const lines = [
        `<link rel="icon" href="${base}/favicon.ico" sizes="any">`,
        `<link rel="icon" type="image/svg+xml" href="${base}/icon.svg">`,
        `<link rel="apple-touch-icon" href="${base}/apple-touch-icon.png">`,
        `<link rel="manifest" href="${base}/site.webmanifest">`,
        `<meta name="theme-color" content="#0f766e">`,
      ];
      return out(lines.join('\n'), ctx.s('tags', { n: lines.length }), { name: 'favicon-tags.html', kv: [[ctx.s('tags'), String(lines.length)]] });
    },
  }),

  'share-links': textTool({
    input: { rows: 2, placeholder: 'https://example.com/article' },
    strings: {
      label: F('The page to share', 'الصفحة المطلوب مشاركتها'),
      title: F('Title or message', 'العنوان أو الرسالة'),
      bad: F('Use a full URL like https://example.com/article', 'استخدم رابطاً كاملاً مثل https://example.com/article'),
      count: F('Links', 'الروابط'),
    },
    options: [{ name: 'title', type: 'text', value: '', label: F('Title or message', 'العنوان أو الرسالة') }],
    run(text, o, ctx) {
      const url = String(text).trim();
      if (!/^https?:\/\/\S+$/.test(url)) throw new Error(ctx.s('bad'));
      const title = String(o.title || '').trim();
      const u = encodeURIComponent(url);
      const t = encodeURIComponent(title || url);
      const links = [
        ['WhatsApp', `https://wa.me/?text=${t}%20${u}`],
        ['X', `https://twitter.com/intent/tweet?url=${u}&text=${t}`],
        ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
        ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
        ['Telegram', `https://t.me/share/url?url=${u}&text=${t}`],
        ['Reddit', `https://www.reddit.com/submit?url=${u}&title=${t}`],
        ['Email', `mailto:?subject=${t}&body=${u}`],
      ];
      const body = links.map(([name, href]) => `${name}: ${href}`).join('\n');
      return out(body, ctx.s('count', { n: links.length }), { name: 'share-links.txt', kv: [[ctx.s('count'), String(links.length)]] });
    },
  }),

  'mailto-builder': textTool({
    input: { rows: 2, placeholder: 'hello@example.com' },
    strings: {
      label: F('Send to (comma separated)', 'إلى (مفصولة بفواصل)'),
      subject: F('Subject', 'الموضوع'),
      body: F('Message', 'الرسالة'),
      cc: F('CC', 'نسخة إلى'),
      bad: F('Write at least one email address', 'اكتب عنوان بريد واحداً على الأقل'),
      link: F('mailto link', 'رابط mailto'),
    },
    options: [
      { name: 'subject', type: 'text', value: '', label: F('Subject', 'الموضوع') },
      { name: 'body', type: 'text', value: '', label: F('Message', 'الرسالة') },
      { name: 'cc', type: 'text', value: '', label: F('CC', 'نسخة إلى') },
    ],
    run(text, o, ctx) {
      const to = String(text).split(',').map((s) => s.trim()).filter(Boolean);
      if (!to.length || !to.every((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))) throw new Error(ctx.s('bad'));
      const params = [];
      if (String(o.subject || '')) params.push(`subject=${encodeURIComponent(String(o.subject))}`);
      if (String(o.body || '')) params.push(`body=${encodeURIComponent(String(o.body))}`);
      if (String(o.cc || '')) params.push(`cc=${encodeURIComponent(String(o.cc))}`);
      const link = `mailto:${to.join(',')}${params.length ? '?' + params.join('&') : ''}`;
      return out(link, ctx.s('link'), { name: 'mailto.txt' });
    },
  }),
};

export default tools;
