/* tests/specs/image.mjs — real images in, real image bytes out. */
import assert from 'node:assert/strict';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';

const FIX = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');
const SEL = '[data-input=file]';

async function up(t, ...files) {
  const input = await t.page.$(SEL);
  await input.uploadFile(...files.map((f) => join(FIX, f)));
  await t.page.waitForFunction((sel) => document.querySelector(sel)?.files?.length > 0, {}, SEL);
}

/** Read width/height out of PNG or JPEG bytes. */
export function imageSize(buf) {
  if (buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a') {
    return { type: 'png', w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { type: 'jpeg', h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') {
    return { type: 'webp', w: 0, h: 0 };
  }
  return { type: 'unknown', w: 0, h: 0 };
}

async function only(t) {
  const [dl] = await t.downloads();
  assert.ok(dl, 'expected one download');
  return dl;
}

export const specs = [
  {
    id: 'image-resize',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('width', '320');
      await t.setOpt('keep', true);
      await t.run();
      const dl = await only(t);
      const size = imageSize(dl.bytes);
      assert.equal(size.w, 320);
      assert.equal(size.h, 240, 'aspect ratio kept (800×600 → 320×240)');
      assert.equal((await t.canvases()).length, 1, 'result is on screen');
    },
  },
  {
    id: 'image-compress',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('quality', '0.5');
      await t.run();
      const dl = await only(t);
      assert.match(dl.filename, /\.jpg$/);
      assert.ok(dl.bytes.length < 22147, `compressed (${dl.bytes.length} < 22147)`);
      const status = await t.page.$eval('[data-status]', (e) => e.textContent);
      assert.match(status, /KB/);
    },
  },
  {
    id: 'image-crop',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('ratio', '1');
      await t.run();
      const dl = await only(t);
      const size = imageSize(dl.bytes);
      assert.equal(size.w, 600);
      assert.equal(size.h, 600);
    },
  },
  {
    id: 'image-rotate',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('angle', '90');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.equal(size.w, 600);
      assert.equal(size.h, 800);
    },
  },
  {
    id: 'image-flip',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('dir', 'h');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.deepEqual([size.w, size.h], [800, 600]);
    },
  },
  {
    id: 'image-watermark',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('text', 'SAMPLE');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.deepEqual([size.w, size.h], [800, 600]);
      const canvases = await t.canvases();
      assert.equal(canvases[0].w, 800);
    },
  },
  {
    id: 'image-rounded-corners',
    async run(t) {
      await up(t, 'photo.png');
      await t.setOpt('radius', '20');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.deepEqual([size.w, size.h], [400, 300]);
    },
  },
  {
    id: 'image-border',
    async run(t) {
      await up(t, 'photo.png');
      await t.setOpt('width', '20');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.deepEqual([size.w, size.h], [440, 340]);
    },
  },
  {
    id: 'image-split',
    async run(t) {
      await up(t, 'photo.png');
      await t.setOpt('cols', '2');
      await t.setOpt('rows', '2');
      await t.run();
      const dl = await only(t);
      assert.match(dl.filename, /\.zip$/);
      const entries = unzipSync(new Uint8Array(dl.bytes));
      assert.equal(Object.keys(entries).length, 4);
      const tile = imageSize(Buffer.from(entries['tile-r1c1.png']));
      assert.deepEqual([tile.w, tile.h], [200, 150]);
    },
  },
  {
    id: 'image-combine',
    async run(t) {
      await up(t, 'photo.jpg', 'photo.png');
      await t.setOpt('dir', 'h');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.equal(size.h, 300, 'matched heights');
      assert.ok(size.w > 300);
    },
  },
  {
    id: 'image-social-crop',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('preset', 'ig-square');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.deepEqual([size.w, size.h], [1080, 1080]);
    },
  },
  {
    id: 'image-optimize',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('maxw', '400');
      await t.run();
      const dl = await only(t);
      assert.match(dl.filename, /\.webp$/);
      assert.match(dl.type, /webp/);
    },
  },
  {
    id: 'image-convert',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('format', 'image/png');
      await t.run();
      const dl = await only(t);
      assert.equal(imageSize(dl.bytes).type, 'png');
      assert.match(dl.filename, /\.png$/);
    },
  },
  {
    id: 'png-to-jpg',
    async run(t) {
      await up(t, 'photo.png');
      await t.run();
      const dl = await only(t);
      assert.equal(imageSize(dl.bytes).type, 'jpeg');
      assert.match(dl.filename, /\.jpg$/);
    },
  },
  {
    id: 'jpg-to-png',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.run();
      const dl = await only(t);
      assert.equal(imageSize(dl.bytes).type, 'png');
    },
  },
  {
    id: 'png-to-webp',
    async run(t) {
      await up(t, 'photo.png');
      await t.run();
      const dl = await only(t);
      assert.match(dl.type, /webp/);
      assert.ok(dl.bytes.slice(0, 4).toString() === 'RIFF');
    },
  },
  {
    id: 'jpg-to-webp',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.run();
      assert.match((await only(t)).type, /webp/);
    },
  },
  {
    id: 'webp-to-png',
    async run(t) {
      await up(t, 'photo.webp');
      await t.run();
      const dl = await only(t);
      assert.equal(imageSize(dl.bytes).type, 'png');
      assert.equal(imageSize(dl.bytes).w, 320);
    },
  },
  {
    id: 'webp-to-jpg',
    async run(t) {
      await up(t, 'photo.webp');
      await t.run();
      assert.equal(imageSize((await only(t)).bytes).type, 'jpeg');
    },
  },
  {
    id: 'bmp-to-png',
    async run(t) {
      await up(t, 'photo.bmp');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.equal(size.type, 'png');
      assert.deepEqual([size.w, size.h], [200, 150]);
    },
  },
  {
    id: 'svg-to-png',
    async run(t) {
      await up(t, 'icon.svg');
      await t.setOpt('size', '256');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.equal(size.type, 'png');
      assert.equal(size.w, 256);
    },
  },
  {
    id: 'image-grayscale',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.run();
      const canvases = await t.canvases();
      assert.deepEqual([canvases[0].w, canvases[0].h], [800, 600]);
      const px = await t.page.evaluate(() => {
        const c = document.querySelector('[data-output-canvas]');
        const d = c.getContext('2d').getImageData(Math.floor(c.width * 0.1), Math.floor(c.height * 0.1), 1, 1).data;
        return [...d];
      });
      assert.ok(Math.abs(px[0] - px[1]) < 6 && Math.abs(px[1] - px[2]) < 6, 'pixel is grey');
    },
  },
  {
    id: 'image-invert',
    async run(t) {
      await up(t, 'photo.png');
      await t.run();
      const px = await t.page.evaluate(() => {
        const c = document.querySelector('[data-output-canvas]');
        return [...c.getContext('2d').getImageData(1, 1, 1, 1).data];
      });
      assert.ok(px[3] > 0);
    },
  },
  {
    id: 'image-blur',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('radius', '8');
      await t.run();
      assert.equal((await t.canvases()).length, 1);
      assert.match((await only(t)).filename, /blur/);
    },
  },
  {
    id: 'image-brightness',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('brightness', '140');
      await t.run();
      assert.equal((await t.canvases()).length, 1);
    },
  },
  {
    id: 'image-saturate',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('amount', '200');
      await t.run();
      assert.equal((await t.canvases()).length, 1);
    },
  },
  {
    id: 'image-sepia',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.run();
      assert.equal((await t.canvases()).length, 1);
    },
  },
  {
    id: 'image-pixelate',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('block', '20');
      await t.run();
      const size = imageSize((await only(t)).bytes);
      assert.deepEqual([size.w, size.h], [800, 600]);
    },
  },
  {
    id: 'image-info',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.run();
      const kv = await t.kv();
      assert.equal(kv.Width, '800 px');
      assert.equal(kv.Height, '600 px');
      assert.equal(kv['Aspect ratio'], '4:3');
    },
  },
  {
    id: 'image-palette',
    async run(t) {
      await up(t, 'photo.jpg');
      await t.setOpt('count', '5');
      await t.run();
      const text = await t.text();
      const hexes = text.match(/#[0-9a-f]{6}/gi) || [];
      assert.equal(hexes.length, 5);
    },
  },
  {
    id: 'favicon-generator',
    async run(t) {
      await up(t, 'photo.png');
      await t.run();
      const dl = await only(t);
      assert.match(dl.filename, /\.zip$/);
      const entries = unzipSync(new Uint8Array(dl.bytes));
      const names = Object.keys(entries);
      assert.ok(names.includes('favicon.ico'));
      assert.ok(names.includes('favicon-512x512.png'));
      assert.ok(names.includes('favicon-32x32.png'));
      const icoBytes = Buffer.from(entries['favicon.ico']);
      assert.equal(icoBytes.readUInt16LE(2), 1, 'ICO type');
      assert.equal(icoBytes.readUInt16LE(4), 3, 'three sizes in the ICO');
      assert.equal(imageSize(Buffer.from(entries['favicon-512x512.png'])).w, 512);
    },
  },
  {
    id: 'image-to-base64',
    async run(t) {
      await up(t, 'photo.png');
      await t.run();
      const text = await t.text();
      assert.match(text, /^data:image\/png;base64,/);
      const b64 = text.split(',')[1];
      const bytes = Buffer.from(b64, 'base64');
      assert.equal(bytes.slice(0, 8).toString('hex'), '89504e470d0a1a0a');
      const { readFileSync } = await import('node:fs');
      const original = readFileSync(join(FIX, 'photo.png'));
      assert.equal(bytes.length, original.length, 'same bytes as the original PNG');
      assert.ok(bytes.equals(original), 'byte-identical');
    },
  },
  {
    id: 'base64-to-image',
    async run(t) {
      const b64 = (await import('node:fs')).readFileSync(join(FIX, 'photo.png')).toString('base64');
      await t.setValue('[data-input]', `data:image/png;base64,${b64}`);
      await t.run();
      const imgs = await t.images();
      assert.deepEqual(imgs[0], { w: 400, h: 300 });
      const dl = await only(t);
      const { readFileSync } = await import('node:fs');
      assert.ok(dl.bytes.equals(readFileSync(join(FIX, 'photo.png'))));
    },
  },
];

export default specs;
