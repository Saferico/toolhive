import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';
const { url, server } = await serve(process.cwd());
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const p = await b.newPage();
p.on('console', (m) => console.log('[c]', m.text().slice(0, 200)));
p.on('pageerror', (e) => console.log('[err]', String(e).slice(0, 300)));
p.on('requestfailed', (r) => console.log('[fail]', r.url().slice(-50)));
p.on('response', (r) => { if (r.status() >= 400) console.log('[http]', r.status(), r.url().slice(-50)); });
await p.goto(url + '/ar/search/', { waitUntil: 'networkidle2' });
await p.evaluate(() => {
  const el = document.querySelector('[data-search-input]');
  el.value = 'ضغط';
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
await new Promise((r) => setTimeout(r, 800));
console.log(await p.evaluate(() => ({
  results: document.querySelectorAll('[data-search-results] *').length,
  count: document.querySelector('[data-search-count]')?.textContent,
  hasInput: !!document.querySelector('[data-search-input]'),
})));
await b.close(); server.close();
