/* tools/gen/fake2.mjs — test data with a shape: names, addresses, numbers, ports, cron. */
import { textTool, out, F } from '../_kit.mjs';

const rand = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rand(list.length)];

const FIRST = ['Ali', 'Sara', 'Omar', 'Nour', 'Hassan', 'Mariam', 'Youssef', 'Layla', 'Karim', 'Dina', 'Tarek', 'Hana', 'Bassem', 'Rana', 'Adel', 'Salma'];
const LAST = ['Hassan', 'Fouad', 'Adel', 'Ibrahim', 'Mostafa', 'Kamal', 'Rashid', 'Saleh', 'Nasser', 'Fahmy', 'Shawky', 'Zaki', 'Mansour', 'Halim'];
const CITIES = ['Cairo', 'Alexandria', 'Giza', 'Mansoura', 'Aswan', 'Luxor', 'Port Said', 'Tanta', 'Ismailia', 'Suez'];
const STREETS = ['Nile', 'Corniche', 'El Horreya', 'Tahrir', 'Gomhoria', 'Salah Salem', 'Abbas', 'Ramses'];
const COMPANY = ['Nile', 'Delta', 'Cedar', 'Atlas', 'Oasis', 'Beacon', 'Harbor', 'Summit'];
const SUFFIX = ['Ltd', 'Group', 'Trading', 'Systems', 'Studio', 'Works'];

export const tools = {
  'random-name': textTool({
    input: { rows: 2, placeholder: 'How many names' },
    strings: {
      label: F('How many names', 'كم اسماً'),
      count: F('Names', 'الأسماء'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => `${pick(FIRST)} ${pick(LAST)}`);
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'names.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-address': textTool({
    input: { rows: 2, placeholder: 'How many addresses' },
    strings: {
      label: F('How many addresses', 'كم عنواناً'),
      count: F('Addresses', 'العناوين'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => `${1 + rand(200)} ${pick(STREETS)} St, ${pick(CITIES)} ${10000 + rand(89999)}`);
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'addresses.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-phone': textTool({
    input: { rows: 2, placeholder: 'How many numbers' },
    strings: {
      label: F('How many numbers', 'كم رقماً'),
      format: F('Format', 'الصيغة'),
      intl: F('+20 1xx xxx xxxx', '+20 1xx xxx xxxx'),
      local: F('01x xxxx xxxx', '01x xxxx xxxx'),
      count: F('Numbers', 'الأرقام'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    options: [{ name: 'format', type: 'select', value: 'intl', label: F('Format', 'الصيغة'), options: [{ value: 'intl', label: F('+20 1xx xxx xxxx', '+20 1xx xxx xxxx') }, { value: 'local', label: F('01x xxxx xxxx', '01x xxxx xxxx') }] }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const heads = ['0', '1', '2', '5'];
      const list = Array.from({ length: n }, () => {
        const d = heads[rand(heads.length)];
        const a = String(1000 + rand(9000)), b = String(1000 + rand(9000));
        return o.format === 'local' ? `01${d} ${a} ${b}` : `+20 1${d} ${a} ${b}`;
      });
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'phones.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-company': textTool({
    input: { rows: 2, placeholder: 'How many companies' },
    strings: {
      label: F('How many companies', 'كم شركة'),
      count: F('Companies', 'الشركات'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => `${pick(COMPANY)} ${pick(SUFFIX)}`);
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'companies.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'password-pin': textTool({
    input: { rows: 2, placeholder: 'How many digits' },
    strings: {
      label: F('How many digits', 'كم رقماً'),
      count: F('How many PINs', 'كم رمزاً'),
      pins: F('PINs', 'الرموز'),
      bad: F('Use a length from 4 to 12 digits', 'استخدم طولاً من 4 إلى 12 رقماً'),
      leading: F('Never starts with zero', 'لا يبدأ بصفر'),
    },
    options: [{ name: 'count', type: 'number', value: '1', min: '1', max: '50', label: F('How many PINs', 'كم رمزاً') }],
    run(text, o, ctx) {
      const len = Number(String(text).trim() || 6);
      if (!Number.isInteger(len) || len < 4 || len > 12) throw new Error(ctx.s('bad'));
      const count = Math.min(50, Math.max(1, Number(o.count || 1)));
      const list = [];
      for (let i = 0; i < count; i++) {
        let pin = String(1 + rand(9));
        while (pin.length < len) pin += String(rand(10));
        list.push(pin);
      }
      return out(list.join('\n'), ctx.s('pins', { n: list.length }), { name: 'pins.txt', kv: [[ctx.s('pins'), String(list.length)], [ctx.s('leading'), 'yes']] });
    },
  }),

  'random-port': textTool({
    input: { rows: 2, placeholder: 'How many ports' },
    strings: {
      label: F('How many ports', 'كم منفذاً'),
      range: F('Range', 'النطاق'),
      high: F('1024 to 49151 (registered)', '1024 إلى 49151 (مسجلة)'),
      any: F('1 to 65535', '1 إلى 65535'),
      count: F('Ports', 'المنافذ'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    options: [{ name: 'range', type: 'select', value: 'high', label: F('Range', 'النطاق'), options: [{ value: 'high', label: F('1024 to 49151', '1024 إلى 49151') }, { value: 'any', label: F('1 to 65535', '1 إلى 65535') }] }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const [lo, hi] = o.range === 'any' ? [1, 65535] : [1024, 49151];
      const list = Array.from({ length: n }, () => String(lo + rand(hi - lo)));
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'ports.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-ip': textTool({
    input: { rows: 2, placeholder: 'How many addresses' },
    strings: {
      label: F('How many addresses', 'كم عنواناً'),
      kind: F('Kind', 'النوع'),
      private: F('Private ranges (10.x, 192.168.x)', 'نطاقات خاصة (10.x و192.168.x)'),
      public: F('Any public looking address', 'أي عنوان عام'),
      v6: F('IPv6', 'IPv6'),
      count: F('Addresses', 'العناوين'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
    },
    options: [{ name: 'kind', type: 'select', value: 'private', label: F('Kind', 'النوع'), options: [{ value: 'private', label: F('Private ranges', 'نطاقات خاصة') }, { value: 'public', label: F('Public looking', 'عنوان عام') }, { value: 'v6', label: F('IPv6', 'IPv6') }] }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const kind = o.kind || 'private';
      const list = Array.from({ length: n }, () => {
        if (kind === 'v6') return Array.from({ length: 8 }, () => rand(65536).toString(16)).join(':');
        if (kind === 'public') return `${1 + rand(223)}.${rand(256)}.${rand(256)}.${1 + rand(254)}`;
        return Math.random() < 0.5 ? `10.${rand(256)}.${rand(256)}.${1 + rand(254)}` : `192.168.${rand(256)}.${1 + rand(254)}`;
      });
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'ips.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-domain': textTool({
    input: { rows: 2, placeholder: 'How many domains' },
    strings: {
      label: F('How many domains', 'كم نطاقاً'),
      tld: F('Ending', 'اللاحقة'),
      count: F('Domains', 'النطاقات'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
    },
    options: [{
      name: 'tld', type: 'select', value: 'com', label: F('Ending', 'اللاحقة'),
      options: [{ value: 'com', label: '.com' }, { value: 'net', label: '.net' }, { value: 'io', label: '.io' }, { value: 'dev', label: '.dev' }, { value: 'eg', label: '.eg' }],
    }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const words = ['nile', 'delta', 'cedar', 'atlas', 'oasis', 'beacon', 'harbor', 'summit', 'orbit', 'linen', 'amber', 'quartz'];
      const list = Array.from({ length: n }, () => `${pick(words)}${pick(['', 'ly', 'hub', 'labs', 'works'])}${rand(90) + 10}.${o.tld || 'com'}`);
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'domains.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-cron': textTool({
    input: { rows: 2, placeholder: 'How many expressions' },
    strings: {
      label: F('How many expressions', 'كم تعبيراً'),
      count: F('Expressions', 'التعبيرات'),
      bad: F('Use a number from 1 to 20', 'استخدم رقماً من 1 إلى 20'),
    },
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error(ctx.s('bad'));
      const list = Array.from({ length: n }, () => {
        const minute = pick(['0', '15', '30', '*/5', '*/15', '0,30']);
        const hour = pick(['*', '0', '3', '9-17', '*/6', '12']);
        const dom = pick(['*', '1', '15', '1,15']);
        const month = pick(['*', '1', '6', '*/3']);
        const dow = pick(['*', '1-5', '0', '6']);
        return `${minute} ${hour} ${dom} ${month} ${dow}`;
      });
      return out(list.join('\n'), ctx.s('count', { n }), { name: 'crons.txt', kv: [[ctx.s('count'), String(n)]] });
    },
  }),

  'random-colour-pair': textTool({
    input: { rows: 2, placeholder: 'How many pairs' },
    strings: {
      label: F('How many pairs', 'كم زوجاً'),
      count: F('Pairs', 'الأزواج'),
      ratio: F('Minimum contrast', 'أدنى تباين'),
      bad: F('Use a number from 1 to 20', 'استخدم رقماً من 1 إلى 20'),
      hard: F('Could not find enough pairs at that contrast', 'لم أجد أزواجاً كافية بهذا التباين'),
    },
    options: [{ name: 'ratio', type: 'number', value: '4.5', min: '3', max: '7', step: '0.5', label: F('Minimum contrast', 'أدنى تباين') }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error(ctx.s('bad'));
      const min = Number(o.ratio || 4.5);
      const lum = (r, g, b) => {
        const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
      const pairs = [];
      let guard = 0;
      while (pairs.length < n && guard++ < 4000) {
        const bg = { r: rand(256), g: rand(256), b: rand(256) };
        const dark = Math.random() < 0.5;
        const t = dark ? { r: rand(40), g: rand(40), b: rand(40) } : { r: 215 + rand(41), g: 215 + rand(41), b: 215 + rand(41) };
        const a = lum(bg.r, bg.g, bg.b), b2 = lum(t.r, t.g, t.b);
        const ratio = (Math.max(a, b2) + 0.05) / (Math.min(a, b2) + 0.05);
        if (ratio >= min) pairs.push(`${hex(bg.r, bg.g, bg.b)}  ${hex(t.r, t.g, t.b)}  ${Math.round(ratio * 100) / 100}`);
      }
      if (!pairs.length) throw new Error(ctx.s('hard'));
      return out(pairs.join('\n'), ctx.s('count', { n: pairs.length }), { name: 'pairs.txt', kv: [[ctx.s('count'), String(pairs.length)], [ctx.s('ratio'), String(min)]] });
    },
  }),
};

export default tools;
