/* tests/gecko.mjs — the same pages in Firefox (Gecko), not Chrome.
 *
 *   node tests/gecko.mjs
 *
 * Safari cannot run on this machine, so this is the cross-engine check: a
 * second, unrelated browser engine has to render the pages and run the tools.
 */
import { firefox } from 'playwright';
import { serve } from './lib/server.mjs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const build = spawnSync(process.execPath, [join(ROOT, 'scripts/build.mjs')], { encoding: 'utf8' });
if (build.status !== 0) { console.error(build.stdout, build.stderr); process.exit(1); }

const { server, url } = await serve(ROOT);
const browser = await firefox.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const problems = [];
const check = async (name, fn) => {
  try { await fn(); console.log(`PASS ${name}`); }
  catch (err) { problems.push(`${name}: ${err.message.split('\n')[0]}`); console.log(`FAIL ${name}: ${err.message.split('\n')[0]}`); }
};

const ready = () => page.waitForFunction(() => document.documentElement.dataset.toolReady === '1', null, { timeout: 20000 });

try {
  await check('home', async () => {
    await page.goto(`${url}/`, { waitUntil: 'load' });
    const h1 = await page.locator('h1').first().textContent();
    assert.ok(h1 && h1.trim().length > 3, `heading was ${JSON.stringify(h1)}`);
    await page.screenshot({ path: join(ROOT, 'screenshots', 'gecko-home.png') });
  });

  await check('search finds an Arabic query', async () => {
    await page.goto(`${url}/ar/search/?q=${encodeURIComponent('ضغط')}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelectorAll('.tool-card').length > 0, null, { timeout: 15000 });
    const n = await page.locator('.tool-card').count();
    assert.ok(n >= 3, `only ${n} results`);
  });

  await check('case-upper runs', async () => {
    await page.goto(`${url}/tools/case-upper/`, { waitUntil: 'domcontentloaded' });
    await ready();
    await page.fill('[data-input]', 'gecko says hello');
    await page.click('[data-run]');
    await page.waitForFunction(() => document.querySelector('[data-status]')?.dataset.kind === 'ok', null, { timeout: 15000 });
    assert.equal((await page.locator('[data-output]').textContent()).trim(), 'GECKO SAYS HELLO');
  });

  await check('json-format runs', async () => {
    await page.goto(`${url}/tools/json-format/`, { waitUntil: 'domcontentloaded' });
    await ready();
    await page.fill('[data-input]', '{"b":2,"a":[1,2]}');
    await page.click('[data-run]');
    await page.waitForFunction(() => document.querySelector('[data-status]')?.dataset.kind === 'ok', null, { timeout: 15000 });
    const out = await page.locator('[data-output]').textContent();
    assert.ok(out.includes('"b": 2'), out.slice(0, 80));
  });

  await check('image-trim trims a real file', async () => {
    await page.goto(`${url}/tools/image-trim/`, { waitUntil: 'domcontentloaded' });
    await ready();
    await page.setInputFiles('[data-input="file"]', join(ROOT, 'tests', 'fixtures', 'bordered.png'));
    await page.click('[data-run]');
    await page.waitForFunction(() => document.querySelector('[data-status]')?.dataset.kind === 'ok', null, { timeout: 20000 });
    const kv = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.kv .kv-row')].map((r) => [r.querySelector('dt').textContent.trim(), r.querySelector('dd').textContent.trim()])));
    assert.equal(kv['Trimmed to'], '300 × 200');
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(ROOT, 'screenshots', 'gecko-tool.png') });
  });

  await check('service worker registers', async () => {
    await page.goto(`${url}/`, { waitUntil: 'load' });
    const state = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return 'unsupported';
      const reg = await navigator.serviceWorker.ready;
      return reg.active ? 'active' : 'none';
    });
    assert.equal(state, 'active');
  });

  await check('dark theme paints', async () => {
    await page.goto(`${url}/tools/roman-numerals/`, { waitUntil: 'domcontentloaded' });
    await ready();
    await page.evaluate(() => document.documentElement.dataset.theme = 'dark');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.ok(bg && bg !== 'rgba(0, 0, 0, 0)', `body background was ${bg}`);
    await page.screenshot({ path: join(ROOT, 'screenshots', 'gecko-dark.png') });
  });
} finally {
  await browser.close();
  server.close();
}

if (problems.length) { console.log('\nGECKO CHECK FAILED'); for (const p of problems) console.log(' -', p); process.exit(1); }
console.log('\ngecko check passed: home, Arabic search, two text tools, a real image trim, service worker, dark theme');
