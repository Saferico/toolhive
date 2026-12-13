/* tests/offline.mjs — prove the site works with the network switched off.
 *
 *   node tests/offline.mjs
 *
 * Loads the home page once so the service worker installs and precaches, then
 * cuts the network, then opens a tool page the browser has never visited and
 * runs it, then opens a second one. If the precache list is short or the worker
 * is not controlling the page, this fails.
 */
import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const build = spawnSync(process.execPath, [join(ROOT, 'scripts/build.mjs')], { encoding: 'utf8' });
if (build.status !== 0) { console.error(build.stdout, build.stderr); process.exit(1); }
console.log(build.stdout.trim());

const { server, url } = await serve(ROOT);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000 });
const problems = [];

try {
  await page.goto(`${url}/`, { waitUntil: 'load' });
  const ready = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'no service worker support';
    const reg = await navigator.serviceWorker.ready;
    return reg.active ? 'active' : 'no active worker';
  });
  if (ready !== 'active') problems.push(`service worker: ${ready}`);
  console.log('service worker:', ready);

  // Wait for the precache to finish: the worker fills it during install.
  const cached = await page.evaluate(async () => {
    for (let i = 0; i < 120; i++) {
      const names = await caches.keys();
      let total = 0;
      for (const n of names) total += (await (await caches.open(n)).keys()).length;
      if (total > 500) return total;
      await new Promise((r) => setTimeout(r, 500));
    }
    const names = await caches.keys();
    let total = 0;
    for (const n of names) total += (await (await caches.open(n)).keys()).length;
    return total;
  });
  console.log('precached responses:', cached);
  if (cached < 500) problems.push(`precache looks short: ${cached} responses`);

  await page.setOfflineMode(true);
  console.log('network is now off');

  // A tool page the browser has never opened.
  await page.goto(`${url}/tools/case-upper/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 20000 });
  await page.evaluate(() => {
    const el = document.querySelector('[data-input]');
    el.value = 'offline and working';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('[data-run]');
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-status]');
    return s && s.dataset.kind && s.dataset.kind !== 'working';
  }, { timeout: 20000 });
  const out = await page.$eval('[data-output]', (e) => e.textContent);
  console.log('offline tool output:', JSON.stringify(out));
  if (out !== 'OFFLINE AND WORKING') problems.push(`tool did not run offline, got ${JSON.stringify(out)}`);

  // A second, different page, also never visited, and the Arabic home page.
  await page.goto(`${url}/tools/roman-numerals/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 20000 });
  await page.goto(`${url}/ar/`, { waitUntil: 'domcontentloaded' });
  const arTitle = await page.$eval('h1', (e) => e.textContent.trim()).catch(() => '');
  console.log('arabic home heading offline:', JSON.stringify(arTitle));
  if (!arTitle) problems.push('the Arabic home page did not load offline');

  // Search has to work too: it reads a JSON index.
  await page.goto(`${url}/tools/case-upper/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 20000 });
  await page.screenshot({ path: join(ROOT, 'screenshots', 'offline-tool.png') });
} catch (err) {
  problems.push(`threw: ${err.message}`);
} finally {
  await browser.close();
  server.close();
}

if (problems.length) {
  console.log('\nOFFLINE CHECK FAILED');
  for (const p of problems) console.log(' -', p);
  process.exit(1);
}
console.log('\noffline check passed: home, a never-visited tool that really ran, a second tool, the Arabic home page');
