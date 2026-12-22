#!/usr/bin/env node
/* build.mjs — generates the static site from data/registry.mjs.
 *
 *   node scripts/build.mjs            write every page
 *   node scripts/build.mjs --report   print live/planned counts and stop
 *
 * No dependencies. Every page is plain HTML written to disk, so the result can
 * be served by any static host (or opened through `npm start`).
 */
import { mkdir, writeFile, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tools, allTools, meta } from '../data/registry.mjs';
import { categories } from '../data/categories.mjs';
import { dict, languages, t } from '../data/i18n.mjs';
import { brand } from '../data/brand.config.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = `https://${brand.domain}`;
/* Base path: '/' for a domain root, '/repo/' for a GitHub project page.
   Override without touching the config: BRAND_BASE=/repo/ node scripts/build.mjs */
const BASE = (() => {
  const raw = process.env.BRAND_BASE || brand.base || '/';
  const clean = raw.replace(/^\/+|\/+$/g, '');
  return clean ? `/${clean}/` : '/';
})();
const ROOTP = BASE === '/' ? '' : BASE.slice(0, -1);
const A = (p) => `${ROOTP}/${String(p).replace(/^\//, '')}`;
const report = process.argv.includes('--report');

const hasImpl = (x) => existsSync(join(ROOT, x.impl));
// --all publishes every catalogue entry that has an implementation; the default
// publishes only the ids in data/live.json, i.e. the ones whose check passed.
const source = process.argv.includes('--all') ? allTools : tools;
const live = source.filter((x) => !x.wip && hasImpl(x));
const planned = source.filter((x) => x.wip || !hasImpl(x));

if (report) {
  const byCat = categories.map((c) => {
    const all = tools.filter((x) => x.category === c.id);
    return `  ${c.id.padEnd(12)} ${String(all.filter((x) => !x.wip).length).padStart(3)} live  ${String(all.filter((x) => x.wip).length).padStart(3)} planned`;
  });
  console.log(`${brand.name}: ${live.length} live tools, ${planned.length} planned, ${categories.length} categories`);
  console.log(byCat.join('\n'));
  process.exit(0);
}

/* ------------------------------------------------------------- helpers */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const langDir = (code) => (languages.find((l) => l.code === code) || languages[0]).dir;
const other = (code) => languages.find((l) => l.code !== code).code;
const prefixOf = (code) => (code === 'en' ? '' : `/${code}`);
const urlFor = (code, path) => `${ROOTP}${prefixOf(code)}${path}`;
const catOf = (id) => categories.find((c) => c.id === id);
const HOWTO = {
  file: {
    en: ['Choose your file. It is opened by your browser, not uploaded.', 'Press the button, then download the result.'],
    ar: ['اختر ملفك. يفتحه متصفحك ولا يُرفع إلى أي مكان.', 'اضغط الزر ثم نزّل النتيجة.'],
  },
  text: {
    en: ['Type or paste your text into the box.', 'Press the button and copy or download the result.'],
    ar: ['اكتب النص أو الصقه في المربع.', 'اضغط الزر ثم انسخ النتيجة أو نزّلها.'],
  },
  image: {
    en: ['Choose your image. It is opened by your browser, not uploaded.', 'Press the button, then download or save the result.'],
    ar: ['اختر صورتك. يفتحها متصفحك ولا تُرفع إلى أي مكان.', 'اضغط الزر ثم نزّل النتيجة أو احفظها.'],
  },
  none: {
    en: ['Set the options you need.', 'Press the button and copy or download the result.'],
    ar: ['اضبط الخيارات التي تحتاجها.', 'اضغط الزر ثم انسخ النتيجة أو نزّلها.'],
  },
};
const howto = (x, code) => (x.howto && x.howto[code]) || HOWTO[x.input || 'none'][code];
const countIn = (catId, code) => live.filter((x) => x.category === catId).length;

const ICONS = {
  doc: '<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v4h4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  text: '<path d="M4 6h16M4 12h12M4 18h8"/>',
  code: '<path d="m9 8-4 4 4 4m6-8 4 4-4 4"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18-3-3.5-3-14.5 0-18z"/>',
  spark: '<path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  colour: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18 4.5 4.5 0 0 1 0-9 4.5 4.5 0 0 0 0-9z"/>',
  dates: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 11h18"/>',
  maths: '<path d="M5 7h6M8 4v6M5 17l3 3 3-3M15 8h4M15 16h4"/>',
  data: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  tool: '<path d="M14.7 6.3a4 4 0 1 0 5 5L21 21H3l8.7-8.7Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
};
const svg = (name, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.tool}</svg>`;

/* Structured data for search engines. `<` is escaped so a title can never
   close the script element. */
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const APP_CATEGORY = { developer: 'DeveloperApplication', image: 'MultimediaApplication', pdf: 'BusinessApplication', data: 'DeveloperApplication' };
function toolLd(x, c, code) {
  const url = ORIGIN + urlFor(code, `/tools/${x.slug}/`);
  return jsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: x.title[code],
        description: x.description[code],
        url,
        inLanguage: code,
        applicationCategory: APP_CATEGORY[x.category] || 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t(code, 'nav.home'), item: ORIGIN + urlFor(code, '/') },
          { '@type': 'ListItem', position: 2, name: c.name[code], item: ORIGIN + urlFor(code, `/category/${c.slug}/`) },
          { '@type': 'ListItem', position: 3, name: x.title[code], item: url },
        ],
      },
    ],
  });
}
const siteLd = (code) => jsonLd({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: brand.name,
  url: ORIGIN + urlFor(code, '/'),
  inLanguage: code,
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${ORIGIN}${urlFor(code, '/search/')}?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
});

/* --------------------------------------------------------------- shell */
function page({ code, path, title, description, body, head = '', bodyClass = '', toolId, script = '' }) {
  const dir = langDir(code);
  const alt = other(code);
  const canonical = ORIGIN + urlFor(code, path);
  const altHref = ORIGIN + urlFor(alt, path);
  const L = (k, v) => t(code, k, v);
  const nav = [
    ['/', L('nav.home')],
    ['/tools/', L('nav.tools')],
    ['/about/', L('nav.about')],
    ['/privacy/', L('nav.privacy')],
  ];
  const navHtml = nav.map(([p, label]) => {
    const href = urlFor(code, p);
    const cur = (p === '/' ? path === '/' : path === p) ? ' aria-current="page"' : '';
    return `<a href="${href}"${cur}>${esc(label)}</a>`;
  }).join('');
  return `<!doctype html>
<html lang="${code}" dir="${dir}" data-theme="auto" data-base="${BASE}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="en" href="${code === 'en' ? canonical : altHref}">
<link rel="alternate" hreflang="ar" href="${code === 'ar' ? canonical : altHref}">
<link rel="alternate" hreflang="x-default" href="${ORIGIN + urlFor('en', path)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:site_name" content="${esc(brand.name)}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="${brand.themeColor}">
<link rel="icon" href="${A('/assets/icon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${A('/assets/icon-180.png')}">
<link rel="manifest" href="${A('/manifest.webmanifest')}">
<link rel="stylesheet" href="${A('/assets/css/site.css')}">
<script>try{var th=localStorage.getItem('toolhive:theme')||'auto';document.documentElement.dataset.theme=th}catch(e){}</script>
${head}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">${esc(L('a11y.skip'))}</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${urlFor(code, '/')}"><span class="brand-mark">${esc(brand.name.slice(0, 1))}</span><span>${esc(brand.name)}</span></a>
    <nav class="site-nav" aria-label="${esc(L('nav.menu'))}">${navHtml}</nav>
    <div class="header-tools">
      <form class="searchbox" action="${urlFor(code, '/search/')}" method="get" role="search">
        <input type="search" name="q" placeholder="${esc(L('search.placeholder'))}" aria-label="${esc(L('search.label'))}">
      </form>
      <a class="lang-btn" href="${altHref}" hreflang="${alt}" title="${esc(L('nav.lang.title'))}">${esc(L('nav.lang'))}</a>
      <button class="icon-btn" type="button" data-theme-toggle data-label-dark="${esc(L('nav.theme.dark'))}" data-label-light="${esc(L('nav.theme.light'))}" aria-label="${esc(L('nav.theme'))}">
        <span class="i-sun">${svg('sun', 18)}</span><span class="i-moon">${svg('moon', 18)}</span>
      </button>
      <button class="icon-btn nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-label="${esc(L('nav.menu'))}">${svg('menu', 18)}</button>
    </div>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-inner">
      <div class="footer-brand">
        <a class="brand" href="${urlFor(code, '/')}"><span class="brand-mark">${esc(brand.name.slice(0, 1))}</span><span>${esc(brand.name)}</span></a>
        <p>${esc(L('footer.tagline'))}</p>
      </div>
      <div>
        <h3>${esc(L('footer.browse'))}</h3>
        <div class="footer-links">
          ${categories.map((c) => `<a href="${urlFor(code, `/category/${c.slug}/`)}">${esc(c.name[code])}</a>`).join('')}
        </div>
      </div>
      <div>
        <h3>${esc(L('footer.about'))}</h3>
        <div class="footer-links">
          <a href="${urlFor(code, '/tools/')}">${esc(L('nav.tools'))}</a>
          <a href="${urlFor(code, '/about/')}">${esc(L('nav.about'))}</a>
          <a href="${urlFor(code, '/privacy/')}">${esc(L('nav.privacy'))}</a>
          <a href="${urlFor(code, '/search/')}">${esc(L('search.title'))}</a>
        </div>
      </div>
      <div>
        <h3>${esc(L('footer.lang'))}</h3>
        <div class="footer-links">
          <a href="${altHref}" hreflang="${alt}">${esc(L('nav.lang'))}</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${new Date().getFullYear()} ${esc(brand.name)}</span>
      <span>${esc(L('footer.rights'))}</span>
    </div>
  </div>
</footer>
<script>window.__LANG__=${JSON.stringify(code)};window.__PREFIX__=${JSON.stringify(prefixOf(code))};window.__BASE__=${JSON.stringify(ROOTP)};${toolId ? `window.__TOOL_MAP__={${JSON.stringify(toolId)}:${JSON.stringify(A(meta(toolId).impl || `tools/${toolId}.mjs`))}};` : ''}</script>
<script type="module" src="${A('/assets/js/app.js')}"></script>
${script}
</body>
</html>
`;
}

/* -------------------------------------------------------------- pieces */
const catIcon = (c) => `<span class="cat-ico" style="--c:${brand.categoryColors[c.id] || 'var(--accent)'}">${svg(c.icon, 19)}</span>`;

function catCard(c, code) {
  return `<a class="cat-card" href="${urlFor(code, `/category/${c.slug}/`)}">
    <span class="cat-card-top">${catIcon(c)}<h3>${esc(c.name[code])}</h3><span class="cat-count">${countIn(c.id, code)} ${esc(t(code, 'home.cat.tools'))}</span></span>
    <p>${esc(c.blurb[code])}</p>
  </a>`;
}

function toolCard(x, code) {
  const c = catOf(x.category);
  return `<a class="tool-card" href="${urlFor(code, `/tools/${x.slug}/`)}" data-cat-tool data-search="${esc((x.title[code] + ' ' + x.keywords[code]).toLowerCase())}">
    <span class="tool-card-top"><span class="tool-dot" style="--dot:${brand.categoryColors[x.category]}"></span><span class="tool-cat">${esc(c ? c.name[code] : x.category)}</span></span>
    <span class="tool-card-title">${esc(x.title[code])}</span>
    <span class="tool-card-desc">${esc(x.description[code])}</span>
  </a>`;
}

const popular = ['pdf-merge', 'image-compress', 'json-format', 'qr-code', 'password-generate', 'text-diff', 'image-resize', 'pdf-to-images'];
{
  const missing = popular.filter((id) => !live.some((x) => x.id === id));
  if (missing.length) throw new Error(`popular tools not in the live catalogue: ${missing.join(', ')}`);
}

/* --------------------------------------------------------------- pages */
async function writePage(rel, html) {
  const relPath = rel.startsWith(BASE) ? rel.slice(BASE.length - 1) : rel;
  const file = join(ROOT, relPath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

const pages = [];

/* home */
for (const l of languages) {
  const code = l.code;
  const body = `<div class="wrap">
  <section class="hero">
    <h1>${esc(t(code, 'home.hero.title'))}</h1>
    <p>${esc(t(code, 'home.hero.sub'))}</p>
    <form class="hero-search" action="${urlFor(code, '/search/')}" method="get" role="search">
      <input type="search" name="q" placeholder="${esc(t(code, 'home.search.placeholder'))}" aria-label="${esc(t(code, 'search.label'))}">
      <button class="btn btn-primary" type="submit">${esc(t(code, 'search.label'))}</button>
    </form>
    <div class="badges">
      <span class="badge">${esc(t(code, 'tool.ondevice'))}</span>
      <span class="badge neutral">${esc(t(code, 'tool.noupload'))}</span>
      <span class="badge neutral">${esc(t(code, 'tool.offline'))}</span>
      <span class="badge neutral">${live.length} ${esc(t(code, 'home.cat.tools'))}</span>
    </div>
  </section>
  <section class="demo" data-demo hidden aria-labelledby="demo-line">
    <p class="demo-line" id="demo-line">${esc(t(code, 'home.demo.line'))}</p>
    <div class="demo-row">
      <label class="demo-drop">
        <input type="file" accept="image/*" data-demo-input>
        <span>${esc(t(code, 'home.demo.drop'))}</span>
      </label>
      <div class="demo-out" data-demo-out hidden>
        <img data-demo-img alt="" width="160" height="120">
        <p class="demo-stat" data-demo-stat data-template="${esc(t(code, 'home.demo.stat'))}"></p>
      </div>
    </div>
  </section>
  <section class="section" data-mytools hidden>
    <div class="section-head"><h2>${esc(t(code, 'home.mine'))}</h2></div>
    <div class="tool-grid-list" data-mytools-list></div>
  </section>
  <section class="section" id="categories">
    <div class="section-head"><h2>${esc(t(code, 'home.categories'))}</h2><a href="${urlFor(code, '/tools/')}">${esc(t(code, 'nav.tools'))} →</a></div>
    <div class="cat-grid">${categories.filter((c) => countIn(c.id, code) > 0).map((c) => catCard(c, code)).join('')}</div>
  </section>
  <section class="section">
    <div class="section-head"><h2>${esc(t(code, 'home.popular'))}</h2></div>
    <div class="tool-grid-list">${popular.map((id) => live.find((x) => x.id === id)).filter(Boolean).map((x) => toolCard(x, code)).join('')}</div>
  </section>
  <section class="section">
    <div class="section-head"><h2>${esc(t(code, 'home.why.title'))}</h2></div>
    <p class="muted" style="max-width:64ch;margin-block-end:16px">${esc(t(code, 'home.why.sub'))}</p>
    <div class="why-grid">
      ${[1, 2, 3, 4].map((i) => `<div class="why"><h3>${esc(t(code, `home.why.${i}.t`))}</h3><p>${esc(t(code, `home.why.${i}.d`))}</p></div>`).join('')}
    </div>
  </section>
</div>`;
  pages.push([urlFor(code, '/index.html'), page({
    code, path: '/', title: `${brand.name} — ${brand.tagline[code]}`,
    description: brand.description[code], body, head: siteLd(code),
    script: `<script type="module" src="${A('/assets/js/demo.js')}"></script>`,
  })]);
}

/* all tools */
for (const l of languages) {
  const code = l.code;
  const body = `<div class="wrap">
  <div class="page-head">
    <div class="crumbs"><a href="${urlFor(code, '/')}">${esc(t(code, 'nav.home'))}</a></div>
    <h1>${esc(t(code, 'nav.tools'))}</h1>
    <p class="lede">${esc(t(code, 'home.hero.sub'))}</p>
    <div class="badges"><span class="badge">${live.length} ${esc(t(code, 'home.cat.tools'))}</span>${categories.filter((c) => countIn(c.id, code) > 0).map((c) => `<a class="badge neutral" href="${urlFor(code, `/category/${c.slug}/`)}">${esc(c.name[code])} ${countIn(c.id, code)}</a>`).join('')}</div>
  </div>
  ${categories.map((c) => `<section class="section" id="${c.id}">
    <div class="section-head"><h2>${esc(c.name[code])}</h2><a href="${urlFor(code, `/category/${c.slug}/`)}">${countIn(c.id, code)} ${esc(t(code, 'home.cat.tools'))} →</a></div>
    <div class="tool-grid-list">${live.filter((x) => x.category === c.id).map((x) => toolCard(x, code)).join('')}</div>
  </section>`).join('')}
</div>`;
  pages.push([urlFor(code, '/tools/index.html'), page({
    code, path: '/tools/', title: `${t(code, 'nav.tools')} (${live.length}) — ${brand.name}`,
    description: brand.description[code], body,
  })]);
}

/* categories */
for (const l of languages) {
  for (const c of categories) {
    const code = l.code;
    const items = live.filter((x) => x.category === c.id);
    const body = `<div class="wrap">
  <div class="page-head">
    <div class="crumbs"><a href="${urlFor(code, '/')}">${esc(t(code, 'nav.home'))}</a><span>/</span><a href="${urlFor(code, '/tools/')}">${esc(t(code, 'nav.tools'))}</a><span>/</span>${esc(c.name[code])}</div>
    <h1>${esc(c.name[code])}</h1>
    <p class="lede">${esc(c.blurb[code])}</p>
    <div class="badges"><span class="badge">${items.length} ${esc(t(code, 'home.cat.tools'))}</span><span class="badge neutral">${esc(t(code, 'tool.ondevice'))}</span></div>
  </div>
  <div class="section">
    <div class="field" style="max-width:340px;margin-block-end:18px">
      <input class="input" type="search" data-filter-input placeholder="${esc(t(code, 'search.placeholder'))}" aria-label="${esc(t(code, 'search.label'))}">
    </div>
    <div class="tool-grid-list">${items.map((x) => toolCard(x, code)).join('')}</div>
  </div>
</div>`;
    pages.push([urlFor(code, `/category/${c.slug}/index.html`), page({
      code, path: `/category/${c.slug}/`,
      title: `${c.name[code]} (${items.length}) — ${brand.name}`,
      description: c.blurb[code], body,
    })]);
  }
}

/* tool pages */
for (const l of languages) {
  for (const x of live) {
    const code = l.code;
    const c = catOf(x.category);
    const related = live.filter((y) => y.category === x.category && y.id !== x.id).slice(0, 5);
    const body = `<div class="wrap">
  <div class="page-head">
    <div class="crumbs"><a href="${urlFor(code, '/')}">${esc(t(code, 'nav.home'))}</a><span>/</span><a href="${urlFor(code, `/category/${c.slug}/`)}">${esc(c.name[code])}</a><span>/</span>${esc(x.title[code])}</div>
    <div class="title-row">
      <h1>${esc(x.title[code])}</h1>
      <button class="fav-btn" type="button" data-fav="${x.id}" aria-pressed="false" hidden data-label-off="${esc(t(code, 'tool.fav.add'))}" data-label-on="${esc(t(code, 'tool.fav.remove'))}" aria-label="${esc(t(code, 'tool.fav.add'))}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg><span data-fav-text>${esc(t(code, 'tool.fav.add'))}</span></button>
    </div>
    <p class="lede">${esc(x.description[code])}</p>
    <div class="badges">
      <span class="badge">${esc(t(code, 'tool.ondevice'))}</span>
      <span class="badge neutral">${esc(t(code, 'tool.noupload'))}</span>
      <span class="badge neutral">${esc(t(code, 'tool.free'))}</span>
      <span class="badge neutral">${esc(t(code, `badge.${x.input || 'none'}`))}</span>
    </div>
  </div>
  <div class="tool" data-tool="${x.id}">
    <p class="muted">${esc(t(code, 'tool.working'))}</p>
  </div>
  <div class="tool-extra">
    <div class="prose">
      <h2>${esc(t(code, 'tool.howto'))}</h2>
      <ol>${howto(x, code).map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      <div class="notice" style="margin-block-start:14px">${esc(t(code, 'home.why.1.d'))}</div>
    </div>
    <div class="prose">
      <h2>${esc(t(code, 'tool.related'))}</h2>
      <div class="related">${related.map((y) => `<a href="${urlFor(code, `/tools/${y.slug}/`)}">${esc(y.title[code])}</a>`).join('')}</div>
    </div>
  </div>
</div>`;
    pages.push([urlFor(code, `/tools/${x.slug}/index.html`), page({
      code, path: `/tools/${x.slug}/`,
      title: `${x.title[code]} — ${brand.name}`,
      description: x.description[code], body, toolId: x.id, head: toolLd(x, c, code),
      script: `<script type="module" src="${A('/assets/js/boot-tool.js')}"></script>`,
    })]);
  }
}

/* search */
for (const l of languages) {
  const code = l.code;
  const body = `<div class="wrap">
  <div class="page-head">
    <div class="crumbs"><a href="${urlFor(code, '/')}">${esc(t(code, 'nav.home'))}</a><span>/</span>${esc(t(code, 'search.title'))}</div>
    <h1>${esc(t(code, 'search.title'))}</h1>
    <form class="hero-search" data-search-form role="search" style="margin-block-start:18px">
      <input type="search" data-search-input placeholder="${esc(t(code, 'search.placeholder'))}" aria-label="${esc(t(code, 'search.label'))}" autofocus>
      <button class="btn btn-primary" type="submit">${esc(t(code, 'search.label'))}</button>
    </form>
    <p class="muted" data-search-count style="margin-block-start:10px"></p>
  </div>
  <div class="section">
    <div class="tool-grid-list" data-search-results></div>
    <div class="empty-state" data-search-empty hidden>
      <p>${esc(t(code, 'search.none'))}</p>
      <p class="muted">${esc(t(code, 'search.none.hint'))}</p>
    </div>
    <div class="empty-state" data-search-browse hidden><a class="btn btn-ghost" href="${urlFor(code, '/tools/')}">${esc(t(code, 'search.browse'))}</a></div>
  </div>
</div>`;
  pages.push([urlFor(code, '/search/index.html'), page({
    code, path: '/search/', title: `${t(code, 'search.title')} — ${brand.name}`,
    description: t(code, 'site.desc'), body,
  })]);
}

/* about + privacy */
const aboutBody = (code) => `<div class="wrap" style="max-width:760px">
  <div class="page-head"><h1>${esc(t(code, 'about.title'))}</h1><p class="lede">${esc(brand.description[code])}</p></div>
  <div class="section prose">
    <h2>${esc(t(code, 'home.why.title'))}</h2>
    <p>${esc(t(code, 'home.why.sub'))}</p>
    <div class="why-grid" style="margin-block:18px">
      ${[1, 2, 3, 4].map((i) => `<div class="why"><h3>${esc(t(code, `home.why.${i}.t`))}</h3><p>${esc(t(code, `home.why.${i}.d`))}</p></div>`).join('')}
    </div>
    <h2 style="margin-block-start:24px">${esc(t(code, 'tool.offline'))}</h2>
    <p>${esc(t(code, 'home.why.3.d'))}</p>
  </div>
</div>`;
const privacyBody = (code) => `<div class="wrap" style="max-width:760px">
  <div class="page-head"><h1>${esc(t(code, 'privacy.title'))}</h1><p class="lede">${esc(t(code, 'footer.tagline'))}</p></div>
  <div class="section prose">
    <h2>${esc(t(code, 'home.why.1.t'))}</h2><p>${esc(t(code, 'home.why.1.d'))}</p>
    <h2 style="margin-block-start:20px">${esc(t(code, 'home.why.4.t'))}</h2><p>${esc(t(code, 'home.why.4.d'))}</p>
    <h2 style="margin-block-start:20px">${esc(t(code, 'home.why.3.t'))}</h2><p>${esc(t(code, 'home.why.3.d'))}</p>
  </div>
</div>`;
for (const l of languages) {
  const code = l.code;
  pages.push([urlFor(code, '/about/index.html'), page({ code, path: '/about/', title: `${t(code, 'about.title')} — ${brand.name}`, description: brand.description[code], body: aboutBody(code) })]);
  pages.push([urlFor(code, '/privacy/index.html'), page({ code, path: '/privacy/', title: `${t(code, 'privacy.title')} — ${brand.name}`, description: t(code, 'footer.tagline'), body: privacyBody(code) })]);
}

/* 404 */
pages.push(['404.html', page({
  code: 'en', path: '/404.html', title: `404 — ${brand.name}`, description: t('en', 'err.404.body'),
  body: `<div class="wrap"><div class="empty-state" style="padding-block:80px">
    <h1>${esc(t('en', 'err.404.title'))}</h1>
    <p class="muted" style="margin-block:10px 20px">${esc(t('en', 'err.404.body'))}</p>
    <a class="btn btn-primary" href="${A('/')}">${esc(t('en', 'err.404.cta'))}</a>
  </div></div>`,
})]);

/* ---------------------------------------------------------------- write */
// Pages are generated, so drop any page left over from a previous build.
async function clean(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await clean(p);
    else if (e.name === 'index.html' || e.name === '404.html') await rm(p, { force: true });
  }
}
for (const d of ['tools', 'category', 'ar', 'search', 'about', 'privacy']) {
  if (existsSync(join(ROOT, d))) await clean(join(ROOT, d));
}
for (const [rel, html] of pages) await writePage(rel, html);

/* search index */
const index = {
  generated: new Date().toISOString().slice(0, 10),
  categories: categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name })),
  tools: live.map((x) => ({
    id: x.id, slug: x.slug, cat: x.category,
    c: brand.categoryColors[x.category] || '#0f766e',
    t: x.title, d: x.description,
    k: Object.fromEntries(Object.entries(x.keywords).map(([k, v]) => [k, String(v).split(',').map((s) => s.trim()).filter(Boolean)])),
  })),
};
await writeFile(join(ROOT, 'data/search-index.json'), JSON.stringify(index));

/* manifest + icons */
await writeFile(join(ROOT, 'manifest.webmanifest'), JSON.stringify({
  name: brand.name, short_name: brand.name, description: brand.description.en,
  start_url: BASE, scope: BASE, display: 'standalone',
  background_color: '#fbfaf8', theme_color: brand.themeColor,
  icons: [
    { src: A('/assets/icon.svg'), sizes: 'any', type: 'image/svg+xml' },
    { src: A('/assets/icon-180.png'), sizes: '180x180', type: 'image/png' },
    { src: A('/assets/icon-512.png'), sizes: '512x512', type: 'image/png' },
  ],
}, null, 2));

/* sitemap + robots */
// Each page lists its other-language twin, so search engines show the right
// language to each visitor. `rel` already starts with "/" (and the base path).
const pagePaths = new Set(pages.map(([rel]) => rel));
const localPath = (rel) => {
  const p = rel.slice(ROOTP.length).replace(/index\.html$/, '');
  for (const l of languages) {
    const pre = prefixOf(l.code);
    if (pre && (p === `${pre}/` || p.startsWith(`${pre}/`))) return { code: l.code, path: p.slice(pre.length) || '/' };
  }
  return { code: 'en', path: p };
};
const urls = pages.filter(([rel]) => rel.endsWith('index.html') && !rel.endsWith('/404/index.html')).map(([rel]) => {
  const { path } = localPath(rel);
  const alts = languages
    .filter((l) => pagePaths.has(urlFor(l.code, `${path}index.html`)))
    .map((l) => `<xhtml:link rel="alternate" hreflang="${l.code}" href="${ORIGIN}${urlFor(l.code, path)}"/>`);
  if (alts.length > 1) alts.push(`<xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${urlFor('en', path)}"/>`);
  return `  <url><loc>${ORIGIN}${rel.replace(/index\.html$/, '')}</loc>${alts.length > 1 ? alts.join('') : ''}</url>`;
});
await writeFile(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
await writeFile(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}${A('/sitemap.xml')}\n`);

/* service worker: precache every page and asset */
const walk = async (dir) => {
  const out = [];
  for (const e of await readdir(join(ROOT, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...await walk(p));
    else out.push(p.replace(/^\.\//, '/'));
  }
  return out;
};
const precache = [
  ...pages.filter(([rel]) => rel.endsWith('.html')).map(([rel]) => rel.replace(/index\.html$/, '')),
  ...(await walk('assets')),
  ...(await walk('tools')),
  '/data/search-index.json',
  '/manifest.webmanifest',
  '/data/registry.mjs',
  '/data/i18n.mjs',
  '/data/brand.config.mjs',
  '/data/categories.mjs',
].map((u) => (u.startsWith(BASE) ? u : A(u))).filter((u) => !u.endsWith('.map') && !u.startsWith('/assets/vendor/pyodide/') && u !== '/assets/sketchplan/engine.zip');
const version = `v${Date.now().toString(36)}`;
await writeFile(join(ROOT, 'sw.js'), `/* generated by scripts/build.mjs — do not edit */
const CACHE = '${brand.name.toLowerCase()}-${version}';
const BASE_404 = '${A('/404.html')}';
const ASSETS = ${JSON.stringify(precache)};
self.addEventListener('install', (e) => {
  // One missing or failing URL must not cost the visitor the whole offline
  // copy (cache.addAll is all-or-nothing), so each URL is cached on its own,
  // a few at a time.
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const queue = ASSETS.slice();
    const worker = async () => {
      for (let url = queue.shift(); url; url = queue.shift()) await cache.add(url).catch(() => {});
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      // Only whole, same-origin 200s: a 206 range reply makes cache.put throw.
      if (res.status === 200 && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const fallback = await cache.match(req.mode === 'navigate' ? BASE_404 : req);
      if (fallback) return fallback;
      throw err;
    }
  })());
});
`);

console.log(`${brand.name}: wrote ${pages.length} pages, ${live.length} live tools (${planned.length} planned), ${precache.length} precached URLs`);
