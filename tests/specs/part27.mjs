/* tests/specs/part27.mjs — image effects, sprites, generators, colour, PDF forms. */
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

async function uploadMany(t, names) {
  const input = await t.page.$('[data-input="file"]');
  await input.uploadFile(...names.map((n) => `${process.cwd()}/tests/fixtures/${n}`));
  await t.page.waitForFunction((n) => {
    const el = document.querySelector('[data-input="file"]');
    return el && el.files && el.files.length === n;
  }, {}, names.length);
}

export const specs = [
  { id: 'image-duotone', async run(t) {
    await t.open('image-duotone');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const canvases = await t.canvases();
    assert.equal(canvases.length, 1);
    assert.ok(canvases[0].w > 0 && canvases[0].h > 0);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo-duotone.png');
    assert.equal(dl[0].type, 'image/png');
    await t.shot('image-duotone');
  } },

  { id: 'image-vignette', async run(t) {
    await t.open('image-vignette');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('amount', 70);
    await t.run();
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo-vignette.png');
    assert.ok(dl[0].bytes.length > 100);
    await t.shot('image-vignette');
  } },

  { id: 'image-posterize', async run(t) {
    await t.open('image-posterize');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('levels', 3);
    await t.run();
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo-poster.png');
    await t.shot('image-posterize');
  } },

  { id: 'image-auto-contrast', async run(t) {
    await t.open('image-auto-contrast');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const kv = await t.kv();
    assert.match(kv['Dark point'], /^\d+$/);
    assert.match(kv['Light point'], /^\d+$/);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo-contrast.png');
    await t.shot('image-auto-contrast');
  } },

  { id: 'image-tile', async run(t) {
    await t.open('image-tile');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('across', 2);
    await t.setOpt('down', 2);
    await t.run();
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo-tile2x2.png');
    const canvases = await t.canvases();
    assert.ok(canvases[0].w > 0);
    await t.shot('image-tile');
  } },

  { id: 'image-slice-grid', async run(t) {
    await t.open('image-slice-grid');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.setOpt('cols', 2);
    await t.setOpt('rows', 2);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Tiles, '4');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'photo-tiles.zip');
    const { unzipSync } = await import('fflate');
    const entries = unzipSync(new Uint8Array(dl[0].bytes));
    assert.equal(Object.keys(entries).length, 4);
    assert.ok(entries['tile-1-1.png']);
    await t.shot('image-slice-grid');
  } },

  { id: 'image-sprite', async run(t) {
    await t.open('image-sprite');
    await uploadMany(t, ['photo.png', 'photo.jpg']);
    await t.setOpt('cols', 2);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Images, '2');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'sprite.png');
    await t.shot('image-sprite');
  } },

  { id: 'image-to-ico', async run(t) {
    await t.open('image-to-ico');
    await t.upload('[data-input="file"]', 'photo.png');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Sizes, '16, 32, 48, 64');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'favicon.ico');
    const b = dl[0].bytes;
    assert.deepEqual([...b.subarray(0, 4)], [0, 0, 1, 0]);
    assert.equal(b[4], 4);
    await t.shot('image-to-ico');
  } },

  { id: 'barcode-ean13', async run(t) {
    await t.open('barcode-ean13');
    await t.setValue('[data-input]', '4006381333931');
    await t.run();
    const out = await t.text();
    assert.ok(out.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    const kv = await t.kv();
    assert.equal(kv.Modules, '95');
    assert.equal(kv['Check digit'], '1');
    await t.setValue('[data-input]', '400638133393');
    await t.run();
    assert.equal((await t.kv()).Digits, '4006381333931');
    await t.shot('barcode-ean13');
  } },

  { id: 'placeholder-avatar', async run(t) {
    await t.open('placeholder-avatar');
    await t.setValue('[data-input]', 'Ada Lovelace');
    await t.run();
    const out = await t.text();
    assert.ok(out.includes('>AL</text>'));
    assert.ok(out.startsWith('<svg'));
    const kv = await t.kv();
    assert.equal(kv.Initials, 'AL');
    await t.shot('placeholder-avatar');
  } },

  { id: 'fake-data', async run(t) {
    await t.open('fake-data');
    await t.setValue('[data-input]', '3');
    await t.run();
    const rows = JSON.parse(await t.text());
    assert.equal(rows.length, 3);
    assert.match(rows[0].email, /@/);
    assert.equal(rows[0].id, 1);
    const kv = await t.kv();
    assert.equal(kv.Records, '3');
    assert.equal(kv['Fields each'], '5');
    await t.shot('fake-data');
  } },

  { id: 'random-teams', async run(t) {
    await t.open('random-teams');
    await t.setValue('[data-input]', 'Ada\nGrace\nLinus\nMargaret');
    await t.setOpt('teams', 2);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Teams, '2');
    assert.equal(kv.Names, '4');
    assert.equal(kv['Largest team'], '2');
    const lines = (await t.text()).split('\n');
    assert.equal(lines.length, 2);
    assert.ok(lines[0].startsWith('1. '));
    await t.shot('random-teams');
  } },

  { id: 'colour-palette', async run(t) {
    await t.open('colour-palette');
    await t.setValue('[data-input]', '#ff0000');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Base, '#ff0000');
    assert.equal(kv.Complementary, '#00ffff');
    assert.equal(kv.Colours, '10');
    await t.shot('colour-palette');
  } },

  { id: 'colour-blind-simulate', async run(t) {
    await t.open('colour-blind-simulate');
    await t.setValue('[data-input]', '#cc3333');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Original, '#cc3333');
    assert.match(kv['Protanopia (red-blind)'], /^#[0-9a-f]{6}$/);
    assert.notEqual(kv['Protanopia (red-blind)'], '#cc3333');
    assert.equal(kv.Simulations, '3');
    await t.shot('colour-blind-simulate');
  } },

  { id: 'pdf-form-fill', async run(t) {
    await t.open('pdf-form-fill');
    await t.upload('[data-input="file"]', 'form.pdf');
    await t.setOpt('values', '');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv.Fields, '1');
    assert.match(await t.text(), /fullName/);
    await t.setOpt('values', 'fullName=Ada Lovelace');
    await t.run();
    kv = await t.kv();
    assert.equal(kv.Filled, '1');
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'form-filled.pdf');
    const doc = await PDFDocument.load(dl[0].bytes);
    assert.equal(doc.getForm().getTextField('fullName').getText(), 'Ada Lovelace');
    await t.shot('pdf-form-fill');
  } },

  { id: 'pdf-insert-blank-pages', async run(t) {
    await t.open('pdf-insert-blank-pages');
    await t.upload('[data-input="file"]', 'sample.pdf');
    await t.setOpt('after', 1);
    await t.setOpt('count', 2);
    await t.run();
    const kv = await t.kv();
    assert.equal(kv['Pages before'], '3');
    assert.equal(kv['Pages after'], '5');
    const dl = await t.downloads();
    const doc = await PDFDocument.load(dl[0].bytes);
    assert.equal(doc.getPageCount(), 5);
    await t.shot('pdf-insert-blank-pages');
  } },
];
