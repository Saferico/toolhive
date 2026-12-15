/* tools/image/effects6.mjs — feather the edges of an image to transparent. */
import { makeCanvas } from '../../assets/js/kit.js';
import { imageTool, F, outName } from './lib.mjs';

export const tools = {
  'image-feather-edges': imageTool({
    strings: {
      drop: F('Choose an image', 'اختر صورة'),
      dropHint: F('Processed in the page, never uploaded', 'تُعالج داخل الصفحة ولا تُرفع أبداً'),
      noFile: F('Choose an image first', 'اختر صورة أولاً'),
      run: F('Feather the edges', 'نعّم الحواف'),
      width: F('Feather width (px)', 'عرض التنعيم (بكسل)'),
      done: F('Edges faded', 'خفت الحواف'),
    },
    options: [{ name: 'width', type: 'number', value: 24, min: 1, max: 400, label: F('Feather width (px)', 'عرض التنعيم (بكسل)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const feather = Math.max(1, Math.min(Number(o.width) || 24, Math.min(w, h) / 2));
      const data = g.getImageData(0, 0, w, h);
      const px = data.data;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
          if (edge >= feather) continue;
          const fade = Math.max(0, edge / feather);
          const i = (y * w + x) * 4;
          px[i + 3] = Math.round(px[i + 3] * fade);
        }
      }
      g.putImageData(data, 0, 0);
      return { canvas, name: outName(file, '-feathered', 'png'), note: ctx.s('done') };
    },
  }),
};
