/* tools/gen/misc6.mjs — memorable passwords built from words and numbers. */
import { textTool, out, F } from '../_kit.mjs';

const rand = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rand(list.length)];
const WORDS = ['anchor', 'basket', 'candle', 'dolphin', 'ember', 'fable', 'garden', 'harbor', 'island', 'jacket', 'kettle', 'lantern', 'meadow', 'nectar', 'orbit', 'pebble', 'quartz', 'ripple', 'saddle', 'tunnel', 'umbrella', 'velvet', 'wagon', 'yonder', 'zephyr'];
const SYMBOLS = ['!', '#', '$', '%', '&', '*', '+', '?', '@'];

export const tools = {
  'random-memorable-password': textTool({
    input: { rows: 2, placeholder: 'How many' },
    strings: {
      label: F('How many passwords', 'كم كلمة مرور'),
      words: F('Words in each', 'كلمات في كل واحدة'),
      separator: F('Separator', 'الفاصل'),
      digits: F('Add a number', 'أضف رقماً'),
      symbol: F('Add a symbol', 'أضف رمزاً'),
      count: F('Passwords', 'كلمات المرور'),
      bad: F('Use a number from 1 to 20', 'استخدم رقماً من 1 إلى 20'),
      wordsBad: F('Use 2 to 6 words', 'استخدم من 2 إلى 6 كلمات'),
    },
    options: [
      { name: 'words', type: 'number', value: 3, min: 2, max: 6, label: F('Words in each', 'كلمات في كل واحدة') },
      { name: 'separator', type: 'text', value: '-', label: F('Separator', 'الفاصل') },
      { name: 'digits', type: 'checkbox', value: true, label: F('Add a number', 'أضف رقماً') },
      { name: 'symbol', type: 'checkbox', value: false, label: F('Add a symbol', 'أضف رمزاً') },
    ],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error(ctx.s('bad'));
      const count = Number(o.words) || 3;
      if (count < 2 || count > 6) throw new Error(ctx.s('wordsBad'));
      const sep = String(o.separator ?? '-');
      const list = Array.from({ length: n }, () => {
        const parts = Array.from({ length: count }, () => pick(WORDS));
        let body = parts.join(sep);
        if (o.digits) body += sep + String(10 + rand(90));
        if (o.symbol) body += pick(SYMBOLS);
        return body;
      });
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'passwords.txt', kv: [[ctx.s('count'), String(n)], [ctx.s('words'), String(count)]] });
    },
  }),
};
