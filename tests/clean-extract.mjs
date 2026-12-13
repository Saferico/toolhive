/* tests/clean-extract.mjs — serve an unzipped copy and run a tool from it.
 *
 *   node tests/clean-extract.mjs /path/to/unzipped/site
 *
 * This is the check that the delivered archive is not missing a file: it serves
 * the extracted folder as-is, with no build step, and runs a real tool.
 */
import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';
import assert from 'node:assert/strict';

const dir = process.argv[2];
if (!dir) { console.error('usage: node tests/clean-extract.mjs <dir>'); process.exit(1); }
const { server, url } = await serve(dir);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
try {
  await page.goto(`${url}/`, { waitUntil: 'load' });
  const title = await page.$eval('h1', (e) => e.textContent.trim());
  assert.ok(title.length > 3, 'home page heading');
  const n = await page.$eval('[data-cat-tool]', () => document.querySelectorAll('[data-cat-tool]').length).catch(() => 0);

  await page.goto(`${url}/tools/morse-code/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 15000 });
  await page.evaluate(() => {
    const el = document.querySelector('[data-input]');
    el.value = 'SOS';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('[data-run]');
  await page.waitForFunction(() => document.querySelector('[data-status]')?.dataset.kind === 'ok', { timeout: 15000 });
  const out = await page.$eval('[data-output]', (e) => e.textContent);
  assert.equal(out, '... --- ...');

  await page.goto(`${url}/ar/`, { waitUntil: 'load' });
  const ar = await page.$eval('h1', (e) => e.textContent.trim());
  assert.ok(ar.length > 3, 'arabic home heading');
  console.log(`clean extract works: home "${title}", ${n} category cards, morse SOS -> "${out}", arabic "${ar}"`);
} finally {
  await browser.close();
  server.close();
}
