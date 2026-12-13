/* tools/gen/pick.mjs — pick at random from a list. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function pick(items, count, unique) {
  if (!unique) {
    const out = [];
    for (let i = 0; i < count; i++) out.push(items[Math.floor(Math.random() * items.length)]);
    return out;
  }
  const pool = items.slice();
  const out = [];
  for (let i = 0; i < count && pool.length; i++) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

export const tools = {
  'random-pick': {
    strings: {
      label: F('The list, one item per line', 'القائمة، كل عنصر في سطر'),
      run: F('Pick', 'اختر'),
      done: F('Picked {n}', 'اختير {n}'),
      count: F('How many to pick', 'كم تختار'),
      unique: F('No repeats', 'بدون تكرار'),
      picked: F('Picked', 'المختار'),
      items: F('Items in the list', 'عناصر القائمة'),
      bad: F('Add at least one item', 'أضف عنصراً واحداً على الأقل'),
      tooMany: F('You asked for {n} picks but the list has only {m} items', 'طلبت {n} اختيارات والقائمة فيها {m} عنصراً فقط'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'Ada\nGrace\nAlan' },
        action: ctx.s('run'),
        options: [
          { name: 'count', type: 'number', value: 1, label: ctx.s('count'), help: '1 – 100' },
          { name: 'unique', type: 'checkbox', value: false, label: ctx.s('unique') },
        ],
        run: (text, o) => {
          const items = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (!items.length) throw new Error(ctx.s('bad'));
          const count = Math.max(1, Math.min(100, Math.trunc(Number(o.count)) || 1));
          const unique = !!o.unique;
          if (unique && count > items.length) throw new Error(ctx.s('tooMany', { n: count, m: items.length }));
          const out = pick(items, count, unique);
          const body = out.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: out.length }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'picked.txt' }],
            kv: [
              [ctx.s('picked'), String(out.length)],
              [ctx.s('items'), String(items.length)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
