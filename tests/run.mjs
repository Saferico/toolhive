/* tests/run.mjs — the proof.
 *
 *   node tests/run.mjs                 every spec, then writes data/live.json
 *   node tests/run.mjs --only=pdf-merge,image-resize
 *   node tests/run.mjs --filter=pdf-     (prefix)
 *   node tests/run.mjs --no-shots
 *   node tests/run.mjs --parallel=4    (four pages at once; same checks)
 *   node tests/run.mjs --no-build      (skip the rebuild when nothing changed)
 *
 * Each spec drives the real page in headless Chrome: it uploads a real file or
 * types real text, presses the real button, then asserts on the real output and
 * the bytes the page produced. Screenshots are taken after the result is on
 * screen so a human can look at what the tool actually rendered.
 *
 * --parallel only changes how many specs run at once: every spec still gets its
 * own page, its own run and its own screenshot, and the pass/fail list is the
 * same. The default stays sequential.
 */
import { readdir, mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const SHOTS = join(ROOT, 'screenshots');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) || '').split('=')[1]?.split(',').filter(Boolean);
const filter = (args.find((a) => a.startsWith('--filter=')) || '').split('=')[1];
const shots = !args.includes('--no-shots');
const parallel = Math.max(1, Number((args.find((a) => a.startsWith('--parallel=')) || '').split('=')[1]) || 1);
const build = !args.includes('--no-build');

async function loadSpecs() {
  const dir = join(HERE, 'specs');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.mjs')).sort();
  const specs = [];
  for (const f of files) {
    const mod = await import(pathToFileURL(join(dir, f)).href);
    for (const s of mod.default || mod.specs) specs.push(s);
  }
  return specs;
}

function makeHelpers(page, base) {
  const t = {
    page,
    base,
    async open(id, { lang = 'en' } = {}) {
      const url = lang === 'ar' ? `${base}/ar/tools/${id}/` : `${base}/tools/${id}/`;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.documentElement.dataset.toolReady === '1' || document.querySelector('.error'), { timeout: 15000 });
      const err = await page.$eval('.error', (e) => e.textContent).catch(() => null);
      if (err) throw new Error(`page error: ${err}`);
    },
    async upload(selector, file) {
      const input = await page.$(selector);
      if (!input) throw new Error(`no file input ${selector}`);
      await input.uploadFile(join(HERE, 'fixtures', file));
      await page.waitForFunction((sel) => {
        const el = document.querySelector(sel);
        return el && el.files && el.files.length > 0;
      }, {}, selector);
    },
    async setValue(selector, value) {
      await page.evaluate((sel, v) => {
        const el = document.querySelector(sel);
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, selector, String(value));
    },
    async type(selector, value) {
      const el = await page.$(selector);
      if (!el) throw new Error(`no element ${selector}`);
      await el.click({ clickCount: 3 });
      await page.keyboard.press('Backspace');
      await el.type(String(value), { delay: 2 });
    },
    async setOpt(name, value) {
      const sel = `[data-opt="${name}"]`;
      const tag = await page.$eval(sel, (e) => e.tagName + ':' + (e.type || '')).catch(() => null);
      if (!tag) throw new Error(`no option ${name}`);
      if (tag.startsWith('SELECT')) await page.select(sel, String(value));
      else if (tag === 'INPUT:checkbox') {
        const on = await page.$eval(sel, (e) => e.checked);
        if (on !== !!value) await page.click(sel);
      } else await t.type(sel, value);
    },
    async run() {
      await page.evaluate(() => { window.__downloads = []; });
      await page.click('[data-run]');
      await page.waitForFunction(() => {
        const s = document.querySelector('[data-status]');
        const panel = document.querySelector('[data-result]');
        return s && s.dataset.kind && panel && !panel.classList.contains('is-busy');
      }, { timeout: 60000 });
      // let the FileReader test hook settle
      await page.waitForFunction(() => true);
      const stable = async () => {
        let last = -1;
        for (let i = 0; i < 20; i++) {
          const n = await page.evaluate(() => (window.__downloads || []).length);
          if (n === last && n > 0) return n;
          last = n;
          await new Promise((r) => setTimeout(r, 60));
        }
        return last;
      };
      await stable();
      const status = await page.evaluate(() => {
        const s = document.querySelector('[data-status]');
        return { kind: s.dataset.kind, text: s.textContent };
      });
      if (status.kind === 'error') throw new Error(`tool error: ${status.text}`);
      return status;
    },
    async text() {
      return page.evaluate(() => {
        const el = document.querySelector('[data-output]');
        return el ? el.textContent : '';
      });
    },
    async kv() {
      return page.evaluate(() => {
        const out = {};
        document.querySelectorAll('.kv .kv-row').forEach((row) => {
          const k = row.querySelector('dt')?.textContent;
          const v = row.querySelector('dd')?.textContent;
          if (k) out[k.trim()] = (v || '').trim();
        });
        return out;
      });
    },
    async downloads() {
      const list = await page.evaluate(() => (window.__downloads || []).map((d) => ({ filename: d.filename, type: d.type, size: d.size, b64: d.b64 })));
      return list.map((d) => ({ ...d, bytes: Buffer.from(d.b64, 'base64') }));
    },
    async downloadLinks() {
      return page.evaluate(() => [...document.querySelectorAll('a[data-download]')].map((a) => ({
        name: a.getAttribute('download'), href: a.getAttribute('href'), size: Number(a.dataset.size || 0),
      })));
    },
    async images() {
      return page.evaluate(() => [...document.querySelectorAll('[data-output-image]')].map((i) => ({ w: i.naturalWidth, h: i.naturalHeight })));
    },
    async canvases() {
      return page.evaluate(() => [...document.querySelectorAll('[data-output-canvas]')].map((c) => ({ w: c.width, h: c.height })));
    },
    async shot(id, suffix = '') {
      if (!shots) return null;
      await page.evaluate(() => window.scrollTo(0, 0));
      const path = join(SHOTS, `${id}${suffix}.png`);
      await page.screenshot({ path, fullPage: false });
      return path;
    },
    async ar() {
      await t.open(t.currentId, { lang: 'ar' });
    },
  };
  return t;
}

async function main() {
  await mkdir(SHOTS, { recursive: true });
  const specs = (await loadSpecs()).filter((s) => (!only || only.includes(s.id)) && (!filter || s.id.startsWith(filter)));
  if (!specs.length) { console.error('no specs matched'); process.exit(1); }

  if (build) {
    const { spawnSync } = await import('node:child_process');
    const b = spawnSync(process.execPath, [join(ROOT, 'scripts/build.mjs'), '--all'], { encoding: 'utf8' });
    if (b.status !== 0) { console.error(b.stdout, b.stderr); process.exit(1); }
  }

  const { server, url } = await serve(ROOT);
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  });
  const newPage = async () => {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { window.__TEST__ = true; });
    page.on('console', (m) => { if (m.type() === 'error') console.log('   [page error]', m.text().slice(0, 300)); });
    page.on('pageerror', (e) => console.log('   [page exception]', String(e).slice(0, 300)));
    return page;
  };

  const results = new Array(specs.length);
  let next = 0;
  const runOne = async (i) => {
    const spec = specs[i];
    const page = await newPage();
    const t = makeHelpers(page, url);
    t.currentId = spec.id;
    const started = Date.now();
    try {
      await t.open(spec.id);
      await spec.run(t);
      const shot = await t.shot(spec.id);
      results[i] = { id: spec.id, ok: true, ms: Date.now() - started, shot };
      console.log(`PASS ${spec.id} (${Date.now() - started} ms)`);
    } catch (err) {
      results[i] = { id: spec.id, ok: false, ms: Date.now() - started, error: err.message };
      console.log(`FAIL ${spec.id}: ${err.message.split('\n')[0]}`);
      try { await t.shot(spec.id, '-failed'); } catch {}
    } finally {
      await page.close().catch(() => {});
    }
  };
  const lane = async () => {
    while (next < specs.length) {
      const i = next++;
      await runOne(i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, specs.length) }, lane));

  await browser.close();
  server.close();

  const passed = results.filter((r) => r && r.ok).map((r) => r.id);
  const failed = results.filter((r) => r && !r.ok);
  if (only || filter) {
    const livePath = join(ROOT, 'data/live.json');
    const prev = existsSync(livePath) ? JSON.parse(await readFile(livePath, 'utf8')) : [];
    await writeFile(livePath, JSON.stringify([...new Set([...prev, ...passed])].sort(), null, 2));
  } else {
    await writeFile(join(ROOT, 'data/live.json'), JSON.stringify(passed.slice().sort(), null, 2));
  }
  await writeFile(join(ROOT, 'tests/last-run.json'), JSON.stringify({ at: new Date().toISOString(), passed: passed.length, failed: failed.length, results }, null, 2));

  console.log(`\n${passed.length} passed, ${failed.length} failed of ${results.length}`);
  if (failed.length) {
    console.log('\nFailures:');
    for (const f of failed) console.log(` - ${f.id}: ${f.error.split('\n').slice(0, 6).join(' | ')}`);
    process.exitCode = 1;
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
