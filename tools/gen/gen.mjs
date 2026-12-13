/* tools/gen/gen.mjs — generated values: passwords, filler text, random numbers. */
import { textTool, F, out } from '../_kit.mjs';

const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat'.split(' ');

export const tools = {
  'password-generate': textTool({
    strings: { label: F('How many passwords', 'كم كلمة مرور'), done: F('Generated', 'تم التوليد'), bad: F('Enter a number from 1 to 100', 'أدخل رقماً من 1 إلى 100') },
    input: { rows: 2, placeholder: '1' },
    options: [
      { name: 'length', type: 'number', value: 16, label: F('Length', 'الطول') },
      { name: 'symbols', type: 'checkbox', value: true, label: F('Include symbols', 'تضمين رموز') },
    ],
    run: (text, o, ctx) => {
      const n = Number((text.trim() || '1'));
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const len = Math.min(128, Math.max(6, Number(o.length || 16)));
      const letters = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
      const digits = '23456789';
      const symbols = '!@#$%^&*-_=+?';
      const pool = letters + digits + (o.symbols ? symbols : '');
      const pick = (set) => set[crypto.getRandomValues(new Uint32Array(1))[0] % set.length];
      const list = [];
      for (let i = 0; i < n; i++) {
        const chars = [pick(letters), pick(digits)];
        if (o.symbols) chars.push(pick(symbols));
        while (chars.length < len) chars.push(pick(pool));
        for (let j = chars.length - 1; j > 0; j--) {
          const k = crypto.getRandomValues(new Uint32Array(1))[0] % (j + 1);
          [chars[j], chars[k]] = [chars[k], chars[j]];
        }
        list.push(chars.join(''));
      }
      const body = list.join('\n');
      return out(body, `${ctx.s('done')} · ${n} × ${len}`, { name: 'passwords.txt' });
    },
  }),
  'lorem-ipsum': textTool({
    strings: { label: F('How many words', 'كم كلمة'), done: F('Generated', 'تم التوليد'), bad: F('Enter a number from 1 to 500', 'أدخل رقماً من 1 إلى 500') },
    input: { rows: 2, placeholder: '50' },
    run: (text, o, ctx) => {
      const n = Number(text.trim() || '50');
      if (!Number.isInteger(n) || n < 1 || n > 500) throw new Error(ctx.s('bad'));
      const words = [];
      for (let i = 0; i < n; i++) words.push(LOREM[i % LOREM.length]);
      let sentence = words.join(' ');
      sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
      return out(sentence, `${ctx.s('done')} · ${n} words`, { name: 'lorem.txt', kv: [['Words', String(words.length)], ['Characters', String(sentence.length)]] });
    },
  }),
  'random-number': textTool({
    strings: { label: F('Minimum, then maximum', 'الحد الأدنى ثم الأعلى'), done: F('Generated', 'تم التوليد'), bad: F('Need two whole numbers, minimum first', 'تحتاج عددين صحيحين، الأدنى أولاً') },
    input: { rows: 2, placeholder: '1\n6' },
    options: [{ name: 'count', type: 'number', value: 1, label: F('How many', 'كم عدد') }],
    run: (text, o, ctx) => {
      const [lo, hi] = text.split(/[\s,]+/).filter(Boolean).map(Number);
      const count = Math.min(1000, Math.max(1, Number(o.count || 1)));
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || hi < lo) throw new Error(ctx.s('bad'));
      const span = hi - lo + 1;
      const vals = Array.from({ length: count }, () => lo + (crypto.getRandomValues(new Uint32Array(1))[0] % span));
      const body = vals.join('\n');
      return out(body, `${ctx.s('done')} · ${count} between ${lo} and ${hi}`, { name: 'numbers.txt' });
    },
  }),
};

export default tools;
