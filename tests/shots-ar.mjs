import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';
const { url, server } = await serve(process.cwd());
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

const p = await b.newPage();
await p.setViewport({ width: 1280, height: 1000 });
await p.goto(url + '/ar/tools/contrast-check/', { waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 15000 });
await p.evaluate(() => { const el = document.querySelector('[data-input]'); el.value = '#000000\n#ffffff'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await p.click('[data-run]');
await p.waitForFunction(() => document.querySelector('[data-status]')?.dataset.kind, { timeout: 15000 });
await p.screenshot({ path: '/downloads/shots/ar-contrast.png' });
console.log('contrast ok');
await p.close();

const q = await b.newPage();
await q.setViewport({ width: 1280, height: 1000 });
await q.goto(url + '/ar/tools/sketchplan/', { waitUntil: 'domcontentloaded' });
await q.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 20000 });
const input = await q.$('[data-input="file"]');
await input.uploadFile('/home/sandbox/work/site/tests/fixtures/plan-photo.jpg');
await q.click('[data-run]');
await q.waitForFunction(() => document.querySelector('[data-status]')?.dataset.kind, { timeout: 90000 });
await new Promise((r) => setTimeout(r, 800));
await q.screenshot({ path: '/downloads/shots/sp-ar-done2.png', fullPage: true });
console.log('sketch ar ok');
await b.close(); server.close();
