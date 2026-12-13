/* tools/image/convert.mjs — format conversion with canvas. */
import { fitCanvas, outName, imageTool, F } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('Converted in the browser, never uploaded', 'يُحوَّل في المتصفح ولا يُرفع'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Convert', 'تحويل'),
};

function convertTool({ type, ext, label, quality = 0.92, bg = '#ffffff', accept = 'image/*', extraOptions = [] }) {
  return imageTool({
    accept,
    strings: { ...S, quality: F('Quality', 'الجودة'), bg: F('Background for transparency', 'خلفية الشفافية'), size: F('Output size (px)', 'المقاس الناتج (بكسل)'), done: F('Converted to {t}', 'تم التحويل إلى {t}') },
    options: [
      ...extraOptions,
      ...(type === 'image/jpeg' || type === 'image/webp'
        ? [{ name: 'quality', type: 'number', value: quality, min: 0.1, max: 1, step: 0.05, label: F('Quality', 'الجودة') }] : []),
      ...(type === 'image/jpeg' ? [{ name: 'bg', type: 'color', value: bg, label: F('Background for transparency', 'خلفية الشفافية') }] : []),
    ],
    async run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const size = Number(o.size) || 0;
      const scale = size ? size / Math.max(img.naturalWidth, img.naturalHeight) : 1;
      const canvas = fitCanvas(img, Math.round(img.naturalWidth * scale), Math.round(img.naturalHeight * scale), type === 'image/jpeg' ? (o.bg || bg) : null);
      const blob = await new Promise((r) => canvas.toBlob(r, type, Number(o.quality) || quality));
      if (!blob) throw new Error('this browser cannot encode ' + type);
      return { blob, type, name: outName(file, '', ext), note: ctx.s('done', { t: label }) };
    },
  });
}

const fmt = (v) => v;

export const tools = {
  'image-convert': imageTool({
    strings: { ...S, format: F('Target format', 'الصيغة الهدف'), quality: F('Quality', 'الجودة'), bg: F('Background for transparency', 'خلفية الشفافية'), done: F('Converted to {t}', 'تم التحويل إلى {t}') },
    options: [
      { name: 'format', type: 'select', value: 'image/png', label: F('Target format', 'الصيغة الهدف'), options: [
        { value: 'image/png', label: 'PNG' }, { value: 'image/jpeg', label: 'JPEG' }, { value: 'image/webp', label: 'WebP' }] },
      { name: 'quality', type: 'number', value: 0.9, min: 0.1, max: 1, step: 0.05, label: F('Quality', 'الجودة') },
      { name: 'bg', type: 'color', value: '#ffffff', label: F('Background for transparency', 'خلفية الشفافية') },
    ],
    async run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const type = o.format;
      const ext = type === 'image/jpeg' ? 'jpg' : type === 'image/webp' ? 'webp' : 'png';
      const canvas = fitCanvas(img, img.naturalWidth, img.naturalHeight, type === 'image/jpeg' ? o.bg : null);
      const blob = await new Promise((r) => canvas.toBlob(r, type, Number(o.quality) || 0.9));
      return { blob, type, name: outName(file, '', ext), note: ctx.s('done', { t: ext.toUpperCase() }) };
    },
  }),
  'png-to-jpg': convertTool({ type: 'image/jpeg', ext: 'jpg', label: 'JPG', accept: 'image/png,.png' }),
  'jpg-to-png': convertTool({ type: 'image/png', ext: 'png', label: 'PNG', accept: 'image/jpeg,.jpg,.jpeg' }),
  'png-to-webp': convertTool({ type: 'image/webp', ext: 'webp', label: 'WebP', quality: 0.85, accept: 'image/png,.png' }),
  'jpg-to-webp': convertTool({ type: 'image/webp', ext: 'webp', label: 'WebP', quality: 0.85, accept: 'image/jpeg,.jpg,.jpeg' }),
  'webp-to-png': convertTool({ type: 'image/png', ext: 'png', label: 'PNG', accept: 'image/webp,.webp' }),
  'webp-to-jpg': convertTool({ type: 'image/jpeg', ext: 'jpg', label: 'JPG', accept: 'image/webp,.webp' }),
  'bmp-to-png': convertTool({ type: 'image/png', ext: 'png', label: 'PNG', accept: 'image/bmp,.bmp' }),
  'svg-to-png': convertTool({
    type: 'image/png', ext: 'png', label: 'PNG', accept: 'image/svg+xml,.svg',
    extraOptions: [{ name: 'size', type: 'number', value: 1024, min: 16, max: 8192, label: F('Output size (px)', 'المقاس الناتج (بكسل)') }],
  }),
};
