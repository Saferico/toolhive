/* tools/gen/gradient.mjs — a CSS gradient you can paste. */
import { mountTextTool, blobFromText, h } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export const tools = {
  'css-gradient': {
    strings: {
      label: F('Two colours, one per line', 'لونان، كل منهما في سطر'),
      run: F('Make the gradient', 'أنشئ التدرج'),
      done: F('Made', 'تم'),
      bad: F('Give two hex colours, like #3366cc', 'أعطِ لونين سداسيين مثل #3366cc'),
      angle: F('Angle', 'الزاوية'),
      type: F('Type', 'النوع'),
      linear: F('Linear', 'خطي'),
      radial: F('Radial', 'دائري'),
      css: F('CSS', 'كود CSS'),
      preview: F('Preview', 'المعاينة'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '#3366cc\n#7c3aed', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'type', type: 'select', value: 'linear', label: ctx.s('type'), options: [
            { value: 'linear', label: ctx.s('linear') }, { value: 'radial', label: ctx.s('radial') },
          ] },
          { name: 'angle', type: 'number', value: 135, label: ctx.s('angle'), help: '0 – 360' },
        ],
        run: (text, o) => {
          const hexes = text.split(/[\n,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean)
            .map((s) => (/^#?[0-9a-f]{3}$/.test(s) ? '#' + s.replace('#', '').split('').map((c) => c + c).join('') : s));
          if (hexes.length < 2 || hexes.some((s) => !/^#[0-9a-f]{6}$/.test(s))) throw new Error(ctx.s('bad'));
          const angle = ((Math.trunc(Number(o.angle)) || 0) % 360 + 360) % 360;
          const stops = hexes.map((c, i) => `${c} ${Math.round((i / (hexes.length - 1)) * 100)}%`).join(', ');
          const css = o.type === 'radial' ? `radial-gradient(circle, ${stops})` : `linear-gradient(${angle}deg, ${stops})`;
          const body = `background: ${css};`;
          const swatch = h('div', { class: 'grad-preview', style: `background:${css}` });
          return {
            text: body,
            note: ctx.s('done'),
            after: (r) => r.append(swatch),
            downloads: [{ blob: blobFromText(body + '\n', 'text/css;charset=utf-8'), name: 'gradient.css' }],
            kv: [
              [ctx.s('type'), o.type === 'radial' ? ctx.s('radial') : ctx.s('linear')],
              [ctx.s('angle'), o.type === 'radial' ? '—' : `${angle}deg`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
