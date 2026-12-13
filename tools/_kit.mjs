/* tools/_kit.mjs — shared wrapper for text-in/text-out tools. */
import { mountTextTool, blobFromText } from '../assets/js/kit.js';

export const F = (en, ar) => ({ en, ar });
export const LBL = { label: F('Paste your data', 'الصق بياناتك'), run: F('Run', 'تشغيل'), done: F('Done', 'تم') };

export function textTool({ strings = {}, options = [], input = {}, run }) {
  return {
    strings: { ...LBL, ...strings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: input.rows || 6, placeholder: input.placeholder || '', dir: 'ltr' },
        action: ctx.s('run'),
        options: options.map((o) => ({
          name: o.name, type: o.type, value: o.value, help: o.help, label: o.label[ctx.lang],
          options: o.options && o.options.map((x) => ({ value: x.value, label: x.label[ctx.lang] })),
        })),
        run: (text, o) => run(text, o, ctx),
      });
    },
  };
}

export const out = (text, note, extra = {}) => ({
  text, note,
  downloads: [{ blob: blobFromText(text, 'text/plain;charset=utf-8'), name: extra.name || 'result.txt' }],
  ...extra,
});
