/* tools/gen/misc5.mjs — times, plates, emoji, words, emails, ISBNs and hex bytes. */
import { textTool, out, F } from '../_kit.mjs';

const rand = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rand(list.length)];
const WORDS = ['anchor', 'basket', 'candle', 'dolphin', 'ember', 'fable', 'garden', 'harbor', 'island', 'jacket', 'kettle', 'lantern', 'meadow', 'nectar', 'orbit', 'pebble', 'quartz', 'ripple', 'saddle', 'tunnel', 'umbrella', 'velvet', 'wagon', 'yonder', 'zephyr'];
const EMOJI = ['🌿', '🌊', '🔥', '🌙', '⭐', '🍋', '🐢', '🦊', '🎈', '🧭', '🪴', '☕', '🧊', '🪁', '🍇', '🐝'];

const isbnCheck = (first12) => {
  let sum = 0;
  first12.split('').forEach((d, i) => { sum += Number(d) * (i % 2 === 0 ? 1 : 3); });
  return (10 - (sum % 10)) % 10;
};

export const tools = {
  'random-time': textTool({
    input: { rows: 2, placeholder: 'How many times' },
    strings: {
      label: F('How many times', 'كم وقتاً'),
      format: F('Format', 'الصيغة'),
      h24: F('24-hour', '24 ساعة'),
      h12: F('12-hour', '12 ساعة'),
      count: F('Times', 'الأوقات'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    options: [{
      name: 'format', type: 'select', value: 'h24', label: F('Format', 'الصيغة'),
      options: [{ value: 'h24', label: F('24-hour', '24 ساعة') }, { value: 'h12', label: F('12-hour', '12 ساعة') }],
    }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => {
        const h = rand(24), m = rand(60), s = rand(60);
        const pad = (v) => String(v).padStart(2, '0');
        if (o.format === 'h12') {
          const suffix = h < 12 ? 'AM' : 'PM';
          const hour = h % 12 === 0 ? 12 : h % 12;
          return `${pad(hour)}:${pad(m)}:${pad(s)} ${suffix}`;
        }
        return `${pad(h)}:${pad(m)}:${pad(s)}`;
      });
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'times.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-license-plate': textTool({
    input: { rows: 2, placeholder: 'How many plates' },
    strings: {
      label: F('How many plates', 'كم لوحة'),
      count: F('Plates', 'اللوحات'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
      const list = Array.from({ length: n }, () => {
        const l = Array.from({ length: 3 }, () => letters[rand(letters.length)]).join('');
        return `${l}-${100 + rand(900)}-${10 + rand(90)}`;
      });
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'plates.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-emoji': textTool({
    input: { rows: 2, placeholder: 'How many emoji' },
    strings: {
      label: F('How many emoji', 'كم رمزاً'),
      count: F('Emoji', 'الرموز'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => pick(EMOJI));
      return out(list.join(' '), ctx.s('count') + ': ' + n, { name: 'emoji.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-word': textTool({
    input: { rows: 2, placeholder: 'How many words' },
    strings: {
      label: F('How many words', 'كم كلمة'),
      count: F('Words', 'الكلمات'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => pick(WORDS));
      return out(list.join(' '), ctx.s('count') + ': ' + n, { name: 'words.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-email': textTool({
    input: { rows: 2, placeholder: 'How many addresses' },
    strings: {
      label: F('How many addresses', 'كم عنواناً'),
      count: F('Addresses', 'العناوين'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
      note: F('Reserved example domains only: nobody receives these', 'نطاقات مثال محجوزة فقط: لا أحد يستقبلها'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const domains = ['example.com', 'example.org', 'example.net'];
      const list = Array.from({ length: n }, () => `${pick(WORDS)}.${pick(WORDS)}${10 + rand(90)}@${pick(domains)}`);
      return out(list.join('\n'), ctx.s('note'), { name: 'emails.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-isbn': textTool({
    input: { rows: 2, placeholder: 'How many ISBNs' },
    strings: {
      label: F('How many ISBN-13 numbers', 'كم رقم ISBN-13'),
      count: F('Numbers', 'الأرقام'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
      note: F('Check digits are valid; the numbers are invented', 'أرقام التحقق صحيحة والأرقام مُختلقة'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => {
        let body = '978';
        while (body.length < 12) body += String(rand(10));
        return `${body}${isbnCheck(body)}`;
      });
      return out(list.join('\n'), ctx.s('note'), { name: 'isbn.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-hex-bytes': textTool({
    input: { rows: 2, placeholder: 'How many bytes' },
    strings: {
      label: F('How many bytes', 'كم بايتاً'),
      count: F('Bytes', 'البايتات'),
      bad: F('Use a number from 1 to 1024', 'استخدم رقماً من 1 إلى 1024'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 1024) throw new Error(ctx.s('bad'));
      const bytes = new Uint8Array(n);
      for (let i = 0; i < n; i++) bytes[i] = rand(256);
      const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
      return out(hex, ctx.s('count') + ': ' + n, { name: 'bytes.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-phone-format': textTool({
    input: { rows: 2, placeholder: 'How many numbers' },
    strings: {
      label: F('How many numbers', 'كم رقماً'),
      country: F('Country', 'الدولة'),
      count: F('Numbers', 'الأرقام'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
    },
    options: [{
      name: 'country', type: 'select', value: 'eg', label: F('Country', 'الدولة'),
      options: [{ value: 'eg', label: F('Egypt (+20)', 'مصر (+20)') }, { value: 'us', label: F('United States (+1)', 'الولايات المتحدة (+1)') }, { value: 'gb', label: F('United Kingdom (+44)', 'المملكة المتحدة (+44)') }],
    }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const digits = (k) => Array.from({ length: k }, () => rand(10)).join('');
      const list = Array.from({ length: n }, () => {
        if (o.country === 'us') return `+1 (${200 + rand(700)}) ${digits(3)}-${digits(4)}`;
        if (o.country === 'gb') return `+44 7${digits(3)} ${digits(6)}`;
        return `+20 1${pick(['0', '1', '2', '5'])} ${digits(4)} ${digits(4)}`;
      });
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'numbers.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),
};
