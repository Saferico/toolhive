/* tools/gen/misc4.mjs — usernames, slugs, sentences, coordinates and test card numbers. */
import { textTool, out, F } from '../_kit.mjs';

const rand = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rand(list.length)];
const ADJ = ['calm', 'brave', 'bright', 'swift', 'quiet', 'clever', 'sunny', 'gentle', 'bold', 'kind', 'sharp', 'warm'];
const NOUN = ['river', 'falcon', 'cedar', 'harbor', 'meadow', 'comet', 'willow', 'ember', 'otter', 'summit', 'cobalt', 'lantern'];
const SUBJ = ['the cat', 'a friend', 'the engineer', 'my neighbour', 'the bus', 'the teacher', 'a stranger', 'the dog'];
const VERB = ['found', 'carried', 'forgot', 'painted', 'opened', 'counted', 'buried', 'borrowed'];
const OBJ = ['a small key', 'the wrong bag', 'three apples', 'a quiet plan', 'the old map', 'a warm coat'];
const WHERE = ['by the river', 'before sunrise', 'in the hallway', 'on a rainy day', 'at the market', 'near the station'];

const luhnDigit = (partial) => {
  let sum = 0;
  const digits = partial.split('').map(Number).reverse();
  digits.forEach((d, i) => {
    if (i % 2 === 0) {
      const doubled = d * 2;
      sum += doubled > 9 ? doubled - 9 : doubled;
    } else sum += d;
  });
  return (10 - (sum % 10)) % 10;
};

export const tools = {
  'random-username': textTool({
    input: { rows: 2, placeholder: 'How many' },
    strings: {
      label: F('How many usernames', 'كم اسم مستخدم'),
      count: F('Usernames', 'أسماء المستخدمين'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => `${pick(ADJ)}${pick(NOUN)}${10 + rand(90)}`);
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'usernames.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-slug': textTool({
    input: { rows: 2, placeholder: 'How many' },
    strings: {
      label: F('How many slugs', 'كم معرفاً نصياً'),
      count: F('Slugs', 'المعرفات'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => `${pick(ADJ)}-${pick(NOUN)}-${100 + rand(900)}`);
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'slugs.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-sentence': textTool({
    input: { rows: 2, placeholder: 'How many sentences' },
    strings: {
      label: F('How many sentences', 'كم جملة'),
      count: F('Sentences', 'الجمل'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      const list = Array.from({ length: n }, () => `${cap(`${pick(SUBJ)} ${pick(VERB)} ${pick(OBJ)} ${pick(WHERE)}`)}.`);
      return out(list.join(' '), ctx.s('count') + ': ' + n, { name: 'sentences.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-coordinates': textTool({
    input: { rows: 2, placeholder: 'How many points' },
    strings: {
      label: F('How many points', 'كم نقطة'),
      count: F('Points', 'النقاط'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => {
        const lat = (Math.random() * 170 - 85).toFixed(4);
        const lon = (Math.random() * 360 - 180).toFixed(4);
        return `${lat}, ${lon}`;
      });
      return out(list.join('\n'), ctx.s('count') + ': ' + n, { name: 'coordinates.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-credit-card': textTool({
    input: { rows: 2, placeholder: 'How many test numbers' },
    strings: {
      label: F('How many test numbers', 'كم رقماً تجريبياً'),
      brand: F('Brand', 'العلامة'),
      count: F('Numbers', 'الأرقام'),
      bad: F('Use a number from 1 to 20', 'استخدم رقماً من 1 إلى 20'),
      warn: F('Test numbers only: they pass the Luhn check and belong to no one', 'أرقام تجريبية فقط، تجتاز فحص Luhn ولا تنتمي لأحد'),
    },
    options: [{
      name: 'brand', type: 'select', value: 'visa', label: F('Brand', 'العلامة'),
      options: [{ value: 'visa', label: F('Visa', 'فيزا') }, { value: 'mastercard', label: F('Mastercard', 'ماستركارد') }, { value: 'amex', label: F('American Express', 'أمريكان إكسبريس') }],
    }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error(ctx.s('bad'));
      const prefix = o.brand === 'amex' ? '3782' : o.brand === 'mastercard' ? '5555' : '4242';
      const length = o.brand === 'amex' ? 15 : 16;
      const list = Array.from({ length: n }, () => {
        let body = prefix;
        while (body.length < length - 1) body += String(rand(10));
        return body + String(luhnDigit(body));
      });
      return out(list.join('\n'), ctx.s('warn'), { name: 'test-cards.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),
};
