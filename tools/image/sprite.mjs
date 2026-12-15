/* tools/image/sprite.mjs — several images as one sprite sheet, with the CSS positions. */
import { makeCanvas, canvasToBlob } from '../../assets/js/kit.js';
import { imageTool, F } from './lib.mjs';

const S = {
  drop: F('Choose the images', 'اختر الصور'),
  dropHint: F('One sheet plus the CSS positions for each image', 'ورقة واحدة مع مواضع CSS لكل صورة'),
  noFile: F('Choose at least one image', 'اختر صورة واحدة على الأقل'),
  run: F('Build the sheet', 'أنشئ الورقة'),
};

export const tools = {
  'image-sprite': imageTool({
    strings: {
      ...S,
      cols: F('Columns', 'الأعمدة'),
      done: F('{n} images on one sheet', '{n} صورة في ورقة واحدة'),
      images: F('Images', 'الصور'),
      sheet: F('Sheet size', 'حجم الورقة'),
      cell: F('Cell size', 'حجم الخلية'),
    },
    multiple: true,
    options: [{ name: 'cols', type: 'number', value: 4, min: 1, max: 12, label: F('Columns', 'الأعمدة') }],
    async run(imgs, o, env, ctx) {
      const cols = Math.max(1, Math.min(12, Number(o.cols) || 4));
      const cellW = Math.max(...imgs.map((i) => i.img.naturalWidth));
      const cellH = Math.max(...imgs.map((i) => i.img.naturalHeight));
      const rows = Math.ceil(imgs.length / cols);
      const canvas = makeCanvas(cellW * cols, cellH * rows);
      const g = canvas.getContext('2d');
      const rowsOut = [];
      imgs.forEach((item, i) => {
        const x = (i % cols) * cellW;
        const y = Math.floor(i / cols) * cellH;
        g.drawImage(item.img, x, y);
        rowsOut.push([item.file.name, `${x}px ${y}px`, `${item.img.naturalWidth}×${item.img.naturalHeight}`]);
      });
      return {
        canvas,
        name: 'sprite.png',
        note: ctx.s('done', { n: imgs.length }),
        table: { headers: ['image', 'background-position', 'size'], rows: rowsOut },
        kv: [
          [ctx.s('images'), String(imgs.length)],
          [ctx.s('sheet'), `${canvas.width} × ${canvas.height} px`],
          [ctx.s('cell'), `${cellW} × ${cellH} px`],
        ],
      };
    },
  }),
};

export default tools;
