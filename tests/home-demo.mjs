/* tests/home-demo.mjs — the home page demo really runs, and fails to nothing.
 *
 *   node tests/home-demo.mjs
 */
import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const build = spawnSync(process.execPath, [join(ROOT, 'scripts/build.mjs')], { encoding: 'utf8' });
if (build.status !== 0) { console.error(build.stdout, build.stderr); process.exit(1); }

const { server, url } = await serve(ROOT);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000 });
const problems = [];
try {
  await page.goto(`${url}/`, { waitUntil: 'load' });
  const visible = await page.$eval('[data-demo]', (el) => !el.hidden).catch(() => false);
  assert.equal(visible, true, 'the demo should be visible once its script has run');
  const line = await page.$eval('.demo-line', (el) => el.textContent.trim());
  assert.ok(line.length > 20, 'the one-line copy should be there');

  const input = await page.$('[data-demo-input]');
  await input.uploadFile(join(ROOT, 'tests', 'fixtures', 'plan-photo.jpg'));
  await page.waitForFunction(() => document.querySelector('[data-demo]')?.dataset.done === '1', { timeout: 20000 });
  const stat = await page.$eval('[data-demo-stat]', (el) => el.textContent.trim());
  console.log('demo stat:', stat);
  assert.match(stat, /^\d+(\.\d+)? (MB|KB) → \d+(\.\d+)? (MB|KB), 2808 × 2288 → 1400 × 1141$/);
  const imgOk = await page.$eval('[data-demo-img]', (el) => el.naturalWidth > 0 && el.naturalHeight > 0);
  assert.equal(imgOk, true, 'the preview image should have loaded');
  await page.screenshot({ path: join(ROOT, 'screenshots', 'home-demo.png') });

  await page.goto(`${url}/ar/`, { waitUntil: 'load' });
  const arLine = await page.$eval('.demo-line', (el) => el.textContent.trim()).catch(() => '');
  assert.ok(/[\u0600-\u06FF]/.test(arLine), 'arabic demo copy');
  await page.screenshot({ path: join(ROOT, 'screenshots', 'home-demo-ar.png') });

  const broken = await browser.newPage();
  await broken.evaluateOnNewDocument(() => { HTMLCanvasElement.prototype.toBlob = undefined; });
  await broken.goto(`${url}/`, { waitUntil: 'load' });
  const left = await broken.$$eval('[data-demo]', (els) => els.length);
  assert.equal(left, 0, 'a demo that cannot run should remove itself');
  await broken.close();
  console.log('degradation check: the demo removed itself when encoding was unavailable');
} catch (err) {
  problems.push(err.message);
} finally {
  await browser.close();
  server.close();
}
if (problems.length) { console.log('HOME DEMO FAILED'); for (const p of problems) console.log(' -', p); process.exit(1); }
console.log('home demo passed: visible, real file re-encoded, arabic copy, removes itself when it cannot run');
