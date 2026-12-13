import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';
const { url, server } = await serve(process.cwd());
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const p = await b.newPage();
p.on('console', (m) => console.log('[console]', m.text().slice(0, 200)));
p.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)));
p.on('requestfailed', (r) => console.log('[reqfail]', r.url().slice(0, 120), r.failure()?.errorText));
p.on('response', (r) => { if (/pyodide|\.whl|engine\.zip/.test(r.url())) console.log('[net]', r.status(), r.url().slice(-60)); });
await p.goto(url + '/tools/sketchplan/', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 20000 });
const input = await p.$('[data-input="file"]');
await input.uploadFile('tests/fixtures/plan-photo.jpg');
await p.click('[data-run]');
for (let i = 0; i < 12; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const s = await p.evaluate(() => {
    const el = document.querySelector('[data-status]');
    return el ? el.textContent + ' | kind=' + el.dataset.kind : 'none';
  });
  console.log(((i + 1) * 5) + 's', s);
  if (/ready|error|Error/i.test(s)) break;
}
await p.screenshot({ path: '/downloads/shots/sp-page.png' });
await b.close(); server.close();
