/* tools/web/tags2.mjs — the remaining head tags and two server strings. */
import { textTool, out, F } from '../_kit.mjs';

const jsonld = (obj) => `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n</script>`;

export const tools = {
  'json-ld-breadcrumb': textTool({
    input: { rows: 6, placeholder: 'Home https://example.com/\nGuides https://example.com/guides' },
    strings: {
      label: F('One crumb per line: name and URL', 'فتات في كل سطر: الاسم والرابط'),
      crumbs: F('Crumbs', 'الفتات'),
      bad: F('Write each crumb as: name https://example.com/path', 'اكتب كل فتات بالشكل: الاسم https://example.com/path'),
      empty: F('No crumbs found', 'لم أجد فتات'),
    },
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const items = [];
      rows.forEach((line) => {
        const m = line.match(/^(.+?)\s+(https?:\/\/\S+)$/);
        if (!m) throw new Error(ctx.s('bad'));
        items.push({ '@type': 'ListItem', position: items.length + 1, name: m[1].trim(), item: m[2] });
      });
      if (!items.length) throw new Error(ctx.s('empty'));
      return out(jsonld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items }), ctx.s('crumbs', { n: items.length }), {
        name: 'breadcrumb.jsonld', kv: [[ctx.s('crumbs'), String(items.length)]],
      });
    },
  }),

  'json-ld-product': textTool({
    input: { rows: 2, placeholder: 'Canvas tote bag' },
    strings: {
      label: F('Product name', 'اسم المنتج'),
      price: F('Price', 'السعر'),
      currency: F('Currency code', 'رمز العملة'),
      brand: F('Brand', 'العلامة'),
      availability: F('Availability', 'التوفر'),
      inStock: F('In stock', 'متوفر'),
      outStock: F('Out of stock', 'غير متوفر'),
      bad: F('Fill in the product name and the price', 'أدخل اسم المنتج والسعر'),
      type: F('Schema type', 'نوع المخطط'),
    },
    options: [
      { name: 'price', type: 'number', value: '', label: F('Price', 'السعر') },
      { name: 'currency', type: 'text', value: 'USD', label: F('Currency code', 'رمز العملة') },
      { name: 'brand', type: 'text', value: '', label: F('Brand', 'العلامة') },
      { name: 'availability', type: 'select', value: 'InStock', label: F('Availability', 'التوفر'), options: [{ value: 'InStock', label: F('In stock', 'متوفر') }, { value: 'OutOfStock', label: F('Out of stock', 'غير متوفر') }] },
    ],
    run(text, o, ctx) {
      const name = String(text).trim();
      if (!name || o.price === null || o.price === '') throw new Error(ctx.s('bad'));
      const offer = {
        '@type': 'Offer',
        price: String(Number(o.price)),
        priceCurrency: String(o.currency || 'USD').toUpperCase(),
        availability: `https://schema.org/${o.availability || 'InStock'}`,
      };
      const obj = { '@context': 'https://schema.org', '@type': 'Product', name, offers: offer };
      if (String(o.brand || '').trim()) obj.brand = { '@type': 'Brand', name: String(o.brand).trim() };
      return out(jsonld(obj), ctx.s('type'), { name: 'product.jsonld' });
    },
  }),

  'json-ld-person': textTool({
    input: { rows: 2, placeholder: 'Haithem Ragab' },
    strings: {
      label: F('Full name', 'الاسم الكامل'),
      url: F('Website', 'الموقع'),
      job: F('Job title', 'المسمى الوظيفي'),
      sameAs: F('Profile links, comma separated', 'روابط الحسابات مفصولة بفواصل'),
      email: F('Email', 'البريد'),
      bad: F('Fill in the name', 'أدخل الاسم'),
      type: F('Schema type', 'نوع المخطط'),
    },
    options: [
      { name: 'url', type: 'text', value: '', label: F('Website', 'الموقع') },
      { name: 'job', type: 'text', value: '', label: F('Job title', 'المسمى الوظيفي') },
      { name: 'sameAs', type: 'text', value: '', label: F('Profile links, comma separated', 'روابط الحسابات مفصولة بفواصل') },
      { name: 'email', type: 'text', value: '', label: F('Email', 'البريد') },
    ],
    run(text, o, ctx) {
      const name = String(text).trim();
      if (!name) throw new Error(ctx.s('bad'));
      const obj = { '@context': 'https://schema.org', '@type': 'Person', name };
      if (String(o.url || '').trim()) obj.url = String(o.url).trim();
      if (String(o.job || '').trim()) obj.jobTitle = String(o.job).trim();
      if (String(o.email || '').trim()) obj.email = String(o.email).trim();
      const same = String(o.sameAs || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (same.length) obj.sameAs = same;
      return out(jsonld(obj), ctx.s('type'), { name: 'person.jsonld' });
    },
  }),

  'og-tags': textTool({
    input: { rows: 2, placeholder: 'How to choose a water filter' },
    strings: {
      label: F('Page title', 'عنوان الصفحة'),
      description: F('Description', 'الوصف'),
      url: F('Page URL', 'رابط الصفحة'),
      image: F('Image URL', 'رابط الصورة'),
      site: F('Site name', 'اسم الموقع'),
      type: F('Page type', 'نوع الصفحة'),
      bad: F('Fill in the title, the description and the URL', 'أدخل العنوان والوصف والرابط'),
      tags: F('Tags', 'الوسوم'),
    },
    options: [
      { name: 'description', type: 'text', value: '', label: F('Description', 'الوصف') },
      { name: 'url', type: 'text', value: '', label: F('Page URL', 'رابط الصفحة') },
      { name: 'image', type: 'text', value: '', label: F('Image URL', 'رابط الصورة') },
      { name: 'site', type: 'text', value: '', label: F('Site name', 'اسم الموقع') },
      { name: 'type', type: 'select', value: 'website', label: F('Page type', 'نوع الصفحة'), options: ['website', 'article', 'product', 'profile'].map((v) => ({ value: v, label: v })) },
    ],
    run(text, o, ctx) {
      const title = String(text).trim();
      const desc = String(o.description || '').trim();
      const url = String(o.url || '').trim();
      if (!title || !desc || !url) throw new Error(ctx.s('bad'));
      const esc = (s) => String(s).replace(/"/g, '&quot;');
      const lines = [
        `<meta property="og:type" content="${o.type || 'website'}">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(desc)}">`,
        `<meta property="og:url" content="${esc(url)}">`,
      ];
      if (String(o.image || '').trim()) lines.push(`<meta property="og:image" content="${esc(o.image)}">`);
      if (String(o.site || '').trim()) lines.push(`<meta property="og:site_name" content="${esc(o.site)}">`);
      return out(lines.join('\n'), ctx.s('tags', { n: lines.length }), { name: 'og-tags.html', kv: [[ctx.s('tags'), String(lines.length)]] });
    },
  }),

  'twitter-tags': textTool({
    input: { rows: 2, placeholder: 'How to choose a water filter' },
    strings: {
      label: F('Page title', 'عنوان الصفحة'),
      description: F('Description', 'الوصف'),
      image: F('Image URL', 'رابط الصورة'),
      site: F('Site @handle', 'حساب الموقع'),
      author: F('Author @handle', 'حساب الكاتب'),
      card: F('Card type', 'نوع البطاقة'),
      summary: F('Summary', 'ملخص'),
      large: F('Large image', 'صورة كبيرة'),
      bad: F('Fill in the title and the description', 'أدخل العنوان والوصف'),
      tags: F('Tags', 'الوسوم'),
    },
    options: [
      { name: 'description', type: 'text', value: '', label: F('Description', 'الوصف') },
      { name: 'image', type: 'text', value: '', label: F('Image URL', 'رابط الصورة') },
      { name: 'site', type: 'text', value: '', label: F('Site @handle', 'حساب الموقع') },
      { name: 'author', type: 'text', value: '', label: F('Author @handle', 'حساب الكاتب') },
      { name: 'card', type: 'select', value: 'summary_large_image', label: F('Card type', 'نوع البطاقة'), options: [{ value: 'summary', label: F('Summary', 'ملخص') }, { value: 'summary_large_image', label: F('Large image', 'صورة كبيرة') }] },
    ],
    run(text, o, ctx) {
      const title = String(text).trim();
      const desc = String(o.description || '').trim();
      if (!title || !desc) throw new Error(ctx.s('bad'));
      const esc = (s) => String(s).replace(/"/g, '&quot;');
      const lines = [
        `<meta name="twitter:card" content="${o.card || 'summary_large_image'}">`,
        `<meta name="twitter:title" content="${esc(title)}">`,
        `<meta name="twitter:description" content="${esc(desc)}">`,
      ];
      if (String(o.image || '').trim()) lines.push(`<meta name="twitter:image" content="${esc(o.image)}">`);
      if (String(o.site || '').trim()) lines.push(`<meta name="twitter:site" content="${esc(o.site)}">`);
      if (String(o.author || '').trim()) lines.push(`<meta name="twitter:creator" content="${esc(o.author)}">`);
      return out(lines.join('\n'), ctx.s('tags', { n: lines.length }), { name: 'twitter-tags.html', kv: [[ctx.s('tags'), String(lines.length)]] });
    },
  }),

  'nginx-redirects': textTool({
    input: { rows: 8, placeholder: '/old /new\n/docs https://example.com/guides' },
    strings: {
      label: F('One redirect per line: from and to', 'إعادة توجيه في كل سطر: من وإلى'),
      permanent: F('Permanent (301)', 'دائم (301)'),
      temporary: F('Temporary (302)', 'مؤقت (302)'),
      count: F('Rules', 'القواعد'),
      bad: F('Each line needs a from path and a to target', 'كل سطر يحتاج مساراً قديماً وهدفاً جديداً'),
      empty: F('No redirect lines found', 'لم أجد أسطر إعادة توجيه'),
      note: F('Paste inside your server block', 'الصقها داخل بلوك الخادم'),
    },
    options: [{ name: 'status', type: 'select', value: 'permanent', label: F('Status', 'الحالة'), options: [{ value: 'permanent', label: F('Permanent (301)', 'دائم (301)') }, { value: 'temporary', label: F('Temporary (302)', 'مؤقت (302)') }] }],
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const lines = rows.map((line) => {
        const parts = line.split(/\s+/);
        if (parts.length !== 2 || !parts[0].startsWith('/')) throw new Error(ctx.s('bad'));
        const code = o.status === 'temporary' ? '302' : '301';
        return `location = ${parts[0]} { return ${code} ${parts[1]}; }`;
      });
      if (!rows.length) throw new Error(ctx.s('empty'));
      return out(lines.join('\n'), ctx.s('note'), { name: 'redirects.conf', kv: [[ctx.s('count'), String(rows.length)]] });
    },
  }),

  'security-headers': textTool({
    input: { rows: 2, placeholder: 'https://cdn.example.com' },
    strings: {
      label: F('Extra allowed hosts (optional)', 'مضيفون إضافيون (اختياري)'),
      hsts: F('Add HSTS (two years)', 'أضف HSTS (سنتان)'),
      preload: F('Include the HSTS preload list', 'أضف قائمة preload لـ HSTS'),
      frames: F('Allow the site in frames', 'اسمح بعرض الموقع في إطارات'),
      permissions: F('Turn off camera, microphone and location', 'أوقف الكاميرا والميكروفون والموقع'),
      header: F('Headers', 'الترويسات'),
    },
    options: [
      { name: 'hsts', type: 'checkbox', value: true, label: F('Add HSTS (two years)', 'أضف HSTS (سنتان)') },
      { name: 'preload', type: 'checkbox', value: false, label: F('Include the HSTS preload list', 'أضف قائمة preload لـ HSTS') },
      { name: 'frames', type: 'checkbox', value: false, label: F('Allow the site in frames', 'اسمح بعرض الموقع في إطارات') },
      { name: 'permissions', type: 'checkbox', value: true, label: F('Turn off camera, microphone and location', 'أوقف الكاميرا والميكروفون والموقع') },
    ],
    run(text, o, ctx) {
      const lines = [];
      if (o.hsts !== false) lines.push(`Strict-Transport-Security: max-age=63072000${o.preload ? '; includeSubDomains; preload' : '; includeSubDomains'}`);
      lines.push('X-Content-Type-Options: nosniff');
      lines.push('Referrer-Policy: strict-origin-when-cross-origin');
      lines.push(o.frames ? 'X-Frame-Options: SAMEORIGIN' : 'X-Frame-Options: DENY');
      lines.push('Cross-Origin-Opener-Policy: same-origin');
      if (o.permissions !== false) lines.push('Permissions-Policy: camera=(), microphone=(), geolocation=()');
      return out(lines.join('\n'), ctx.s('header'), { name: 'headers.txt', kv: [[ctx.s('header'), String(lines.length)]] });
    },
  }),

  'web-manifest': textTool({
    input: { rows: 2, placeholder: 'Toolhive' },
    strings: {
      label: F('App name', 'اسم التطبيق'),
      short: F('Short name (12 characters or fewer)', 'اسم قصير (12 حرفاً أو أقل)'),
      colour: F('Theme colour', 'لون الواجهة'),
      background: F('Background colour', 'لون الخلفية'),
      display: F('Display mode', 'وضع العرض'),
      standalone: F('Standalone (app window)', 'تطبيق مستقل'),
      browser: F('Browser tab', 'تبويب المتصفح'),
      bad: F('Fill in the app name', 'أدخل اسم التطبيق'),
      keys: F('Keys', 'المفاتيح'),
    },
    options: [
      { name: 'short', type: 'text', value: '', label: F('Short name', 'اسم قصير') },
      { name: 'colour', type: 'color', value: '#0f766e', label: F('Theme colour', 'لون الواجهة') },
      { name: 'background', type: 'color', value: '#ffffff', label: F('Background colour', 'لون الخلفية') },
      { name: 'display', type: 'select', value: 'standalone', label: F('Display mode', 'وضع العرض'), options: [{ value: 'standalone', label: F('Standalone (app window)', 'تطبيق مستقل') }, { value: 'browser', label: F('Browser tab', 'تبويب المتصفح') }] },
    ],
    run(text, o, ctx) {
      const name = String(text).trim();
      if (!name) throw new Error(ctx.s('bad'));
      const manifest = {
        name,
        short_name: String(o.short || name).slice(0, 12),
        start_url: '/',
        display: o.display || 'standalone',
        background_color: String(o.background || '#ffffff'),
        theme_color: String(o.colour || '#0f766e'),
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      };
      return out(JSON.stringify(manifest, null, 2), ctx.s('keys', { n: Object.keys(manifest).length }), {
        name: 'site.webmanifest', kv: [[ctx.s('keys'), String(Object.keys(manifest).length)]],
      });
    },
  }),
};

export default tools;
