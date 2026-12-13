/* tools/image/photo.mjs — passport / ID photo crops at print resolution. */
import { mountImageTool, download } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const lang = () => (document.documentElement.lang === 'ar' ? 'ar' : 'en');
const SIZES = {
  '35x45': { mm: [35, 45], px: [413, 531], label: '35 × 45 mm (Schengen, UK, Egypt)' },
  '2x2': { mm: [51, 51], px: [600, 600], label: '2 × 2 in (US, India)' },
  '33x48': { mm: [33, 48], px: [390, 567], label: '33 × 48 mm (China visa)' },
  '50x70': { mm: [50, 70], px: [591, 827], label: '50 × 70 mm (Canada)' },
};

export const tools = {
  'image-passport-photo': {
    strings: {
      en: { drop: 'Choose a photo', dropHint: 'A clear face photo works best; you can shift the crop', run: 'Make the photo', noFile: 'Choose a photo first', size: 'Print size', zoom: 'Zoom', shift: 'Vertical shift', done: 'Made at {w} × {h} px, 300 dpi', preview: 'Passport photo preview' },
      ar: { drop: 'اختر صورة', dropHint: 'صورة واضحة للوجه هي الأفضل، ويمكنك تعديل الاقتصاص', run: 'أنشئ الصورة', noFile: 'اختر صورة أولاً', size: 'مقاس الطباعة', zoom: 'التكبير', shift: 'الإزاحة الرأسية', done: 'أُنشئت بمقاس {w} × {h} بكسل، 300 نقطة', preview: 'معاينة صورة الجواز' },
    },
    mount(root, ctx) {
      const L = (o) => (typeof o === 'object' ? o[lang()] : o);
      return mountImageTool(root, ctx, {
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: [
          { name: 'size', type: 'select', value: '35x45', label: L(F('Print size', 'مقاس الطباعة')), options: Object.entries(SIZES).map(([v, s]) => ({ value: v, label: L(F(s.label, s.label)) })) },
          { name: 'zoom', type: 'number', value: 1, label: L(F('Zoom', 'التكبير')), help: L(F('1 keeps the whole width', 'القيمة 1 تحفظ العرض كاملاً')) },
          { name: 'shift', type: 'number', value: 0, label: L(F('Vertical shift', 'الإزاحة الرأسية')), help: L(F('-100 top, 100 bottom', '-100 أعلى، 100 أسفل')) },
        ],
        async run(imgs, o) {
          const { img } = imgs[0];
          const target = SIZES[o.size] || SIZES['35x45'];
          const [tw, th] = target.px;
          const aspect = tw / th;
          const zoom = Math.min(4, Math.max(0.2, Number(o.zoom) || 1));
          // Crop the largest region of the photo with the target aspect, then apply zoom.
          let cw = img.naturalWidth;
          let ch = cw / aspect;
          if (ch > img.naturalHeight) { ch = img.naturalHeight; cw = ch * aspect; }
          cw /= zoom; ch /= zoom;
          const shift = Math.min(1, Math.max(-1, (Number(o.shift) || 0) / 100));
          let sx = (img.naturalWidth - cw) / 2;
          let sy = (img.naturalHeight - ch) / 2 + shift * (img.naturalHeight - ch) / 2;
          sy = Math.min(img.naturalHeight - ch, Math.max(0, sy));
          const canvas = document.createElement('canvas');
          canvas.width = tw; canvas.height = th;
          const c2d = canvas.getContext('2d');
          c2d.imageSmoothingQuality = 'high';
          c2d.fillStyle = '#ffffff';
          c2d.fillRect(0, 0, tw, th);
          c2d.drawImage(img, sx, sy, cw, ch, 0, 0, tw, th);
          const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
          return {
            image: { blob, alt: ctx.s('preview') },
            downloads: [{ blob, name: `passport-${o.size || '35x45'}-300dpi.jpg` }],
            note: ctx.s('done', { w: tw, h: th }),
            kv: [
              [ctx.lang === 'ar' ? 'البكسلات' : 'Pixels', `${tw} × ${th}`],
              [ctx.lang === 'ar' ? 'المقاس' : 'Print size', target.label],
              [ctx.lang === 'ar' ? 'الدقة' : 'Resolution', '300 dpi'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
