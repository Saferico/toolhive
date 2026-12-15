/* tools/image/ico.mjs — a multi-size .ico from one image. */
import { makeCanvas, canvasToBlob } from '../../assets/js/kit.js';
import { imageTool, F } from './lib.mjs';

const F2 = F;

export function buildIco(entries) {
  const header = new Uint8Array(6);
  header[2] = 1;
  header[4] = entries.length & 0xff;
  header[5] = (entries.length >> 8) & 0xff;
  const dir = new Uint8Array(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach((e, i) => {
    const at = i * 16;
    dir[at] = e.size >= 256 ? 0 : e.size;
    dir[at + 1] = e.size >= 256 ? 0 : e.size;
    dir[at + 4] = 1;
    dir[at + 6] = 32;
    dir[at + 8] = e.png.length & 0xff;
    dir[at + 9] = (e.png.length >> 8) & 0xff;
    dir[at + 10] = (e.png.length >> 16) & 0xff;
    dir[at + 11] = (e.png.length >> 24) & 0xff;
    dir[at + 12] = offset & 0xff;
    dir[at + 13] = (offset >> 8) & 0xff;
    dir[at + 14] = (offset >> 16) & 0xff;
    dir[at + 15] = (offset >> 24) & 0xff;
    offset += e.png.length;
  });
  const total = offset;
  const out = new Uint8Array(total);
  out.set(header, 0);
  out.set(dir, 6);
  let at = 6 + dir.length;
  for (const e of entries) { out.set(e.png, at); at += e.png.length; }
  return out;
}

export const tools = {
  'image-to-ico': imageTool({
    strings: {
      drop: F2('Choose a square image', 'اختر صورة مربعة'),
      dropHint: F2('Written as a multi-size favicon', 'تُكتب كأيقونة بأحجام متعددة'),
      noFile: F2('Choose an image first', 'اختر صورة أولاً'),
      run: F2('Make the icon', 'أنشئ الأيقونة'),
      done: F2('{n} sizes in one .ico', '{n} حجماً في ملف واحد'),
      sizes: F2('Sizes', 'الأحجام'),
      bytes: F2('File size', 'حجم الملف'),
      square: F2('Square', 'مربع'),
    },
    run(imgs, o, env, ctx) {
      const { img } = imgs[0];
      return (async () => {
        const sizes = [16, 32, 48, 64];
        const entries = [];
        for (const size of sizes) {
          const canvas = makeCanvas(size, size);
          const g = canvas.getContext('2d');
          g.imageSmoothingQuality = 'high';
          const side = Math.min(img.naturalWidth, img.naturalHeight);
          const sx = (img.naturalWidth - side) / 2;
          const sy = (img.naturalHeight - side) / 2;
          g.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          const blob = await canvasToBlob(canvas, 'image/png');
          entries.push({ size, png: new Uint8Array(await blob.arrayBuffer()) });
        }
        const ico = buildIco(entries);
        return {
          blob: new Blob([ico], { type: 'image/x-icon' }),
          name: 'favicon.ico',
          note: ctx.s('done', { n: sizes.length }),
          kv: [
            [ctx.s('sizes'), sizes.join(', ')],
            [ctx.s('bytes'), `${ico.length} B`],
            [ctx.s('square'), img.naturalWidth === img.naturalHeight ? 'yes' : 'cropped'],
          ],
        };
      })();
    },
  }),
};

export default tools;
