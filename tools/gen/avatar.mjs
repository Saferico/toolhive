/* tools/gen/avatar.mjs — an initials avatar as SVG, for a profile or a demo. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function colourFor(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) % 360;
  return `hsl(${h}, 55%, 45%)`;
}

export const tools = {
  'placeholder-avatar': {
    strings: {
      label: F('A name', 'اسم'),
      run: F('Make the avatar', 'أنشئ الصورة الرمزية'),
      done: F('{i} on {c}', '{i} على {c}'),
      empty: F('Type a name first', 'اكتب اسماً أولاً'),
      size: F('Size (px)', 'الحجم (بكسل)'),
      round: F('Circle instead of square', 'دائرة بدل مربع'),
      initial: F('Initials', 'الأحرف'),
      colour: F('Background', 'الخلفية'),
      sizeOut: F('Size', 'الحجم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'Ada Lovelace', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'size', type: 'number', value: 256, min: 32, max: 1024, label: ctx.s('size') },
          { name: 'round', type: 'checkbox', value: true, label: ctx.s('round') },
        ],
        run: (text, o) => {
          const name = text.trim();
          if (!name) throw new Error(ctx.s('empty'));
          const ini = initials(name);
          const bg = colourFor(name);
          const size = Math.max(32, Math.min(1024, Number(o.size) || 256));
          const shape = o.round !== false
            ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${bg}"/>`
            : `<rect width="${size}" height="${size}" fill="${bg}"/>`;
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`
            + shape
            + `<text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${Math.round(size * 0.4)}" fill="#ffffff">${ini}</text>`
            + '</svg>';
          return {
            text: svg,
            note: ctx.s('done', { i: ini, c: bg }),
            downloads: [{ blob: blobFromText(svg, 'image/svg+xml;charset=utf-8'), name: 'avatar.svg' }],
            kv: [
              [ctx.s('initial'), ini],
              [ctx.s('colour'), bg],
              [ctx.s('sizeOut'), `${size} px`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
