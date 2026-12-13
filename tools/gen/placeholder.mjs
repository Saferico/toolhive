/* tools/gen/placeholder.mjs — an SVG placeholder image, made in the page. */
import { mountTextTool, blobFromText, h } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function hex(v, fallback) {
  const s = String(v || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(s)) return `#${s.toLowerCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(s)) return `#${s.toLowerCase().split('').map((c) => c + c).join('')}`;
  return fallback;
}

export function placeholderSvg({ w, hgt, bg, fg, text }) {
  const label = text || `${w} × ${hgt}`;
  const size = Math.max(12, Math.round(Math.min(w, hgt) / 8));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hgt}" viewBox="0 0 ${w} ${hgt}"><rect width="${w}" height="${hgt}" fill="${bg}"/><text x="${Math.round(w / 2)}" y="${Math.round(hgt / 2)}" font-family="sans-serif" font-size="${size}" fill="${fg}" text-anchor="middle" dominant-baseline="middle">${esc(label)}</text></svg>`;
}

export const tools = {
  'placeholder-image': {
    strings: {
      label: F('Text to put on the image (optional)', 'النص على الصورة (اختياري)'),
      run: F('Make the image', 'أنشئ الصورة'),
      done: F('Made an SVG placeholder', 'أُنشئت صورة SVG'),
      width: F('Width in pixels', 'العرض بالبكسل'),
      height: F('Height in pixels', 'الارتفاع بالبكسل'),
      bg: F('Background colour', 'لون الخلفية'),
      fg: F('Text colour', 'لون النص'),
      dims: F('Size', 'المقاس'),
      bytes: F('File size', 'حجم الملف'),
      preview: F('Placeholder preview', 'معاينة الصورة'),
      badSize: F('Width and height must be between 16 and 4000 pixels', 'يجب أن يكون العرض والارتفاع بين 16 و4000 بكسل'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '600 × 400' },
        action: ctx.s('run'),
        options: [
          { name: 'w', type: 'number', value: 600, label: ctx.s('width'), help: '16 – 4000' },
          { name: 'hgt', type: 'number', value: 400, label: ctx.s('height'), help: '16 – 4000' },
          { name: 'bg', type: 'text', value: '#3366cc', label: ctx.s('bg') },
          { name: 'fg', type: 'text', value: '#ffffff', label: ctx.s('fg') },
        ],
        run: (text, o) => {
          const w = Math.trunc(Number(o.w));
          const hgt = Math.trunc(Number(o.hgt));
          if (!(w >= 16 && w <= 4000 && hgt >= 16 && hgt <= 4000)) throw new Error(ctx.s('badSize'));
          const svg = placeholderSvg({ w, hgt, bg: hex(o.bg, '#3366cc'), fg: hex(o.fg, '#ffffff'), text: text.trim() });
          const blob = blobFromText(svg, 'image/svg+xml;charset=utf-8');
          return {
            note: ctx.s('done'),
            after: (r) => {
              r.append(h('img', { class: 'out-image', src: URL.createObjectURL(blob), alt: ctx.s('preview'), 'data-output-image': '' }));
            },
            downloads: [{ blob, name: `placeholder-${w}x${hgt}.svg` }],
            kv: [
              [ctx.s('dims'), `${w} × ${hgt}`],
              [ctx.s('bytes'), `${blob.size} bytes`],
              [ctx.s('bg'), hex(o.bg, '#3366cc')],
              [ctx.s('fg'), hex(o.fg, '#ffffff')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
