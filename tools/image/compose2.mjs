/* tools/image/compose2.mjs — arrange: transparency, grids, circles, frames, text, padding, fit, ASCII. */
import { mountImageTool, canvasToBlob, makeCanvas, downloadName } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

async function save(canvas, ctx, name) {
  const blob = await canvasToBlob(canvas);
  return { downloads: [{ blob, name }], note: ctx.s('done'), image: { blob, alt: name } };
}

const base = (strings, options) => ({
  strings: {
    drop: F('Choose an image', 'اختر صورة'),
    dropHint: F('Edited in the page, nothing uploaded', 'تُعدّل داخل الصفحة ولا تُرسل'),
    noFile: F('Choose an image first', 'اختر صورة أولاً'),
    run: F('Apply', 'طبّق'),
    done: F('Done', 'تم'),
    ...strings,
  },
  options,
});

export const tools = {
  'image-opacity': {
    ...base({ opacity: F('Opacity percent', 'نسبة العتامة'), bg: F('Background colour', 'لون الخلفية'), note: F('Opacity applied', 'تم تطبيق الشفافية') }, [
      { name: 'opacity', type: 'number', value: '60', min: '0', max: '100', label: F('Opacity percent', 'نسبة العتامة') },
      { name: 'bg', type: 'color', value: '#ffffff', label: F('Background colour', 'لون الخلفية') },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const { file, img } = imgs[0];
          const w = img.naturalWidth, h = img.naturalHeight;
          const c = makeCanvas(w, h);
          const g = c.getContext('2d');
          g.fillStyle = String(o.bg || '#ffffff');
          g.fillRect(0, 0, w, h);
          g.globalAlpha = Math.min(100, Math.max(0, Number(o.opacity || 60))) / 100;
          g.drawImage(img, 0, 0);
          return save(c, ctx, downloadName(file.name, 'png'));
        },
      });
    },
  },

  'image-collage': {
    ...base({ cols: F('Columns', 'الأعمدة'), gap: F('Gap in pixels', 'الفاصل بالبكسل'), bg: F('Background', 'الخلفية') }, [
      { name: 'cols', type: 'number', value: '2', min: '1', max: '8', label: F('Columns', 'الأعمدة') },
      { name: 'gap', type: 'number', value: '8', min: '0', max: '100', label: F('Gap in pixels', 'الفاصل بالبكسل') },
      { name: 'bg', type: 'color', value: '#ffffff', label: F('Background', 'الخلفية') },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        multiple: true,
        dropLabel: F('Choose the images for the grid', 'اختر صور الشبكة').en,
        dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const cols = Math.min(8, Math.max(1, Number(o.cols || 2)));
          const gap = Math.min(100, Math.max(0, Number(o.gap || 8)));
          const cell = Math.max(...imgs.map(({ img }) => Math.max(img.naturalWidth, img.naturalHeight)));
          const rows = Math.ceil(imgs.length / cols);
          const size = cell * cols + gap * (cols + 1);
          const height = cell * rows + gap * (rows + 1);
          const c = makeCanvas(size, height);
          const g = c.getContext('2d');
          g.fillStyle = String(o.bg || '#ffffff');
          g.fillRect(0, 0, size, height);
          imgs.forEach(({ img }, i) => {
            const col = i % cols, row = Math.floor(i / cols);
            const x = gap + col * (cell + gap), y = gap + row * (cell + gap);
            const scale = Math.min(cell / img.naturalWidth, cell / img.naturalHeight);
            const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
            g.drawImage(img, x + (cell - w) / 2, y + (cell - h) / 2, w, h);
          });
          return save(c, ctx, 'collage.png');
        },
      });
    },
  },

  'image-crop-circle': {
    ...base({ note: F('Cropped to a circle', 'تم القص إلى دائرة') }, []),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        async run(imgs) {
          const { file, img } = imgs[0];
          const side = Math.min(img.naturalWidth, img.naturalHeight);
          const c = makeCanvas(side, side);
          const g = c.getContext('2d');
          g.beginPath();
          g.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
          g.closePath();
          g.clip();
          g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, side, side);
          return save(c, ctx, downloadName(file.name, 'png'));
        },
      });
    },
  },

  'image-polaroid': {
    ...base({ border: F('Border in pixels', 'الإطار بالبكسل'), bottom: F('Extra space at the bottom', 'مساحة إضافية أسفل'), note: F('Framed', 'تم التأطير') }, [
      { name: 'border', type: 'number', value: '24', min: '0', max: '200', label: F('Border in pixels', 'الإطار بالبكسل') },
      { name: 'bottom', type: 'number', value: '60', min: '0', max: '400', label: F('Extra space at the bottom', 'مساحة إضافية أسفل') },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const { file, img } = imgs[0];
          const b = Math.min(200, Math.max(0, Number(o.border || 24)));
          const extra = Math.min(400, Math.max(0, Number(o.bottom || 60)));
          const w = img.naturalWidth + b * 2, h = img.naturalHeight + b + extra;
          const c = makeCanvas(w, h);
          const g = c.getContext('2d');
          g.fillStyle = '#ffffff';
          g.fillRect(0, 0, w, h);
          g.drawImage(img, b, b);
          return save(c, ctx, downloadName(file.name, 'png'));
        },
      });
    },
  },

  'image-text-overlay': {
    ...base({ text: F('Text to draw', 'النص المطلوب كتابته'), size: F('Font size', 'حجم الخط'), colour: F('Text colour', 'لون النص'), where: F('Where', 'الموضع'), bl: F('Bottom left', 'أسفل يسار'), br: F('Bottom right', 'أسفل يمين'), tl: F('Top left', 'أعلى يسار'), tr: F('Top right', 'أعلى يمين'), center: F('Centre', 'الوسط'), note: F('Text added', 'تمت إضافة النص') }, [
      { name: 'text', type: 'text', value: '', label: F('Text to draw', 'النص المطلوب كتابته') },
      { name: 'size', type: 'number', value: '48', min: '8', max: '400', label: F('Font size', 'حجم الخط') },
      { name: 'colour', type: 'color', value: '#ffffff', label: F('Text colour', 'لون النص') },
      { name: 'where', type: 'select', value: 'br', label: F('Where', 'الموضع'), options: [{ value: 'bl', label: F('Bottom left', 'أسفل يسار') }, { value: 'br', label: F('Bottom right', 'أسفل يمين') }, { value: 'tl', label: F('Top left', 'أعلى يسار') }, { value: 'tr', label: F('Top right', 'أعلى يمين') }, { value: 'center', label: F('Centre', 'الوسط') }] },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const text = String(o.text || '').trim();
          if (!text) throw new Error(ctx.s('text'));
          const { file, img } = imgs[0];
          const w = img.naturalWidth, h = img.naturalHeight;
          const c = makeCanvas(w, h);
          const g = c.getContext('2d');
          g.drawImage(img, 0, 0);
          const size = Math.min(400, Math.max(8, Number(o.size || 48)));
          g.font = `bold ${size}px system-ui, sans-serif`;
          g.fillStyle = String(o.colour || '#ffffff');
          g.shadowColor = 'rgba(0,0,0,0.45)';
          g.shadowBlur = Math.round(size / 6);
          const pad = Math.round(size * 0.4);
          const where = o.where || 'br';
          g.textBaseline = 'top';
          const tw = g.measureText(text).width;
          const x = where === 'bl' || where === 'tl' ? pad : where === 'center' ? (w - tw) / 2 : w - tw - pad;
          const y = where === 'tl' || where === 'tr' ? pad : where === 'center' ? (h - size) / 2 : h - size - pad;
          g.fillText(text, x, y);
          return save(c, ctx, downloadName(file.name, 'png'));
        },
      });
    },
  },

  'image-square-pad': {
    ...base({ bg: F('Padding colour', 'لون الحشو'), note: F('Padded to a square', 'تم الحشو إلى مربع') }, [
      { name: 'bg', type: 'color', value: '#ffffff', label: F('Padding colour', 'لون الحشو') },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const { file, img } = imgs[0];
          const side = Math.max(img.naturalWidth, img.naturalHeight);
          const c = makeCanvas(side, side);
          const g = c.getContext('2d');
          g.fillStyle = String(o.bg || '#ffffff');
          g.fillRect(0, 0, side, side);
          g.drawImage(img, (side - img.naturalWidth) / 2, (side - img.naturalHeight) / 2);
          return save(c, ctx, downloadName(file.name, 'png'));
        },
      });
    },
  },

  'image-fit': {
    ...base({ width: F('Maximum width', 'أقصى عرض'), height: F('Maximum height', 'أقصى ارتفاع'), bg: F('Background', 'الخلفية') }, [
      { name: 'width', type: 'number', value: '1200', min: '16', max: '8000', label: F('Maximum width', 'أقصى عرض') },
      { name: 'height', type: 'number', value: '1200', min: '16', max: '8000', label: F('Maximum height', 'أقصى ارتفاع') },
      { name: 'bg', type: 'color', value: '#ffffff', label: F('Background', 'الخلفية') },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const { file, img } = imgs[0];
          const maxW = Math.min(8000, Math.max(16, Number(o.width || 1200)));
          const maxH = Math.min(8000, Math.max(16, Number(o.height || 1200)));
          const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));
          const c = makeCanvas(w, h);
          const g = c.getContext('2d');
          g.fillStyle = String(o.bg || '#ffffff');
          g.fillRect(0, 0, w, h);
          g.imageSmoothingQuality = 'high';
          g.drawImage(img, 0, 0, w, h);
          return save(c, ctx, downloadName(file.name, 'png'));
        },
      });
    },
  },

  'image-gradient-overlay': {
    ...base({ colour: F('Gradient colour', 'لون التدرج'), strength: F('Strength 0 to 100', 'القوة من 0 إلى 100'), where: F('Fade from', 'التدرج من'), bottom: F('Bottom', 'الأسفل'), top: F('Top', 'الأعلى'), note: F('Gradient added', 'تمت إضافة التدرج') }, [
      { name: 'colour', type: 'color', value: '#000000', label: F('Gradient colour', 'لون التدرج') },
      { name: 'strength', type: 'number', value: '70', min: '0', max: '100', label: F('Strength', 'القوة') },
      { name: 'where', type: 'select', value: 'bottom', label: F('Fade from', 'التدرج من'), options: [{ value: 'bottom', label: F('Bottom', 'الأسفل') }, { value: 'top', label: F('Top', 'الأعلى') }] },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const { file, img } = imgs[0];
          const w = img.naturalWidth, h = img.naturalHeight;
          const c = makeCanvas(w, h);
          const g = c.getContext('2d');
          g.drawImage(img, 0, 0);
          const a = Math.min(100, Math.max(0, Number(o.strength || 70))) / 100;
          const hex = String(o.colour || '#000000').replace('#', '');
          const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
          const fromTop = o.where === 'top';
          const grad = g.createLinearGradient(0, fromTop ? 0 : h, 0, fromTop ? h : 0);
          grad.addColorStop(0, `rgba(${rgb.join(',')},${a})`);
          grad.addColorStop(1, `rgba(${rgb.join(',')},0)`);
          g.fillStyle = grad;
          g.fillRect(0, 0, w, h);
          return save(c, ctx, downloadName(file.name, 'png'));
        },
      });
    },
  },

  'image-ascii': {
    ...base({ width: F('Width in characters', 'العرض بالأحرف'), invert: F('Invert for a dark page', 'اعكس للصفحات الداكنة') }, [
      { name: 'width', type: 'number', value: '80', min: '20', max: '200', label: F('Width in characters', 'العرض بالأحرف') },
      { name: 'invert', type: 'checkbox', value: false, label: F('Invert for a dark page', 'اعكس للصفحات الداكنة') },
    ]),
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        options: this.options,
        async run(imgs, o) {
          const { file, img } = imgs[0];
          const cols = Math.min(200, Math.max(20, Number(o.width || 80)));
          const rows = Math.max(1, Math.round((cols * img.naturalHeight) / img.naturalWidth / 2));
          const c = makeCanvas(cols, rows);
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0, cols, rows);
          const data = g.getImageData(0, 0, cols, rows).data;
          const ramp = (o.invert ? '@%#*+=-:. ' : ' .:-=+*#%@').split('');
          const lines = [];
          for (let y = 0; y < rows; y++) {
            let line = '';
            for (let x = 0; x < cols; x++) {
              const i = (y * cols + x) * 4;
              const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
              line += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
            }
            lines.push(line);
          }
          const text = lines.join('\n');
          const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
          return { text, note: ctx.s('done'), downloads: [{ blob, name: downloadName(file.name, 'txt') }] };
        },
      });
    },
  },
};

export default tools;
