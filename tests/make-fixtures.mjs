/* tests/make-fixtures.mjs — builds the sample files the checks feed to the tools.
 * Run once: node tests/make-fixtures.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import puppeteer from 'puppeteer-core';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'fixtures');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

async function pdf(path, pages, label) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const p = doc.addPage([595.28, 841.89]);
    p.drawText(`${label} page ${i}`, { x: 60, y: 760, size: 28, font, color: rgb(0.1, 0.1, 0.1) });
    p.drawText('The quick brown fox jumps over the lazy dog.', { x: 60, y: 720, size: 12, font });
    p.drawRectangle({ x: 60, y: 400, width: 300, height: 120, color: rgb(0.9, 0.3, 0.2) });
    p.drawText(`Marker ${label}-${i}`, { x: 70, y: 430, size: 16, font });
  }
  await writeFile(path, await doc.save());
}

async function form(path) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Application form', { x: 60, y: 760, size: 22, font });
  const f = doc.getForm().createTextField('fullName');
  f.addToPage(page, { x: 60, y: 660, width: 300, height: 28, font });
  f.setText('Ada Lovelace');
  await writeFile(path, await doc.save());
}

function bmp(width, height) {
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const pixels = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const off = y * rowSize + x * 3;
      pixels[off] = Math.round((x / width) * 255);
      pixels[off + 1] = Math.round((y / height) * 255);
      pixels[off + 2] = 128;
    }
  }
  const header = Buffer.alloc(54);
  header.write('BM', 0);
  header.writeUInt32LE(54 + pixels.length, 2);
  header.writeUInt32LE(54, 10);
  header.writeUInt32LE(40, 14);
  header.writeInt32LE(width, 18);
  header.writeInt32LE(height, 22);
  header.writeUInt16LE(1, 26);
  header.writeUInt16LE(24, 28);
  header.writeUInt32LE(pixels.length, 34);
  header.writeInt32LE(2835, 38);
  header.writeInt32LE(2835, 42);
  return Buffer.concat([header, pixels]);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await pdf(join(OUT, 'sample.pdf'), 3, 'Sample');
  await pdf(join(OUT, 'sample2.pdf'), 2, 'Second');
  await form(join(OUT, 'form.pdf'));
  await writeFile(join(OUT, 'photo.bmp'), bmp(200, 150));
  await writeFile(join(OUT, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <rect width="120" height="120" rx="18" fill="#0f766e"/>
  <circle cx="60" cy="48" r="20" fill="#fbbf24"/>
  <path d="M24 104 L60 62 L96 104 Z" fill="#f8fafc"/>
</svg>`);
  await writeFile(join(OUT, 'notes.txt'), 'Alpha\nBeta\nGamma\nBeta\n\nDelta\n');
  await writeFile(join(OUT, 'data.csv'), 'name,role,city\nAda,Engineer,London\nGrace,Admiral,New York\nAlan,Mathematician,Wilmslow\n');
  await writeFile(join(OUT, 'data.json'), JSON.stringify([
    { name: 'Ada', role: 'Engineer', city: 'London' },
    { name: 'Grace', role: 'Admiral', city: 'New York' },
    { name: 'Alan', role: 'Mathematician', city: 'Wilmslow' },
  ], null, 2));
  await writeFile(join(OUT, 'messy.json'), '{"b":2,"a":[1,2,{"c":null}],"d":"text"}\n');
  await writeFile(join(OUT, 'doc.md'), '# Title\n\nSome **bold** text and a [link](https://example.com).\n\n- one\n- two\n\n```js\nconst x = 1;\n```\n');

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 700 });
  await page.goto('about:blank');
  const files = await page.evaluate(async () => {
    function draw(w, h, opts = {}) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0f766e');
      grad.addColorStop(1, '#f59e0b');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.85)';
      g.beginPath();
      g.arc(w * 0.35, h * 0.4, Math.min(w, h) * 0.18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1a1a19';
      g.font = `${Math.round(h / 8)}px sans-serif`;
      g.fillText('PHOTO', w * 0.08, h * 0.9);
      if (opts.transparent) {
        g.clearRect(w * 0.7, h * 0.05, w * 0.25, h * 0.25);
      }
      return c;
    }
    const out = {};
    const jpg = draw(800, 600).toDataURL('image/jpeg', 0.92);
    const png = draw(400, 300, { transparent: true }).toDataURL('image/png');
    const webp = draw(320, 240).toDataURL('image/webp', 0.9);
    out.jpg = jpg.split(',')[1];
    out.png = png.split(',')[1];
    out.webp = webp.split(',')[1];
    return out;
  });
  await writeFile(join(OUT, 'photo.jpg'), Buffer.from(files.jpg, 'base64'));
  await writeFile(join(OUT, 'photo.png'), Buffer.from(files.png, 'base64'));
  await writeFile(join(OUT, 'photo.webp'), Buffer.from(files.webp, 'base64'));
  await browser.close();
  console.log('fixtures written to', OUT);
}

main().catch((e) => { console.error(e); process.exit(1); });
