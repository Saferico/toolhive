/* tests/specs/compress.mjs — a photo-heavy PDF really does get smaller, and a tiny one is left alone. */
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { zlibSync } from 'fflate';
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const FIX = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

function toBytes(label) {
  const m = String(label).match(/([\d.]+)\s*(B|KB|MB|GB)/i);
  if (!m) return NaN;
  const unit = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 }[m[2].toUpperCase()];
  return Number(m[1]) * unit;
}

/* A big noisy PNG, so the source PDF really is heavy at ~300 dpi. */
function bigPng(w, h) {
  const stride = w * 3 + 1;
  const noise = randomBytes(w * 3 * h);
  const raw = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    const row = y * stride;
    raw[row] = 0;
    raw.set(noise.subarray(y * w * 3, (y + 1) * w * 3), row + 1);
  }
  const idat = zlibSync(raw, { level: 6 });
  const chunks = [];
  const push = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'latin1'), Buffer.from(data)]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body) >>> 0);
    chunks.push(len, body, crc);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  chunks.push(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  push('IHDR', ihdr);
  push('IDAT', idat);
  push('IEND', Buffer.alloc(0));
  return Buffer.concat(chunks);
}

let table = null;
function crc32(buf) {
  if (!table) {
    table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function bigPdf() {
  const png = bigPng(1600, 1200);
  const doc = await PDFDocument.create();
  const img = await doc.embedPng(png);
  for (let i = 0; i < 2; i++) {
    const p = doc.addPage([384, 288]); // 1600 px over 384 pt is ~300 dpi
    p.drawImage(img, { x: 0, y: 0, width: 384, height: 288 });
  }
  const path = '/tmp/photo-heavy.pdf';
  await writeFile(path, await doc.save());
  return path;
}

async function pageCount(bytes) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  return doc.numPages;
}

export const specs = [
  { id: 'pdf-compress', async run(t) {
    const path = await bigPdf();
    const input = await t.page.$('[data-input=file]');
    await input.uploadFile(path);
    await t.page.waitForFunction(() => document.querySelector('[data-input=file]')?.files?.length > 0);
    await t.run();
    const [dl] = await t.downloads();
    const kv = await t.kv();
    const before = toBytes(kv.Before);
    const after = toBytes(kv.After);
    assert.ok(before > 1e6, `fixture should be heavy, got ${kv.Before}`);
    assert.ok(after < before, `expected the re-render to be smaller: ${kv.Before} -> ${kv.After}`);
    assert.match(dl.filename, /-compressed\.pdf$/);
    assert.equal(await pageCount(dl.bytes), 2);
    assert.equal(kv.Pages, '2');
    // A tiny text PDF is already smaller than any re-render: the original must come back untouched.
    const input2 = await t.page.$('[data-input=file]');
    await input2.uploadFile(join(FIX, 'sample.pdf'));
    await t.page.waitForFunction(() => document.querySelector('[data-input=file]')?.files?.length > 0);
    await t.run();
    const status2 = await t.page.$eval('[data-status]', (e) => e.textContent);
    assert.match(status2, /original kept/);
    const dl2 = (await t.downloads())[0];
    assert.equal(await pageCount(dl2.bytes), await pageCount(await readFile(join(FIX, 'sample.pdf'))));
  } },
];
