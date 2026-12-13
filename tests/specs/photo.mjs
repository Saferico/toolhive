/* tests/specs/photo.mjs — passport crop: exact pixel size, real pixels in the file. */
import assert from 'node:assert/strict';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIX = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

/* Read the pixel size straight out of the JPEG bytes (SOF0/SOF2 marker). */
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

export const specs = [
  { id: 'image-passport-photo', async run(t) {
    const input = await t.page.$('[data-input=file]');
    await input.uploadFile(join(FIX, 'photo.jpg'));
    await t.page.waitForFunction(() => document.querySelector('[data-input=file]')?.files?.length > 0);
    await t.run();
    const [dl] = await t.downloads();
    assert.equal(dl.filename, 'passport-35x45-300dpi.jpg');
    assert.deepEqual(jpegSize(dl.bytes), { width: 413, height: 531 });
    const kv = await t.kv();
    assert.equal(kv.Pixels, '413 × 531');
    assert.equal(kv.Resolution, '300 dpi');
    const imgs = await t.images();
    assert.ok(imgs.some((i) => i.w === 413 && i.h === 531), 'preview did not render at the print size');

    await t.setOpt('size', '2x2');
    await t.run();
    const [dl2] = await t.downloads();
    assert.deepEqual(jpegSize(dl2.bytes), { width: 600, height: 600 });
  } },
];
