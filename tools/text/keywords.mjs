/* tools/text/keywords.mjs — the words a text keeps using. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const STOP = new Set(`a an and are as at be been but by can could did do does for from had has have he her him his how i if in into is it its just like me more most my no not of on or our out over she so some than that the their them then there these they this to too up us was we were what when where which who will with would you your
في من على إلى عن أن إن مع هذا هذه ذلك تلك التي الذي كان كانت يكون تكون ما لا لم لن هو هي هم أنا نحن أنت قد كل بعض غير بين حتى ثم أو أي كما لكن أيضا عندما حيث منذ`.split(/\s+/).filter(Boolean));

export function keywords(text, limit = 10) {
  const words = String(text).toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
  const counts = new Map();
  for (const raw of words) {
    const w = raw.replace(/['’-]+$/, '');
    if (w.length < 3 || STOP.has(w)) continue;
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, limit);
}

export const tools = {
  'text-keywords': {
    strings: {
      label: F('Paste a text', 'الصق نصاً'),
      run: F('Find the keywords', 'اعثر على الكلمات المفتاحية'),
      done: F('{n} keywords', '{n} كلمة مفتاحية'),
      empty: F('Paste some text first', 'الصق نصاً أولاً'),
      none: F('No words left after removing the common ones', 'لم تبق كلمات بعد إزالة الشائعة'),
      limit: F('How many', 'الكم'),
      words: F('Words read', 'كلمات مقروءة'),
      unique: F('Different words', 'كلمات مختلفة'),
      top: F('Top word', 'الكلمة الأولى'),
      stop: F('Common words skipped', 'كلمات شائعة تم تجاوزها'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'The cat sat. The cat and the dog.', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'limit', type: 'number', value: 10, min: 1, max: 100, label: ctx.s('limit') }],
        run: (text, o) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const limit = Math.max(1, Math.min(100, Number(o.limit) || 10));
          const list = keywords(text, limit);
          if (!list.length) throw new Error(ctx.s('none'));
          const all = (text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
          const body = list.map(([w, n]) => `${w} ${n}`).join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: list.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'keywords.txt' }],
            kv: [
              [ctx.s('words'), String(all)],
              [ctx.s('unique'), String(new Set((text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [])).size)],
              [ctx.s('top'), list[0][0]],
              [ctx.s('stop'), String(STOP.size)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
