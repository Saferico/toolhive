/* tools/image/transform.mjs — geometry and layout for single images. */
import { makeCanvas } from '../../assets/js/kit.js';
import { imageTool, F, L, fitCanvas, cropCanvas, outName } from './lib.mjs';

const S = {
  drop: F('Choose an image', 'اختر صورة'),
  dropHint: F('JPG, PNG, WebP, GIF, BMP, SVG · stays on your device', 'JPG وPNG وWebP وGIF وBMP وSVG · تبقى على جهازك'),
  noFile: F('Choose an image first', 'اختر صورة أولاً'),
  run: F('Run', 'تشغيل'),
};

const SOCIAL = {
  'ig-square': ['Instagram post 1080×1080', 1080, 1080],
  'ig-portrait': ['Instagram portrait 1080×1350', 1080, 1350],
  'ig-story': ['Story / Reel 1080×1920', 1080, 1920],
  'x-post': ['X post 1600×900', 1600, 900],
  'fb-post': ['Facebook post 1200×630', 1200, 630],
  'yt-thumb': ['YouTube thumbnail 1280×720', 1280, 720],
  'li-post': ['LinkedIn post 1200×627', 1200, 627],
  'pin': ['Pinterest 1000×1500', 1000, 1500],
};

export const tools = {
  'image-resize': imageTool({
    strings: { ...S, w: F('Width (px)', 'العرض (بكسل)'), h: F('Height (px)', 'الارتفاع (بكسل)'), keep: F('Keep aspect ratio', 'الحفاظ على النسبة'), percent: F('Scale by percent', 'التكبير بالنسبة المئوية'), done: F('Resized to {w} × {h}', 'تم التغيير إلى {w} × {h}') },
    options: [
      { name: 'width', type: 'number', value: 800, min: 1, max: 12000, label: F('Width (px)', 'العرض (بكسل)') },
      { name: 'height', type: 'number', value: 600, min: 1, max: 12000, label: F('Height (px)', 'الارتفاع (بكسل)') },
      { name: 'keep', type: 'checkbox', value: true, label: F('Keep aspect ratio', 'الحفاظ على النسبة') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      let w = Number(o.width) || img.naturalWidth;
      let h = Number(o.height) || img.naturalHeight;
      if (o.keep) {
        const ratio = img.naturalWidth / img.naturalHeight;
        if (Math.abs(w / h - ratio) > 0.001) h = Math.round(w / ratio);
      }
      const canvas = fitCanvas(img, Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
      return {
        canvas, name: outName(file, `-${canvas.width}x${canvas.height}`, 'png'),
        kv: [[ctx.s('w'), String(canvas.width)], [ctx.s('h'), String(canvas.height)]],
        note: ctx.s('done', { w: canvas.width, h: canvas.height }),
      };
    },
  }),

  'image-compress': imageTool({
    strings: { ...S, quality: F('Quality', 'الجودة'), maxw: F('Max width (0 = keep)', 'أقصى عرض (0 = بلا تغيير)'), format: F('Format', 'الصيغة'), done: F('{before} → {after}', 'من {before} إلى {after}') },
    options: [
      { name: 'quality', type: 'number', value: 0.7, min: 0.1, max: 1, step: 0.05, label: F('Quality', 'الجودة') },
      { name: 'maxw', type: 'number', value: 0, min: 0, max: 12000, label: F('Max width (0 = keep)', 'أقصى عرض (0 = بلا تغيير)') },
      { name: 'format', type: 'select', value: 'image/jpeg', label: F('Format', 'الصيغة'), options: [{ value: 'image/jpeg', label: 'JPEG' }, { value: 'image/webp', label: 'WebP' }] },
    ],
    async run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const maxw = Number(o.maxw) || 0;
      const scale = maxw && img.naturalWidth > maxw ? maxw / img.naturalWidth : 1;
      const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
      const canvas = fitCanvas(img, w, h, '#ffffff');
      const type = o.format === 'image/webp' ? 'image/webp' : 'image/jpeg';
      const blob = await new Promise((r) => canvas.toBlob(r, type, Number(o.quality) || 0.7));
      const ext = type === 'image/webp' ? 'webp' : 'jpg';
      const fmt = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(2)} MB`);
      return {
        blob, type, name: outName(file, '-compressed', ext),
        kv: [[ctx.s('quality'), String(o.quality)], [ctx.s('maxw'), `${w} × ${h}`]],
        note: ctx.s('done', { before: fmt(file.size), after: fmt(blob.size) }),
      };
    },
  }),

  'image-crop': imageTool({
    strings: { ...S, ratio: F('Aspect ratio', 'نسبة الأبعاد'), x: F('Left (px)', 'من اليسار (بكسل)'), y: F('Top (px)', 'من الأعلى (بكسل)'), w: F('Width (px)', 'العرض (بكسل)'), h: F('Height (px)', 'الارتفاع (بكسل)'), done: F('Cropped to {w} × {h}', 'تم القص إلى {w} × {h}') },
    options: [
      { name: 'ratio', type: 'select', value: 'free', label: F('Aspect ratio', 'نسبة الأبعاد'), options: [
        { value: 'free', label: F('Free (use the box below)', 'حر (استخدم المربع أدناه)') },
        { value: '1', label: '1:1' }, { value: '1.7778', label: '16:9' }, { value: '1.3333', label: '4:3' },
        { value: '0.8', label: '4:5' }, { value: '0.5625', label: '9:16' }, { value: '1.4142', label: 'A4' }] },
      { name: 'x', type: 'number', value: 0, min: 0, label: F('Left (px)', 'من اليسار (بكسل)') },
      { name: 'y', type: 'number', value: 0, min: 0, label: F('Top (px)', 'من الأعلى (بكسل)') },
      { name: 'w', type: 'number', value: 400, min: 1, label: F('Width (px)', 'العرض (بكسل)') },
      { name: 'h', type: 'number', value: 400, min: 1, label: F('Height (px)', 'الارتفاع (بكسل)') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const W = img.naturalWidth, H = img.naturalHeight;
      let sx, sy, sw, sh;
      if (o.ratio !== 'free') {
        const r = Number(o.ratio);
        if (W / H > r) { sh = H; sw = Math.round(H * r); } else { sw = W; sh = Math.round(W / r); }
        sx = Math.round((W - sw) / 2); sy = Math.round((H - sh) / 2);
      } else {
        sw = Math.min(Number(o.w) || W, W); sh = Math.min(Number(o.h) || H, H);
        sx = Math.max(0, Math.min(Number(o.x) || 0, W - sw)); sy = Math.max(0, Math.min(Number(o.y) || 0, H - sh));
      }
      const canvas = cropCanvas(img, sx, sy, sw, sh);
      return { canvas, name: outName(file, '-cropped', 'png'), note: ctx.s('done', { w: canvas.width, h: canvas.height }) };
    },
  }),

  'image-rotate': imageTool({
    strings: { ...S, angle: F('Angle', 'الزاوية'), done: F('Rotated {a}°', 'تم التدوير {a}°') },
    options: [{ name: 'angle', type: 'select', value: '90', label: F('Angle', 'الزاوية'), options: [
      { value: '90', label: F('90° clockwise', '90° مع عقارب الساعة') }, { value: '180', label: '180°' }, { value: '270', label: F('270° clockwise', '270° مع عقارب الساعة') },
      { value: '15', label: '15°' }, { value: '45', label: '45°' }, { value: '-45', label: '-45°' }] }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const deg = (Number(o.angle) || 0) * Math.PI / 180;
      const W = img.naturalWidth, H = img.naturalHeight;
      const cos = Math.abs(Math.cos(deg)), sin = Math.abs(Math.sin(deg));
      const w = Math.round(W * cos + H * sin), h = Math.round(W * sin + H * cos);
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext('2d');
      g.translate(w / 2, h / 2);
      g.rotate(deg);
      g.drawImage(img, -W / 2, -H / 2);
      return { canvas, name: outName(file, `-rotated`, 'png'), note: ctx.s('done', { a: o.angle }) };
    },
  }),

  'image-flip': imageTool({
    strings: { ...S, dir: F('Direction', 'الاتجاه'), done: F('Flipped', 'تم القلب') },
    options: [{ name: 'dir', type: 'select', value: 'h', label: F('Direction', 'الاتجاه'), options: [
      { value: 'h', label: F('Horizontal', 'أفقي') }, { value: 'v', label: F('Vertical', 'رأسي') }, { value: 'both', label: F('Both', 'الاثنان') }] }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.translate(o.dir === 'v' ? 0 : canvas.width, o.dir === 'h' ? 0 : canvas.height);
      g.scale(o.dir === 'v' ? 1 : -1, o.dir === 'h' ? 1 : -1);
      g.drawImage(img, 0, 0);
      return { canvas, name: outName(file, '-flipped', 'png'), note: ctx.s('done') };
    },
  }),

  'image-watermark': imageTool({
    strings: { ...S, text: F('Text', 'النص'), pos: F('Position', 'الموضع'), size: F('Size (% of width)', 'الحجم (% من العرض)'), color: F('Colour', 'اللون'), opacity: F('Opacity', 'الشفافية'), angle: F('Angle', 'الزاوية'), done: F('Watermark added', 'تمت إضافة العلامة') },
    options: [
      { name: 'text', type: 'text', value: '© your name', label: F('Text', 'النص') },
      { name: 'pos', type: 'select', value: 'br', label: F('Position', 'الموضع'), options: [
        { value: 'br', label: F('Bottom right', 'أسفل اليمين') }, { value: 'bl', label: F('Bottom left', 'أسفل اليسار') },
        { value: 'tr', label: F('Top right', 'أعلى اليمين') }, { value: 'tl', label: F('Top left', 'أعلى اليسار') }, { value: 'c', label: F('Centre', 'الوسط') }] },
      { name: 'size', type: 'number', value: 5, min: 1, max: 40, label: F('Size (% of width)', 'الحجم (% من العرض)') },
      { name: 'color', type: 'color', value: '#ffffff', label: F('Colour', 'اللون') },
      { name: 'opacity', type: 'number', value: 0.75, min: 0.05, max: 1, step: 0.05, label: F('Opacity', 'الشفافية') },
      { name: 'angle', type: 'number', value: 0, min: -90, max: 90, label: F('Angle', 'الزاوية') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const canvas = makeCanvas(img.naturalWidth, img.naturalHeight);
      const g = canvas.getContext('2d');
      g.drawImage(img, 0, 0);
      const size = Math.max(8, Math.round(canvas.width * (Number(o.size) / 100)));
      g.font = `600 ${size}px sans-serif`;
      g.fillStyle = o.color || '#ffffff';
      g.globalAlpha = Number(o.opacity) || 0.75;
      const text = String(o.text || '').slice(0, 120);
      const m = g.measureText(text);
      const pad = Math.round(canvas.width * 0.03);
      let x = pad, y = pad + size;
      if (o.pos.includes('r')) x = canvas.width - m.width - pad;
      if (o.pos.includes('b')) y = canvas.height - pad;
      if (o.pos === 'c') { x = (canvas.width - m.width) / 2; y = canvas.height / 2; }
      g.textBaseline = 'alphabetic';
      g.translate(x, y);
      if (Number(o.angle)) g.rotate(Number(o.angle) * Math.PI / 180);
      g.fillText(text, 0, 0);
      return { canvas, name: outName(file, '-watermarked', 'png'), note: ctx.s('done') };
    },
  }),

  'image-rounded-corners': imageTool({
    strings: { ...S, radius: F('Corner radius (% of short side)', 'نصف قطر الزاوية (% من الضلع الأقصر)'), done: F('Corners rounded', 'تم تدوير الزوايا') },
    options: [{ name: 'radius', type: 'number', value: 12, min: 0, max: 50, label: F('Corner radius (% of short side)', 'نصف قطر الزاوية (% من الضلع الأقصر)') }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const W = img.naturalWidth, H = img.naturalHeight;
      const r = Math.round((Math.min(W, H) * (Number(o.radius) || 0)) / 100);
      const canvas = makeCanvas(W, H);
      const g = canvas.getContext('2d');
      g.beginPath();
      if (g.roundRect) g.roundRect(0, 0, W, H, r); else g.rect(0, 0, W, H);
      g.closePath();
      g.clip();
      g.drawImage(img, 0, 0);
      return { canvas, name: outName(file, '-rounded', 'png'), note: ctx.s('done') };
    },
  }),

  'image-border': imageTool({
    strings: { ...S, width: F('Border width (px)', 'عرض الإطار (بكسل)'), color: F('Border colour', 'لون الإطار'), done: F('Border added', 'تمت إضافة الإطار') },
    options: [
      { name: 'width', type: 'number', value: 24, min: 0, max: 400, label: F('Border width (px)', 'عرض الإطار (بكسل)') },
      { name: 'color', type: 'color', value: '#111111', label: F('Border colour', 'لون الإطار') },
    ],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const b = Math.max(0, Number(o.width) || 0);
      const canvas = makeCanvas(img.naturalWidth + b * 2, img.naturalHeight + b * 2);
      const g = canvas.getContext('2d');
      g.fillStyle = o.color || '#111111';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, b, b);
      return { canvas, name: outName(file, '-framed', 'png'), note: ctx.s('done') };
    },
  }),

  'image-split': imageTool({
    strings: { ...S, cols: F('Columns', 'الأعمدة'), rows: F('Rows', 'الصفوف'), done: F('Split into {n} tiles', 'تم التقسيم إلى {n} جزء') },
    options: [
      { name: 'cols', type: 'number', value: 3, min: 1, max: 10, label: F('Columns', 'الأعمدة') },
      { name: 'rows', type: 'number', value: 3, min: 1, max: 10, label: F('Rows', 'الصفوف') },
    ],
    async run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const cols = Math.max(1, Number(o.cols) || 1), rows = Math.max(1, Number(o.rows) || 1);
      const tw = Math.floor(img.naturalWidth / cols), th = Math.floor(img.naturalHeight / rows);
      const { zipSync } = await import('../../assets/vendor/fflate.esm.js');
      const entries = {};
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = cropCanvas(img, c * tw, r * th, tw, th);
          const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
          entries[`tile-r${r + 1}c${c + 1}.png`] = new Uint8Array(await blob.arrayBuffer());
        }
      }
      const zip = zipSync(entries, { level: 0 });
      const blob = new Blob([zip], { type: 'application/zip' });
      const preview = cropCanvas(img, 0, 0, tw, th);
      return {
        canvas: preview, name: `${String(file.name).replace(/\.[^.]+$/, '')}-tiles.zip`,
        blob, noPreview: false, type: 'image/png',
        note: ctx.s('done', { n: cols * rows }),
      };
    },
  }),

  'image-combine': imageTool({
    multiple: true,
    strings: { ...S, dir: F('Direction', 'الاتجاه'), gap: F('Gap (px)', 'الفراغ (بكسل)'), bg: F('Background', 'الخلفية'), done: F('Combined {n} images', 'تم دمج {n} صورة') },
    options: [
      { name: 'dir', type: 'select', value: 'h', label: F('Direction', 'الاتجاه'), options: [{ value: 'h', label: F('Side by side', 'جنباً إلى جنب') }, { value: 'v', label: F('Stacked', 'فوق بعضها') }] },
      { name: 'gap', type: 'number', value: 0, min: 0, max: 200, label: F('Gap (px)', 'الفراغ (بكسل)') },
      { name: 'bg', type: 'color', value: '#ffffff', label: F('Background', 'الخلفية') },
    ],
    run(imgs, o, env, ctx) {
      const gap = Number(o.gap) || 0;
      const horiz = o.dir === 'h';
      const unit = horiz ? Math.min(...imgs.map((i) => i.img.naturalHeight)) : Math.min(...imgs.map((i) => i.img.naturalWidth));
      const sizes = imgs.map(({ img }) => {
        const s = horiz ? unit / img.naturalHeight : unit / img.naturalWidth;
        return { w: Math.round(img.naturalWidth * s), h: Math.round(img.naturalHeight * s) };
      });
      const total = sizes.reduce((a, s) => a + (horiz ? s.w : s.h), 0) + gap * (imgs.length - 1);
      const canvas = makeCanvas(horiz ? total : unit, horiz ? unit : total);
      const g = canvas.getContext('2d');
      g.fillStyle = o.bg || '#ffffff';
      g.fillRect(0, 0, canvas.width, canvas.height);
      let pos = 0;
      imgs.forEach(({ img }, i) => {
        if (horiz) { g.drawImage(img, pos, 0, sizes[i].w, sizes[i].h); pos += sizes[i].w + gap; }
        else { g.drawImage(img, 0, pos, sizes[i].w, sizes[i].h); pos += sizes[i].h + gap; }
      });
      return { canvas, name: 'combined.png', note: ctx.s('done', { n: imgs.length }) };
    },
  }),

  'image-social-crop': imageTool({
    strings: { ...S, preset: F('Size', 'المقاس'), done: F('Cropped to {w} × {h}', 'تم القص إلى {w} × {h}') },
    options: [{ name: 'preset', type: 'select', value: 'ig-square', label: F('Size', 'المقاس'), options: Object.entries(SOCIAL).map(([v, [label]]) => ({ value: v, label })) }],
    run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const [, W, H] = SOCIAL[o.preset] || SOCIAL['ig-square'];
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const sw = W / scale, sh = H / scale;
      const canvas = cropCanvas(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh);
      const out = fitCanvas(canvas, W, H);
      return { canvas: out, name: outName(file, `-${o.preset}`, 'png'), note: ctx.s('done', { w: W, h: H }) };
    },
  }),

  'image-optimize': imageTool({
    strings: { ...S, maxw: F('Max width (px)', 'أقصى عرض (بكسل)'), quality: F('Quality', 'الجودة'), done: F('{before} → {after}', 'من {before} إلى {after}') },
    options: [
      { name: 'maxw', type: 'number', value: 1600, min: 16, max: 8000, label: F('Max width (px)', 'أقصى عرض (بكسل)') },
      { name: 'quality', type: 'number', value: 0.8, min: 0.2, max: 1, step: 0.05, label: F('Quality', 'الجودة') },
    ],
    async run(imgs, o, env, ctx) {
      const { file, img } = imgs[0];
      const maxw = Number(o.maxw) || img.naturalWidth;
      const scale = img.naturalWidth > maxw ? maxw / img.naturalWidth : 1;
      const canvas = fitCanvas(img, Math.round(img.naturalWidth * scale), Math.round(img.naturalHeight * scale));
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', Number(o.quality) || 0.8));
      const fmt = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(2)} MB`);
      return { blob, type: 'image/webp', name: outName(file, '-optimised', 'webp'), note: ctx.s('done', { before: fmt(file.size), after: fmt(blob.size) }) };
    },
  }),
};
