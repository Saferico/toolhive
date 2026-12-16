/* boot-tool.js — loads the module for the tool on this page and mounts it. */
import { lang } from './kit.js';
import { dict } from '../../data/i18n.mjs';

const TOOL_MAP = window.__TOOL_MAP__ || {};

function localize(strings) {
  const table = strings || {};
  return (key) => {
    const s = table[lang] || {};
    if (s[key] !== undefined) return s[key];
    const en = table.en || {};
    return en[key] !== undefined ? en[key] : key;
  };
}

const ctx = {
  lang,
  dir: lang === 'ar' ? 'rtl' : 'ltr',
  s: (key, vars) => {
    let s = (dict[lang] || {})[key] ?? dict.en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  },
};

async function boot() {
  const host = document.querySelector('[data-tool]');
  if (!host) return;
  const id = host.dataset.tool;
  const path = TOOL_MAP[id];
  if (!path) {
    const p = document.createElement('p');
    p.className = 'error';
    p.textContent = `Unknown tool: ${id}`;
    host.replaceChildren(p);
    return;
  }
  try {
    const mod = await import(new URL(path, document.baseURI).href);
    const tool = mod.tools ? mod.tools[id] : mod.default;
    if (!tool) throw new Error(`module ${path} does not export ${id}`);
    // Strings may be written either as {en:{...}, ar:{...}} (whole-language
    // table) or as {key:{en,ar}} (per-key). Support both.
    const base = ctx.s;
    ctx.s = (key, vars) => {
      const table = tool.strings || {};
      let str;
      if (table[lang] && typeof table[lang] === 'object' && typeof table[lang][key] === 'string') str = table[lang][key];
      else if (table[key] && typeof table[key] === 'object') str = table[key][lang] ?? table[key].en;
      else if (typeof table[key] === 'string') str = table[key];
      if (str === undefined) str = base(key, vars);
      if (vars && typeof str === 'string') for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v));
      return str;
    };
    host.textContent = '';
    tool.mount(host, ctx);
    document.documentElement.dataset.toolReady = '1';
  } catch (err) {
    host.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'error';
    p.textContent = `${ctx.s('tool.error')}: ${err.message}`;
    host.append(p);
    console.error(err);
  }
}

boot();
