/* app.js — site shell: theme, nav, search. No dependencies. */
const D = document;
const PREFIX = window.__PREFIX__ || '';
const BASE = window.__BASE__ || '';
const LANG = window.__LANG__ || 'en';
const $ = (s, r = D) => r.querySelector(s);
const $$ = (s, r = D) => [...r.querySelectorAll(s)];

/* ---------------------------------------------------------------- theme */
const THEME_KEY = 'toolhive:theme';
function applyTheme(t) {
  D.documentElement.dataset.theme = t;
  const btn = $('[data-theme-toggle]');
  if (btn) {
    const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    btn.setAttribute('aria-label', dark ? btn.dataset.labelLight : btn.dataset.labelDark);
    btn.dataset.state = dark ? 'dark' : 'light';
  }
}
(function initTheme() {
  let t = 'auto';
  try { t = localStorage.getItem(THEME_KEY) || 'auto'; } catch {}
  applyTheme(t);
})();
D.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-theme-toggle]');
  if (!btn) return;
  const cur = D.documentElement.dataset.theme || 'auto';
  const isDark = cur === 'dark' || (cur === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const next = isDark ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, next); } catch {}
  applyTheme(next);
});

/* ------------------------------------------------------------------ nav */
const navBtn = $('[data-nav-toggle]');
if (navBtn) {
  navBtn.addEventListener('click', () => {
    const open = D.body.classList.toggle('nav-open');
    navBtn.setAttribute('aria-expanded', String(open));
  });
  D.addEventListener('click', (e) => {
    if (!e.target.closest('.site-nav') && !e.target.closest('[data-nav-toggle]')) {
      D.body.classList.remove('nav-open');
      navBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

/* --------------------------------------------------------------- search */
let searchIndex = null;
function getIndex() {
  // Share one request between the first keystrokes, and let a failed load be
  // retried on the next search instead of caching the failure.
  if (!searchIndex) {
    searchIndex = fetch(`${BASE}/data/search-index.json`, { cache: 'force-cache' })
      .then((res) => {
        if (!res.ok) throw new Error('search index unavailable');
        return res.json();
      })
      .catch((err) => { searchIndex = null; throw err; });
  }
  return searchIndex;
}

/* Arabic-aware normalisation: diacritics, tatweel and the interchangeable
   letter forms (alef, ta marbuta, ya/alef maqsura, waw/hamza) all fold to one
   form, so "\u0625\u062d\u0635\u0627\u0626\u064a\u0627\u062a" and the plain spelling find the same tools. */
export function norm(s) {
  return String(s == null ? '' : s)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/[\u0649\u064A]/g, '\u064A')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/[\u200c\u200d\u200e\u200f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function score(tool, q) {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const other = LANG === 'ar' ? 'en' : 'ar';
  const title = norm(tool.t[LANG]);
  const titleOther = norm(tool.t[other]);
  const kw = norm((tool.k[LANG] || []).concat(tool.k[other] || []).join(' '));
  const desc = norm(tool.d[LANG]);
  let total = 0;
  for (const term of terms) {
    let s = 0;
    if (title === term) s += 100;
    else if (title.startsWith(term)) s += 60;
    else if (title.includes(term)) s += 40;
    else if (titleOther.includes(term)) s += 30;
    if (kw.split(' ').some((w) => w === term)) s += 25;
    else if (kw.includes(term)) s += 15;
    if (desc.includes(term)) s += 8;
    if (norm(tool.id).includes(term)) s += 12;
    if (!s) return 0;
    total += s;
  }
  return total;
}

function card(tool, catName) {
  const a = D.createElement('a');
  a.className = 'tool-card';
  a.href = `${BASE}${PREFIX}/tools/${tool.slug}/`;
  a.innerHTML = `<span class="tool-card-top"><span class="tool-dot" style="--dot:${esc(tool.c)}"></span><span class="tool-cat">${esc(catName)}</span></span>
    <span class="tool-card-title">${esc(tool.t[LANG])}</span>
    <span class="tool-card-desc">${esc(tool.d[LANG])}</span>`;
  return a;
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

const searchInput = $('[data-search-input]');
const searchOut = $('[data-search-results]');
if (searchInput && searchOut) {
  const countEl = $('[data-search-count]');
  let seq = 0;
  const run = async () => {
    const q = searchInput.value.trim();
    const mine = ++seq;
    let idx;
    try {
      idx = await getIndex();
    } catch {
      if (countEl) countEl.textContent = LANG === 'ar' ? 'تعذّر تحميل فهرس البحث' : 'Search is unavailable right now';
      return;
    }
    if (mine !== seq) return; // a newer search has started
    const cats = Object.fromEntries(idx.categories.map((c) => [c.id, c.name[LANG]]));
    let list = idx.tools;
    if (q) {
      list = list.map((t) => ({ t, s: score(t, q) })).filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s || a.t.t[LANG].localeCompare(b.t.t[LANG], LANG)).map((x) => x.t);
    }
    searchOut.textContent = '';
    const shown = q ? list.slice(0, 60) : list;
    for (const t of shown) searchOut.append(card(t, cats[t.cat] || t.cat));
    if (countEl) {
      const n = list.length;
      const word = n === 1 ? (LANG === 'ar' ? 'أداة واحدة' : 'tool') : (LANG === 'ar' ? 'أداة' : 'tools');
      countEl.textContent = q ? `${n} ${word}` : '';
    }
    const empty = $('[data-search-empty]');
    if (empty) empty.hidden = !(q && list.length === 0);
    const browse = $('[data-search-browse]');
    if (browse) browse.hidden = !!q;
  };
  const params = new URLSearchParams(location.search);
  if (params.get('q')) searchInput.value = params.get('q');
  searchInput.addEventListener('input', () => {
    clearTimeout(searchInput._t);
    searchInput._t = setTimeout(run, 120);
  });
  $('[data-search-form]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    history.replaceState(null, '', q ? `?q=${encodeURIComponent(q)}` : location.pathname);
    run();
  });
  run();
}

/* category filter on category pages */
const filterInput = $('[data-filter-input]');
if (filterInput) {
  const cards = $$('[data-cat-tool]').map((el) => ({ el, text: norm(el.dataset.search || el.textContent) }));
  filterInput.addEventListener('input', () => {
    // Same Arabic-aware folding as the site search, so hamza and diacritic
    // variants match here too.
    const terms = norm(filterInput.value).split(' ').filter(Boolean);
    let n = 0;
    for (const { el: c, text } of cards) {
      const hit = terms.every((term) => text.includes(term));
      c.hidden = !hit;
      if (hit) n++;
    }
    const out = $('[data-filter-count]');
    if (out) out.textContent = String(n);
  });
}

/* ------------------------------------------------------------ offline */
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.__TEST__) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${BASE}${PREFIX}/sw.js`, { scope: `${BASE}${PREFIX}/` }).catch(() => {});
  });
}

/* keyboard: "/" focuses search */
D.addEventListener('keydown', (e) => {
  if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) {
    const inp = $('[data-search-input]');
    if (inp) { e.preventDefault(); inp.focus(); }
  }
});
