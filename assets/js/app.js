/* app.js — site shell: theme, nav, search, favourites. No dependencies. */
import { norm, rank } from './search-core.js';
import { FAV_KEY, RECENT_KEY, combined, load, pushRecent, save, toggle } from './mytools.js';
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

export { norm };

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
      list = rank(list, q, LANG);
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

/* ------------------------------------------------- favourites + recent */
// A tool page records itself as recently used and gets a star to keep it;
// the home page shows the visitor's own tools first. Nothing leaves the
// browser: both lists live in localStorage.
const toolHost = $('[data-tool]');
if (toolHost && toolHost.dataset.tool) {
  save(RECENT_KEY, pushRecent(load(RECENT_KEY), toolHost.dataset.tool));
}
const favBtn = $('[data-fav]');
if (favBtn) {
  const id = favBtn.dataset.fav;
  const paint = (on) => {
    favBtn.setAttribute('aria-pressed', String(on));
    favBtn.classList.toggle('is-on', on);
    const label = on ? favBtn.dataset.labelOn : favBtn.dataset.labelOff;
    favBtn.setAttribute('aria-label', label);
    favBtn.title = label;
    const text = $('[data-fav-text]', favBtn);
    if (text) text.textContent = label;
  };
  paint(load(FAV_KEY).includes(id));
  favBtn.hidden = false;
  favBtn.addEventListener('click', () => {
    const next = toggle(load(FAV_KEY), id);
    save(FAV_KEY, next.list);
    paint(next.on);
  });
}
const mine = $('[data-mytools]');
if (mine) {
  const ids = combined(load(FAV_KEY), load(RECENT_KEY));
  if (ids.length) {
    getIndex().then((idx) => {
      const byId = new Map(idx.tools.map((t) => [t.id, t]));
      const cats = Object.fromEntries(idx.categories.map((c) => [c.id, c.name[LANG]]));
      const list = $('[data-mytools-list]', mine);
      const tools = ids.map((id) => byId.get(id)).filter(Boolean);
      if (!list || !tools.length) return;
      list.textContent = '';
      for (const t of tools) list.append(card(t, cats[t.cat] || t.cat));
      mine.hidden = false;
    }).catch(() => {});
  }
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
