/* tests/subpath.mjs — the built site served from a sub-directory, as a GitHub project page.
   Build it first: BRAND_BASE=/repo/ node scripts/build.mjs --all */
import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';

const { url, server } = await serve('/tmp/sub');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const p = await b.newPage();
await p.setViewport({ width: 1200, height: 900 });
const bad = [];
p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });

await p.goto(url + '/repo/', { waitUntil: 'networkidle2' });
const home = await p.evaluate(() => ({
  h1: document.querySelector('h1')?.textContent || '',
  cards: document.querySelectorAll('a.tool-card').length,
  firstHref: document.querySelector('a.tool-card')?.getAttribute('href') || '',
  css: getComputedStyle(document.body).fontFamily.slice(0, 20),
}));
console.log('home', JSON.stringify(home));

await p.goto(url + '/repo/tools/json-format/', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 15000 });
const toolUrl = p.url();
await p.evaluate(() => { const el = document.querySelector('[data-input]'); if (el) { el.value = '{"b":1,"a":2}'; el.dispatchEvent(new Event('input', { bubbles: true })); } });
await p.click('[data-run]');
await p.waitForFunction(() => document.querySelector('[data-status]')?.dataset.kind, { timeout: 15000 });
const out = await p.evaluate(() => document.querySelector('[data-output]')?.textContent || '');
console.log('tool', toolUrl, '| output ok:', out.includes('"a": 2'));

// search index fetch is base-aware
await p.goto(url + '/repo/search/', { waitUntil: 'domcontentloaded' });
await p.type('#q, [data-search-input], input[type="search"]', 'json').catch(() => {});
await new Promise((r) => setTimeout(r, 900));
const results = await p.evaluate(() => document.querySelectorAll('[data-search-result], a.tool-card').length);
console.log('search results:', results);

await p.screenshot({ path: '/downloads/shots/subpath.png' });
console.log('failures:', bad.length ? bad.slice(0, 5).join(' | ') : 'none');
await b.close(); server.close();
process.exit(bad.length === 0 && out.includes('"a": 2') ? 0 : 1);
