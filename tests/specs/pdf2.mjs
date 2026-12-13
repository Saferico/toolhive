/* tests/specs/pdf2.mjs — PDF header/footer, checked by reading the text back. */
import assert from 'node:assert/strict';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIX = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

async function textOf(bytes) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((x) => x.str).join(' '));
  }
  return pages;
}

export const specs = [
  { id: 'pdf-header-footer', async run(t) {
    const input = await t.page.$('[data-input=file]');
    await input.uploadFile(join(FIX, 'sample.pdf'));
    await t.page.waitForFunction(() => document.querySelector('[data-input=file]')?.files?.length > 0);
    await t.setOpt('header', 'Confidential');
    await t.setOpt('footer', 'Page {page} of {pages}');
    await t.run();
    const [dl] = await t.downloads();
    assert.match(dl.filename, /-header-footer\.pdf$/);
    const pages = await textOf(dl.bytes);
    assert.ok(pages.length >= 2, `expected at least two pages, got ${pages.length}`);
    pages.forEach((p, i) => {
      assert.ok(p.includes('Confidential'), `page ${i + 1} missing the header: ${p.slice(0, 80)}`);
      assert.ok(p.includes(`Page ${i + 1} of ${pages.length}`), `page ${i + 1} missing its footer number`);
    });
    assert.equal((await t.kv()).Pages, `${pages.length} / ${pages.length}`);
  } },
];
