/* tools/gen/shadow.mjs — write a box-shadow rule. */
import { mountTextTool, blobFromText, h } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const num = (v, d) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);

export function shadowCss({ x, y, blur, spread, colour, inset }) {
  return `box-shadow: ${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px ${colour};`;
}

export const tools = {
  'box-shadow': {
    strings: {
      label: F('Shadow colour (hex or CSS colour)', 'لون الظل (سداسي أو لون CSS)'),
      run: F('Make the shadow', 'أنشئ الظل'),
      done: F('Made', 'أُنشئ'),
      x: F('Offset X', 'الإزاحة الأفقية'),
      y: F('Offset Y', 'الإزاحة الرأسية'),
      blur: F('Blur', 'التمويه'),
      spread: F('Spread', 'الانتشار'),
      inset: F('Inner shadow', 'ظل داخلي'),
      preview: F('Shadow preview', 'معاينة الظل'),
      bad: F('Give a shadow colour first', 'اكتب لون الظل أولاً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '#00000033', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'x', type: 'number', value: 4, label: ctx.s('x'), help: '-200 – 200' },
          { name: 'y', type: 'number', value: 8, label: ctx.s('y'), help: '-200 – 200' },
          { name: 'blur', type: 'number', value: 12, label: ctx.s('blur'), help: '0 – 200' },
          { name: 'spread', type: 'number', value: 0, label: ctx.s('spread'), help: '-100 – 100' },
          { name: 'inset', type: 'checkbox', value: false, label: ctx.s('inset') },
        ],
        run: (text, o) => {
          const colour = text.trim();
          if (!colour) throw new Error(ctx.s('bad'));
          const css = shadowCss({
            x: num(o.x, 0), y: num(o.y, 0),
            blur: Math.max(0, num(o.blur, 0)), spread: num(o.spread, 0),
            colour, inset: !!o.inset,
          });
          return {
            text: css,
            note: ctx.s('done'),
            after: (r) => {
              const box = h('div', { class: 'shadow-preview', 'data-output-image': '' }, '');
              box.style.cssText = `width:160px;height:100px;border-radius:14px;background:#ffffff;margin:18px;${css}`;
              r.append(box);
            },
            downloads: [{ blob: blobFromText(css, 'text/plain;charset=utf-8'), name: 'box-shadow.txt' }],
            kv: [
              [ctx.s('x'), `${num(o.x, 0)} px`],
              [ctx.s('y'), `${num(o.y, 0)} px`],
              [ctx.s('blur'), `${Math.max(0, num(o.blur, 0))} px`],
              [ctx.s('spread'), `${num(o.spread, 0)} px`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
