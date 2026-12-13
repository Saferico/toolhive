/* tools/image/filters.mjs — colour and blur effects drawn with canvas filters. */
import { makeCanvas } from '../../assets/js/kit.js';
import { imageTool, F, fitCanvas, outName } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Preview updates when you press the button', 'تظهر المعاينة بعد الضغط على الزر'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Apply', 'تطبيق'),
};

function filterTool({ filter, extraOptions = [], label }) {
  return imageTool({
    strings: { ...S, amount: F('Amount', 'المقدار'), done: F('{name} applied', 'تم تطبيق {name}') },
    options: [...extraOptions],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.filter = typeof filter === 'function' ? filter(o) : filter;
      g.drawImage(img, 0, 0);
      return { canvas, name: outName(file, `-${label}`, 'png'), note: ctx.s('done', { name: label }) };
    },
  });
}

export const tools = {
  'image-grayscale': filterTool({ filter: 'grayscale(1)', label: 'grayscale' }),
  'image-invert': filterTool({ filter: 'invert(1)', label: 'inverted' }),
  'image-blur': filterTool({
    label: 'blur',
    filter: (o) => `blur(${Number(o.radius) || 4}px)`,
    extraOptions: [{ name: 'radius', type: 'number', value: 6, min: 0, max: 100, label: F('Blur radius (px)', 'نصف قطر التمويه (بكسل)') }],
  }),
  'image-brightness': filterTool({
    label: 'brightness',
    filter: (o) => `brightness(${Number(o.brightness) || 100}%) contrast(${Number(o.contrast) || 100}%)`,
    extraOptions: [
      { name: 'brightness', type: 'number', value: 110, min: 0, max: 300, label: F('Brightness (%)', 'السطوع (%)') },
      { name: 'contrast', type: 'number', value: 110, min: 0, max: 300, label: F('Contrast (%)', 'التباين (%)') },
    ],
  }),
  'image-saturate': filterTool({
    label: 'saturation',
    filter: (o) => `saturate(${Number(o.amount) || 150}%)`,
    extraOptions: [{ name: 'amount', type: 'number', value: 150, min: 0, max: 400, label: F('Saturation (%)', 'التشبع (%)') }],
  }),
  'image-sepia': filterTool({
    label: 'sepia',
    filter: (o) => `sepia(${Number(o.amount) || 100}%)`,
    extraOptions: [{ name: 'amount', type: 'number', value: 90, min: 0, max: 100, label: F('Strength (%)', 'القوة (%)') }],
  }),
  'image-pixelate': imageTool({
    strings: { ...S, block: F('Block size (px)', 'حجم المربع (بكسل)'), done: F('Pixelated', 'تم الترميز') },
    options: [{ name: 'block', type: 'number', value: 12, min: 2, max: 200, label: F('Block size (px)', 'حجم المربع (بكسل)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const b = Math.max(2, Number(o.block) || 12);
      const small = makeCanvas(Math.ceil(img.naturalWidth / b), Math.ceil(img.naturalHeight / b));
      const sg = small.getContext('2d');
      sg.drawImage(img, 0, 0, small.width, small.height);
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(small, 0, 0, canvas.width, canvas.height);
      return { canvas, name: outName(file, '-pixelated', 'png'), note: ctx.s('done') };
    },
  }),
};
