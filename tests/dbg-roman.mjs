import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';
const { server, url } = await serve('/home/sandbox/work/site');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const p = await b.newPage();
p.on('pageerror', (e) => console.log('EXC', String(e).slice(0, 200)));
await p.goto(`${url}/tools/roman-numerals/`, { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 15000 });
for (const v of ['1987', '4000', 'IIII']) {
  await p.evaluate((val) => { const el = document.querySelector('[data-input]'); el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await p.click('[data-run]');
  await new Promise((r) => setTimeout(r, 600));
  console.log(v, await p.evaluate(() => ({ kind: document.querySelector('[data-status]').dataset.kind, text: document.querySelector('[data-status]').textContent, out: document.querySelector('[data-output]')?.textContent })));
}
await b.close(); server.close();
