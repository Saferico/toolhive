import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';

const { url, server } = await serve(process.cwd());
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function run(lang, prefix) {
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 1000 });
  const base = lang === 'ar' ? `${url}/ar/tools/sketchplan/` : `${url}/tools/sketchplan/`;
  await p.goto(base, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 20000 });
  const input = await p.$('[data-input="file"]');
  await input.uploadFile('/home/sandbox/work/site/tests/fixtures/plan-photo.jpg');
  await p.click('[data-run]');
  await new Promise((r) => setTimeout(r, 2500));
  const stage = await p.evaluate(() => document.querySelector('[data-status]')?.textContent || '');
  await p.screenshot({ path: `/downloads/shots/${prefix}-load.png`, fullPage: false });
  await p.waitForFunction(() => { const s = document.querySelector('[data-status]'); return s && s.dataset.kind; }, { timeout: 90000 });
  await new Promise((r) => setTimeout(r, 800));
  await p.screenshot({ path: `/downloads/shots/${prefix}-done.png`, fullPage: true });
  const done = await p.evaluate(() => document.querySelector('[data-status]')?.textContent || '');
  const dir = await p.evaluate(() => document.documentElement.dir);
  console.log(prefix, '| loading:', stage, '| done:', done, '| dir:', dir);
  await p.close();
}

await run('en', 'sp-en');
await run('ar', 'sp-ar');
await b.close(); server.close();
