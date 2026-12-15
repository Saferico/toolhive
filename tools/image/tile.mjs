/* tools/image/tile.mjs — repeat an image, or cut it into a grid of tiles. */
import { makeCanvas, canvasToBlob } from '../../assets/js/kit.js';
import { imageTool, F, outName } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Processed in the page, never uploaded', 'تُعالج داخل الصفحة ولا تُرفع أبداً'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Apply', 'تطبيق'),
};

export const tools = {
  'image-tile': imageTool({
    strings: { ...S, across: F('Times across', 'مرات أفقياً'), down: F('Times down', 'مرات رأسياً'), done: F('Tiled {a} by {b}', 'كررت {a} في {b}') },
    options: [
      { name: 'across', type: 'number', value: 3, min: 1, max: 20, label: F('Times across', 'مرات أفقياً') },
      { name: 'down', type: 'number', value: 3, min: 1, max: 20, label: F('Times down', 'مرات رأسياً') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const across = Math.max(1, Math.min(20, Number(o.across) || 3));
      const down = Math.max(1, Math.min(20, Number(o.down) || 3));
      const canvas = makeCanvas(img.naturalWidth * across, img.naturalHeight * down);
      const g = canvas.getContext('2d');
      for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) g.drawImage(img, x * img.naturalWidth, y * img.naturalHeight);
      return { canvas, name: outName(file, `-tile${across}x${down}`, 'png'), note: ctx.s('done', { a: across, b: down }) };
    },
  }),
  'image-slice-grid': imageTool({
    strings: {
      ...S,
      cols: F('Columns', 'الأعمدة'),
      rows: F('Rows', 'الصفوف'),
      done: F('Cut into {n} tiles', 'قُسّمت إلى {n} مربعاً'),
      tiles: F('Tiles', 'المربعات'),
      each: F('Each tile', 'حجم كل مربع'),
    },
    options: [
      { name: 'cols', type: 'number', value: 3, min: 1, max: 12, label: F('Columns', 'الأعمدة') },
      { name: 'rows', type: 'number', value: 3, min: 1, max: 12, label: F('Rows', 'الصفوف') },
    ],
    async run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const cols = Math.max(1, Math.min(12, Number(o.cols) || 3));
      const rows = Math.max(1, Math.min(12, Number(o.rows) || 3));
      const tw = Math.floor(img.naturalWidth / cols);
      const th = Math.floor(img.naturalHeight / rows);
      const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
      const entries = {};
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tile = makeCanvas(tw, th);
          tile.getContext('2d').drawImage(img, c * tw, r * th, tw, th, 0, 0, tw, th);
          const blob = await canvasToBlob(tile, 'image/png');
          entries[`tile-${r + 1}-${c + 1}.png`] = new Uint8Array(await blob.arrayBuffer());
        }
      }
      const zipped = zipSync(entries, { level: 0 });
      const base = String(file.name || 'image').replace(/\.[^.]+$/, '');
      return {
        blob: new Blob([zipped], { type: 'application/zip' }),
        name: `${base}-tiles.zip`,
        note: ctx.s('done', { n: cols * rows }),
        kv: [[ctx.s('tiles'), String(cols * rows)], [ctx.s('each'), `${tw} × ${th} px`]],
      };
    },
  }),
};

export default tools;
