/* tests/ar-search.mjs — the Arabic search box, including letter-form variants. */
import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';

const { url, server } = await serve(process.cwd());
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const p = await b.newPage();
await p.goto(url + '/ar/search/', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => document.querySelector('[data-search-input]'), { timeout: 15000 });

async function search(q) {
  await p.evaluate((v) => {
    const el = document.querySelector('[data-search-input]');
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, q);
  await new Promise((r) => setTimeout(r, 400));
  return p.evaluate(() => [...document.querySelectorAll('[data-search-results] a')].slice(0, 3).map((a) => a.textContent.replace(/\s+/g, ' ').trim()));
}

let ok = true;
for (const q of ['ضغط', 'دمج', 'صور', 'تحويل', 'قص', 'حاسبة']) {
  const hits = await search(q);
  const pass = hits.length > 0;
  if (!pass) ok = false;
  console.log(`${pass ? 'OK  ' : 'MISS'} ${q} -> ${hits.length} (${hits[0] ? hits[0].slice(0, 46) : 'none'})`);
}
const withHamza = await search('إضافة');
const withoutHamza = await search('اضافة');
const same = JSON.stringify(withHamza) === JSON.stringify(withoutHamza);
console.log(`${same ? 'OK  ' : 'MISS'} alef forms agree: ${withHamza[0] ? withHamza[0].slice(0, 40) : 'none'}`);
if (!same || !withHamza.length) ok = false;
await p.screenshot({ path: '/downloads/shots/ar-search.png' });
await b.close(); server.close();
console.log(ok ? 'AR SEARCH OK' : 'AR SEARCH FAILED');
process.exit(ok ? 0 : 1);
