/* tools/web/headers2.mjs — server side strings: redirects, CSP, SPF, DMARC, SRI. */
import { textTool, out, F } from '../_kit.mjs';

export const tools = {
  'htaccess-redirects': textTool({
    input: { rows: 8, placeholder: '/old-page /new-page\n/old-blog/* /blog/$1' },
    strings: {
      label: F('One redirect per line: from and to', 'إعادة توجيه في كل سطر: من وإلى'),
      status: F('Status code', 'رمز الحالة'),
      count: F('Rules', 'القواعد'),
      bad: F('Each line needs a from path and a to path', 'كل سطر يحتاج مساراً قديماً ومساراً جديداً'),
      empty: F('No redirect lines found', 'لم أجد أسطر إعادة توجيه'),
      note: F('Paste into the .htaccess file in your site root, after RewriteEngine On', 'الصقها في ملف .htaccess بجذر موقعك بعد RewriteEngine On'),
    },
    options: [{
      name: 'status', type: 'select', value: '301', label: F('Status code', 'رمز الحالة'),
      options: [{ value: '301', label: F('301 permanent', '301 دائم') }, { value: '302', label: F('302 temporary', '302 مؤقت') }],
    }],
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const lines = ['RewriteEngine On'];
      for (const line of rows) {
        const parts = line.split(/\s+/);
        if (parts.length !== 2 || !parts[0].startsWith('/') || !parts[1].startsWith('/')) throw new Error(ctx.s('bad'));
        const wild = parts[0].includes('*');
        const pattern = wild ? `^${parts[0].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '(.*)')}$` : `^${parts[0].replace(/[.+?^${}()|[\]\\]/g, '\\$&')}$`;
        lines.push(`RewriteRule ${pattern} ${parts[1]} [R=${o.status || '301'},L]`);
      }
      if (!rows.length) throw new Error(ctx.s('empty'));
      return out(`${lines.join('\n')}\n`, ctx.s('note'), {
        name: '.htaccess', kv: [[ctx.s('count'), String(rows.length)]],
      });
    },
  }),

  'csp-builder': textTool({
    input: { rows: 2, placeholder: 'https://cdn.example.com https://api.example.com' },
    strings: {
      label: F('Extra allowed hosts, space separated (optional)', 'مضيفون إضافيون مسموحون، مفصولون بمسافات (اختياري)'),
      inline: F('Allow inline scripts and styles', 'السماح بالسكربتات والأنماط المدمجة'),
      frames: F('Allow embedding in frames', 'السماح بالتضمين في إطارات'),
      google: F('Allow Google Fonts and Analytics', 'السماح بخطوط وتحليلات جوجل'),
      report: F('Report-only header', 'ترويسة إبلاغ فقط'),
      header: F('Content-Security-Policy', 'سياسة أمان المحتوى'),
    },
    options: [
      { name: 'inline', type: 'checkbox', value: false, label: F('Allow inline scripts and styles', 'السماح بالسكربتات والأنماط المدمجة') },
      { name: 'frames', type: 'checkbox', value: false, label: F('Allow embedding in frames', 'السماح بالتضمين في إطارات') },
      { name: 'google', type: 'checkbox', value: false, label: F('Allow Google Fonts and Analytics', 'السماح بخطوط وتحليلات جوجل') },
      { name: 'report', type: 'checkbox', value: false, label: F('Report-only header', 'ترويسة إبلاغ فقط') },
    ],
    run(text, o, ctx) {
      const extra = String(text).split(/\s+/).filter(Boolean).filter((h) => /^https?:\/\/\S+$/.test(h));
      const self = "'self'";
      const script = [self, ...(o.inline ? ["'unsafe-inline'"] : []), ...(o.google ? ['https://www.googletagmanager.com', 'https://www.google-analytics.com'] : []), ...extra];
      const style = [self, ...(o.inline ? ["'unsafe-inline'"] : []), ...(o.google ? ['https://fonts.googleapis.com'] : []), ...extra];
      const directives = [
        `default-src ${self}`,
        `script-src ${script.join(' ')}`,
        `style-src ${style.join(' ')}`,
        `img-src ${[self, 'data:', ...extra].join(' ')}`,
        `font-src ${[self, ...(o.google ? ['https://fonts.gstatic.com'] : []), ...extra].join(' ')}`,
        `connect-src ${[self, ...(o.google ? ['https://www.google-analytics.com'] : []), ...extra].join(' ')}`,
        `frame-ancestors ${o.frames ? "'self'" : "'none'"}`,
        `base-uri ${self}`,
        `form-action ${self}`,
      ];
      const name = o.report ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy';
      const header = `${name}: ${directives.join('; ')}`;
      return out(header, ctx.s('header'), { name: 'csp.txt', kv: [[ctx.s('header'), String(directives.length) + ' directives']] });
    },
  }),

  'spf-check': textTool({
    input: { rows: 4, placeholder: 'v=spf1 include:_spf.google.com include:mailgun.org ~all' },
    strings: {
      label: F('Paste your SPF record', 'الصق سجل SPF'),
      lookups: F('DNS lookups', 'استعلامات DNS'),
      all: F('The all rule', 'قاعدة all'),
      mechanisms: F('Mechanisms', 'الآليات'),
      warn: F('Over the ten lookup limit: some receivers will ignore this record', 'تجاوزت حد العشرة استعلامات: بعض المستقبلين سيتجاهلون هذا السجل'),
      ok: F('Within the ten lookup limit', 'داخل حد العشرة استعلامات'),
      bad: F('That does not start with v=spf1', 'هذا لا يبدأ بـ v=spf1'),
    },
    run(text, o, ctx) {
      const src = String(text).trim();
      if (!/^v=spf1\b/.test(src)) throw new Error(ctx.s('bad'));
      const parts = src.split(/\s+/).slice(1);
      const counted = parts.filter((p) => /^(include:|a|a:|mx|mx:|ptr|exists:|redirect=)/i.test(p));
      const allRule = parts.find((p) => /^[-~+?]?all$/i.test(p)) || 'none';
      const lookups = counted.length;
      return out(`${ctx.s('lookups')}: ${lookups}`, lookups > 10 ? ctx.s('warn') : ctx.s('ok'), {
        name: 'spf.txt',
        kv: [[ctx.s('lookups'), String(lookups)], [ctx.s('all'), allRule], [ctx.s('mechanisms'), parts.join(', ')]],
      });
    },
  }),

  'dmarc-builder': textTool({
    input: { rows: 2, placeholder: 'example.com' },
    strings: {
      label: F('Your domain', 'نطاقك'),
      policy: F('Policy', 'السياسة'),
      none: F('none (watch only)', 'none (مراقبة فقط)'),
      quarantine: F('quarantine', 'quarantine (حجر)'),
      reject: F('reject', 'reject (رفض)'),
      rua: F('Send reports to', 'إرسال التقارير إلى'),
      pct: F('Percent of mail covered', 'نسبة الرسائل المشمولة'),
      record: F('DMARC record', 'سجل DMARC'),
      bad: F('Use a domain like example.com', 'استخدم نطاقاً مثل example.com'),
    },
    options: [
      {
        name: 'policy', type: 'select', value: 'none', label: F('Policy', 'السياسة'),
        options: [{ value: 'none', label: F('none (watch only)', 'none (مراقبة فقط)') }, { value: 'quarantine', label: F('quarantine', 'quarantine (حجر)') }, { value: 'reject', label: F('reject', 'reject (رفض)') }],
      },
      { name: 'rua', type: 'text', value: '', label: F('Send reports to', 'إرسال التقارير إلى') },
      { name: 'pct', type: 'number', value: '100', label: F('Percent of mail covered', 'نسبة الرسائل المشمولة') },
    ],
    run(text, o, ctx) {
      const domain = String(text).trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) throw new Error(ctx.s('bad'));
      const bits = ['v=DMARC1', `p=${o.policy || 'none'}`];
      if (String(o.rua || '').trim()) bits.push(`rua=mailto:${String(o.rua).trim()}`);
      const pct = Number(o.pct ?? 100);
      if (Number.isFinite(pct) && pct < 100) bits.push(`pct=${Math.max(0, Math.round(pct))}`);
      bits.push('fo=1');
      const record = `_dmarc.${domain} TXT "${bits.join('; ')}"`;
      return out(record, ctx.s('record'), { name: 'dmarc.txt' });
    },
  }),

  'sri-hash': textTool({
    input: { rows: 6, placeholder: 'Paste the contents of the script or stylesheet' },
    strings: {
      label: F('Paste the file contents', 'الصق محتوى الملف'),
      tag: F('Script tag', 'وسم السكربت'),
      link: F('Stylesheet tag', 'وسم النمط'),
      sha384: F('SHA-384', 'SHA-384'),
      empty: F('Paste the file contents first', 'الصق محتوى الملف أولاً'),
    },
    options: [{ name: 'kind', type: 'select', value: 'script', label: F('Tag to build', 'الوسم المطلوب'), options: [{ value: 'script', label: F('Script tag', 'وسم السكربت') }, { value: 'style', label: F('Stylesheet tag', 'وسم النمط') }] }],
    async run(text, o, ctx) {
      if (!String(text).length) throw new Error(ctx.s('empty'));
      const bytes = new TextEncoder().encode(String(text));
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-384', bytes));
      const b64 = btoa(String.fromCharCode(...digest));
      const integrity = `sha384-${b64}`;
      const tag = o.kind === 'style'
        ? `<link rel="stylesheet" href="style.css" integrity="${integrity}" crossorigin="anonymous">`
        : `<script src="app.js" integrity="${integrity}" crossorigin="anonymous"></script>`;
      return out(tag, ctx.s('sha384'), { name: 'integrity.html', kv: [[ctx.s('sha384'), integrity]] });
    },
  }),
};

export default tools;
