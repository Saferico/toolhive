/* tests/ar-check.mjs — do the newer tools read properly in Arabic?
 *
 * The specs run in English. This opens a sample of the newer tools on their
 * /ar/ pages, runs them, and fails if a visible label comes back in English,
 * which is what a missing Arabic string looks like on screen. Unit symbols and
 * the format names RGB, HSL, HSV, CMYK, Hex and Base64 are the same in both
 * languages, so they are allowed.
 *
 *   node tests/ar-check.mjs
 */
import puppeteer from 'puppeteer-core';
import { serve } from './lib/server.mjs';

const ALLOWED = /^(mm|cm|m|km|in|ft|yd|mi|nmi|mg|g|kg|t|oz|lb|st|ml|l|m3|tsp|tbsp|fl oz|cups|pt|qt|gal|gal uk|mm²|cm²|m²|ha|km²|in²|ft²|yd²|acres|mi²|m\/s|km\/h|mph|kn|ft\/s|bit|B|KB|MB|GB|TB|KiB|MiB|GiB|ns|µs|ms|s|min|h|day|week|year|°C|°F|K|°R|RGB|HSL|HSV|CMYK|Hex|Base64|ISO 8601|AND|OR|XOR|NOT|SHA-1|SHA-256|SHA-384|SHA-512|MD5|HMAC-SHA256|RFC 4122)$/;

const SAMPLE = [
  ['length-convert', '1', { from: 'km', to: 'mi' }],
  ['temperature-convert', '100', { from: '°C', to: '°F' }],
  ['sha256-hash', 'abc', {}],
  ['base58-encode', 'Hello World', {}],
  ['days-in-month', '2024-02', {}],
  ['sentence-count', 'One. Two. Three.', {}],
  ['hex-to-hsv', '#ff8000', {}],
  ['uuid-validate', '550e8400-e29b-41d4-a716-446655440000', {}],
  ['camel-to-snake', 'helloWorldAgain', {}],
  ['json-to-yaml', '{"a":1}', {}],
  ['regex-count', 'a1 b22', { pattern: '\\d', flags: 'g' }],
  ['bit-count', '255', {}],
  ['passphrase-generate', '', { words: '4' }],
  ['colour-lighten', '#336699', { amount: '10' }],
  ['add-business-days', '2024-05-15', { days: '3' }],
  ['json-remove-nulls', '{"a":null,"b":1}', {}],
];

const { url, server } = await serve(process.cwd());
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

const problems = [];
for (const [id, value, opts] of SAMPLE) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1000 });
  try {
    await page.goto(`${url}/ar/tools/${id}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.documentElement.dataset.toolReady === '1', { timeout: 15000 });
    await page.evaluate((v, o) => {
      const el = document.querySelector('[data-input]');
      if (v) {
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      for (const [k, val] of Object.entries(o)) {
        const opt = document.querySelector(`[data-opt="${k}"]`);
        if (!opt) throw new Error(`no option ${k}`);
        if (opt.tagName === 'SELECT') opt.value = val;
        else if (opt.type === 'checkbox') opt.checked = val === 'true';
        else opt.value = val;
        opt.dispatchEvent(new Event('change', { bubbles: true }));
        opt.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }, value, opts);
    await page.click('[data-run]');
    await page.waitForFunction(() => {
      const s = document.querySelector('[data-status]');
      return s && s.dataset.kind && !document.querySelector('[data-result]').classList.contains('is-busy');
    }, { timeout: 30000 });
    const info = await page.evaluate(() => ({
      dir: document.documentElement.dir,
      title: document.querySelector('h1')?.textContent || '',
      status: document.querySelector('[data-status]')?.textContent || '',
      labels: [...document.querySelectorAll('.field-label, .check span, .kv dt, th')].map((e) => e.textContent.trim()),
      output: document.querySelector('[data-output]')?.textContent || '',
    }));
    const arabic = (s) => /[\u0600-\u06FF]/.test(s);
    if (info.dir !== 'rtl') problems.push(`${id}: dir is ${info.dir}`);
    if (!arabic(info.title)) problems.push(`${id}: h1 is not Arabic: ${info.title}`);
    for (const label of info.labels) {
      if (!label) continue;
      if (arabic(label) || ALLOWED.test(label)) continue;
      if (/^[\d\s.,:%-]+$/.test(label)) continue;
      problems.push(`${id}: label not Arabic: "${label}"`);
    }
    if (!info.output.trim()) problems.push(`${id}: no output`);
    console.log(`ok ${id}: ${info.title} | ${info.status} | ${info.output.slice(0, 30).replace(/\n/g, ' ')}`);
  } catch (err) {
    problems.push(`${id}: ${err.message.split('\n')[0]}`);
  } finally {
    await page.close().catch(() => {});
  }
}

await browser.close();
server.close();

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(` - ${p}`);
  process.exitCode = 1;
} else {
  console.log('\nArabic pages read correctly for every sampled tool.');
}
