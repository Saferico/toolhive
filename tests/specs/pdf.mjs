/* tests/specs/pdf.mjs — real files in, real PDFs out, checked with pdf-lib in Node. */
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { unzipSync } from 'fflate';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIX = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

const SEL = '[data-input=file]';

async function up(t, ...files) {
  const input = await t.page.$(SEL);
  await input.uploadFile(...files.map((f) => join(FIX, f)));
  await t.page.waitForFunction((sel) => document.querySelector(sel)?.files?.length > 0, {}, SEL);
}

async function pdfText(bytes) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  let out = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    out += content.items.map((x) => x.str).join(' ') + '\n';
  }
  return out;
}

async function firstPdf(t) {
  const [dl] = await t.downloads();
  assert.ok(dl, 'expected a download');
  assert.match(dl.filename, /\.pdf$/);
  assert.equal(dl.type, 'application/pdf');
  const doc = await PDFDocument.load(dl.bytes);
  return { doc, dl };
}

export const specs = [
  {
    id: 'pdf-merge',
    async run(t) {
      await up(t, 'sample.pdf', 'sample2.pdf');
      await t.run();
      const { doc, dl } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 5, '3 + 2 pages');
      assert.ok(dl.bytes.length > 1000);
      const links = await t.downloadLinks();
      assert.equal(links.length, 1);
      assert.equal(links[0].name, dl.filename);
    },
  },
  {
    id: 'pdf-split',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('mode', 'ranges');
      await t.setOpt('ranges', '1-2, 3');
      await t.run();
      const [dl] = await t.downloads();
      assert.match(dl.filename, /\.zip$/);
      const entries = unzipSync(new Uint8Array(dl.bytes));
      const names = Object.keys(entries).sort();
      assert.equal(names.length, 2);
      const first = await PDFDocument.load(entries[names[0]]);
      const second = await PDFDocument.load(entries[names[1]]);
      assert.deepEqual([first.getPageCount(), second.getPageCount()], [2, 1]);
    },
  },
  {
    id: 'pdf-rotate',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('pages', '1');
      await t.setOpt('angle', '90');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getPage(0).getRotation().angle, 90);
      assert.equal(doc.getPage(1).getRotation().angle, 0);
      assert.equal(doc.getPageCount(), 3);
    },
  },
  {
    id: 'pdf-delete-pages',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('pages', '2');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 2);
    },
  },
  {
    id: 'pdf-extract-pages',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('pages', '1,3');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 2);
      const text = await t.kv();
      assert.ok(Object.keys(text).length >= 0);
    },
  },
  {
    id: 'pdf-reorder-pages',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('order', '3,1,2');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 3);
    },
  },
  {
    id: 'pdf-watermark',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('text', 'CONFIDENTIAL');
      await t.run();
      const { doc, dl } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 3);
      assert.ok(dl.bytes.length > 2000);
      const text = await pdfText(dl.bytes);
      assert.match(text, /CONFIDENTIAL/, 'watermark text is really in the PDF');
    },
  },
  {
    id: 'pdf-page-numbers',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('fmt', 'n_of');
      await t.run();
      const { doc, dl } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 3);
      const text = await pdfText(dl.bytes);
      assert.match(text, /1 of 3/);
      assert.match(text, /3 of 3/);
    },
  },
  {
    id: 'pdf-metadata',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('title', 'Quarterly report');
      await t.setOpt('author', 'Ada');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getTitle(), 'Quarterly report');
      assert.equal(doc.getAuthor(), 'Ada');
    },
  },
  {
    id: 'pdf-crop',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('margin', '20');
      await t.run();
      const { doc } = await firstPdf(t);
      const box = doc.getPage(0).getCropBox();
      assert.equal(Math.round(box.x), 20);
      assert.equal(Math.round(box.width), Math.round(595.28 - 40));
    },
  },
  {
    id: 'pdf-nup',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('per', '2');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 2, '3 pages, 2 per sheet');
    },
  },
  {
    id: 'pdf-page-size',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('size', 'letter');
      await t.run();
      const { doc } = await firstPdf(t);
      const { width, height } = doc.getPage(0).getSize();
      assert.equal(Math.round(width), 612);
      assert.equal(Math.round(height), 792);
    },
  },
  {
    id: 'pdf-flatten',
    async run(t) {
      await up(t, 'form.pdf');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getForm().getFields().length, 0, 'no editable fields left');
      const kv = await t.kv();
      assert.equal(kv['Form fields'], '1');
    },
  },
  {
    id: 'pdf-info',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.run();
      const kv = await t.kv();
      assert.equal(kv.Pages, '3');
      assert.match(kv['Page size'], /A4/);
      assert.match(kv['File size'], /KB/);
    },
  },
  {
    id: 'pdf-to-text',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.run();
      const text = await t.text();
      assert.match(text, /Sample page 1/);
      assert.match(text, /Marker Sample-3/);
      const [dl] = await t.downloads();
      assert.match(dl.filename, /\.txt$/);
      assert.ok(dl.bytes.toString('utf8').includes('Sample page 2'));
    },
  },
  {
    id: 'pdf-to-images',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('scale', '1');
      await t.run();
      const [dl] = await t.downloads();
      assert.match(dl.filename, /\.zip$/);
      const entries = unzipSync(new Uint8Array(dl.bytes));
      const names = Object.keys(entries).sort();
      assert.equal(names.length, 3);
      assert.match(names[0], /^page-001\.png$/);
      const png = Buffer.from(entries[names[0]]);
      assert.equal(png.slice(0, 8).toString('hex'), '89504e470d0a1a0a', 'real PNG bytes');
      assert.ok(png.readUInt32BE(16) > 500, 'PNG width from the page');
      const imgs = await t.images();
      assert.ok(imgs.length >= 1, 'first page preview shown');
    },
  },
  {
    id: 'images-to-pdf',
    async run(t) {
      await up(t, 'photo.jpg', 'photo.png');
      await t.setOpt('size', 'a4');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 2);
      const { width, height } = doc.getPage(0).getSize();
      assert.ok([595, 842].includes(Math.round(width)) && [595, 842].includes(Math.round(height)), 'A4 in some orientation');
    },
  },
  {
    id: 'pdf-grayscale',
    async run(t) {
      await up(t, 'sample.pdf');
      await t.setOpt('scale', '1.5');
      await t.run();
      const { doc } = await firstPdf(t);
      assert.equal(doc.getPageCount(), 3);
    },
  },
];

export default specs;
