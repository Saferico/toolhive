/* tools/colour/alpha.mjs — add transparency to a hex colour. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { parseHex } from './mix.mjs';

const F = (en, ar) => ({ en, ar });

export function withAlpha(rgb, opacity) {
  const a = Math.max(0, Math.min(100, opacity)) / 100;
  const alphaHex = Math.round(a * 255).toString(16).padStart(2, '0');
  const hex = `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}${alphaHex}`;
  const rgba = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Number(a.toFixed(2))})`;
  return { hex, rgba, alphaHex };
}

export const tools = {
  'colour-alpha': {
    strings: {
      label: F('A hex colour', 'لون سداسي'),
      run: F('Add transparency', 'أضف الشفافية'),
      done: F('Made', 'أُنشئ'),
      opacity: F('Opacity', 'العتامة'),
      hex8: F('Hex with alpha', 'سداسي مع الشفافية'),
      rgba: F('RGBA', 'RGBA'),
      alpha: F('Alpha value', 'قيمة الشفافية'),
      bad: F('Use a hex colour like #3366cc', 'استخدم لوناً سداسياً مثل #3366cc'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '#3366cc', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'opacity', type: 'number', value: 50, label: ctx.s('opacity'), help: '0 – 100' }],
        run: (text, o) => {
          const rgb = parseHex(text.trim());
          if (!rgb) throw new Error(ctx.s('bad'));
          const opacity = Math.max(0, Math.min(100, Math.trunc(Number(o.opacity)) || 0));
          const r = withAlpha(rgb, opacity);
          const body = `${r.hex}\n${r.rgba}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'colour-alpha.txt' }],
            kv: [
              [ctx.s('hex8'), r.hex],
              [ctx.s('rgba'), r.rgba],
              [ctx.s('alpha'), `0x${r.alphaHex} (${opacity}%)`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
