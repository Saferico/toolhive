/* tests/specs/fx.mjs — trim, threshold, sharpen on real pixels. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'image-trim', async run(t) {
    await t.open('image-trim');
    await t.upload('[data-input="file"]', 'bordered.png');
    await t.run();
    const kv = await t.kv();
    assert.equal(kv.Original, '400 × 300');
    assert.equal(kv['Trimmed to'], '300 × 200');
    const imgs = await t.images();
    assert.deepEqual(imgs, [{ w: 300, h: 200 }]);
    const dl = await t.downloads();
    assert.equal(dl.length, 1);
    assert.equal(dl[0].filename, 'trimmed-300x200.png');
    await t.shot('image-trim');
  } },

  { id: 'image-threshold', async run(t) {
    await t.open('image-threshold');
    await t.upload('[data-input="file"]', 'plan-photo.jpg');
    await t.setOpt('level', 128);
    await t.run();
    const imgs = await t.images();
    assert.equal(imgs.length, 1);
    const pure = await t.page.evaluate(() => {
      const img = document.querySelector('[data-output-image]');
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let other = 0, black = 0, white = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gg = d[i + 1], b = d[i + 2];
        if (r !== gg || gg !== b) other += 1;
        else if (r === 0) black += 1;
        else if (r === 255) white += 1;
        else other += 1;
      }
      return { other, black, white };
    });
    assert.equal(pure.other, 0, 'every pixel must be pure black or pure white');
    assert.ok(pure.black > 0 && pure.white > 0, 'a photo should produce both black and white pixels');
    const kv = await t.kv();
    assert.equal(kv['Black pixels'], `${pure.black} (${Math.round((pure.black / (pure.black + pure.white)) * 100)}%)`);
    await t.shot('image-threshold');
  } },

  { id: 'image-sharpen', async run(t) {
    await t.open('image-sharpen');
    await t.upload('[data-input="file"]', 'plan-photo.jpg');
    await t.setOpt('amount', 1);
    await t.run();
    const imgs = await t.images();
    assert.deepEqual(imgs, [{ w: 2808, h: 2288 }]);
    const kv = await t.kv();
    assert.equal(kv.Size, '2808 × 2288');
    const pct = Number((kv['Pixels changed'] || '').match(/(\d+)%/)[1]);
    assert.ok(pct > 30, `sharpening should touch most edge pixels, got ${pct}%`);
    const dl = await t.downloads();
    assert.equal(dl[0].filename, 'sharpened-1.jpg');
    assert.ok(dl[0].size < 4_000_000, `a JPEG result should be reasonable, got ${dl[0].size} bytes`);
    await t.shot('image-sharpen');
  } },
];
