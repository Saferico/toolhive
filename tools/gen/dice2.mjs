/* tools/gen/dice2.mjs — randomness with a shape: dice notation, weighted picks, fake hardware. */
import { textTool, out, F } from '../_kit.mjs';

const rand = (n) => Math.floor(Math.random() * n);

export const tools = {
  'dice-notation': textTool({
    input: { rows: 2, placeholder: '2d6+3' },
    strings: {
      label: F('Dice notation like 2d6+3, or 1d20', 'صيغة نرد مثل 2d6+3 أو 1d20'),
      rolls: F('How many times to roll', 'كم مرة ترمي'),
      total: F('Total', 'المجموع'),
      dice: F('Dice', 'النرد'),
      modifier: F('Modifier', 'المعدل'),
      each: F('Rolls', 'الرميات'),
      bad: F('Use dice notation like 2d6+3', 'استخدم صيغة نرد مثل 2d6+3'),
      range: F('Keep the dice count and sides under 100', 'اجعل عدد النرد والجوانب أقل من 100'),
    },
    options: [{ name: 'rolls', type: 'number', value: '1', label: F('How many times to roll', 'كم مرة ترمي') }],
    run(text, o, ctx) {
      const m = String(text).trim().match(/^(\d{0,3})d(\d{1,3})\s*([+-]\s*\d+)?$/i);
      if (!m) throw new Error(ctx.s('bad'));
      const count = Number(m[1] || 1), sides = Number(m[2]);
      const mod = m[3] ? Number(m[3].replace(/\s/g, '')) : 0;
      if (count < 1 || count > 100 || sides < 2 || sides > 100) throw new Error(ctx.s('range'));
      const times = Math.min(50, Math.max(1, Number(o.rolls || 1)));
      const results = [];
      for (let i = 0; i < times; i++) {
        const rolls = Array.from({ length: count }, () => rand(sides) + 1);
        results.push({ rolls, total: rolls.reduce((a, b) => a + b, 0) + mod });
      }
      const body = results.map((r) => `${r.rolls.join(' + ')}${mod ? ` ${mod > 0 ? '+' : '-'} ${Math.abs(mod)}` : ''} = ${r.total}`).join('\n');
      return out(body, ctx.s('total'), {
        name: 'rolls.txt',
        kv: [[ctx.s('dice'), `${count}d${sides}`], [ctx.s('modifier'), String(mod)], [ctx.s('total'), String(results[0].total)]],
      });
    },
  }),

  'weighted-pick': textTool({
    input: { rows: 6, placeholder: 'ali 3\nsara 1\nomar 2' },
    strings: {
      label: F('One option per line: name and weight', 'خيار في كل سطر: الاسم والوزن'),
      count: F('How many to pick', 'كم تختار'),
      replace: F('Allow the same option twice', 'اسمح بتكرار الخيار'),
      picked: F('Picked', 'المختار'),
      options: F('Options', 'الخيارات'),
      bad: F('Each line needs a name and a weight, like ali 3', 'كل سطر يحتاج اسماً ووزناً، مثل ali 3'),
      few: F('Give me at least two options', 'أعطني خيارين على الأقل'),
    },
    options: [
      { name: 'count', type: 'number', value: '1', label: F('How many to pick', 'كم تختار') },
      { name: 'replace', type: 'checkbox', value: false, label: F('Allow the same option twice', 'اسمح بتكرار الخيار') },
    ],
    run(text, o, ctx) {
      const rows = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const items = rows.map((r) => {
        const m = r.match(/^(.+?)\s+(\d+(?:\.\d+)?)$/);
        if (!m) throw new Error(ctx.s('bad'));
        return { name: m[1].trim(), weight: Number(m[2]) };
      });
      if (items.length < 2) throw new Error(ctx.s('few'));
      const pool = [...items];
      const want = Math.min(items.length, Math.max(1, Number(o.count || 1)));
      const picked = [];
      for (let i = 0; i < want; i++) {
        if (!pool.length) break;
        const total = pool.reduce((a, b) => a + b.weight, 0);
        let r = Math.random() * total;
        let idx = 0;
        while (idx < pool.length - 1 && r > pool[idx].weight) { r -= pool[idx].weight; idx++; }
        picked.push(pool[idx].name);
        if (!o.replace) pool.splice(idx, 1);
      }
      return out(picked.join('\n'), ctx.s('picked'), { name: 'picked.txt', kv: [[ctx.s('picked'), picked.join(', ')], [ctx.s('options'), String(items.length)]] });
    },
  }),

  'random-mac': textTool({
    input: { rows: 2, placeholder: 'How many addresses' },
    strings: {
      label: F('How many addresses to make', 'كم عنواناً تريد'),
      count: F('Addresses', 'العناوين'),
      prefix: F('Keep this prefix (blank for random)', 'احتفظ بهذه البادئة (اتركها فارغة للعشوائي)'),
      upper: F('Uppercase letters', 'حروف كبيرة'),
      bad: F('Use a number from 1 to 100', 'استخدم رقماً من 1 إلى 100'),
      badPrefix: F('A prefix looks like 02:00:5e', 'البادئة تبدو مثل 02:00:5e'),
    },
    options: [
      { name: 'prefix', type: 'text', value: '', label: F('Keep this prefix', 'احتفظ بهذه البادئة') },
      { name: 'upper', type: 'checkbox', value: false, label: F('Uppercase letters', 'حروف كبيرة') },
    ],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error(ctx.s('bad'));
      const prefix = String(o.prefix || '').trim();
      if (prefix && !/^([0-9a-f]{2}:){0,5}[0-9a-f]{2}$/i.test(prefix)) throw new Error(ctx.s('badPrefix'));
      const fixed = prefix ? prefix.split(':').length : 0;
      const list = [];
      for (let i = 0; i < n; i++) {
        const parts = prefix ? prefix.toLowerCase().split(':') : [0x02, rand(256)];
        while (parts.length < 6) parts.push(rand(256));
        let mac = parts.map((p) => (typeof p === 'number' ? p : parseInt(p, 16)).toString(16).padStart(2, '0')).join(':');
        if (o.upper) mac = mac.toUpperCase();
        list.push(mac);
      }
      return out(list.join('\n'), ctx.s('count', { n: list.length }), { name: 'macs.txt', kv: [[ctx.s('count'), String(list.length)], [ctx.s('prefix'), fixed ? prefix : 'random']] });
    },
  }),

  'random-user-agent': textTool({
    input: { rows: 2, placeholder: 'How many' },
    strings: {
      label: F('How many user agents', 'كم وكيل مستخدم'),
      kind: F('Which kind', 'أي نوع'),
      any: F('A mix', 'مزيج'),
      desktop: F('Desktop browsers', 'متصفحات سطح المكتب'),
      mobile: F('Mobile browsers', 'متصفحات الجوال'),
      count: F('Agents', 'الوكلاء'),
      bad: F('Use a number from 1 to 50', 'استخدم رقماً من 1 إلى 50'),
    },
    options: [{ name: 'kind', type: 'select', value: 'any', label: F('Which kind', 'أي نوع'), options: [{ value: 'any', label: F('A mix', 'مزيج') }, { value: 'desktop', label: F('Desktop browsers', 'سطح المكتب') }, { value: 'mobile', label: F('Mobile browsers', 'الجوال') }] }],
    run(text, o, ctx) {
      const n = Number(String(text).trim() || 1);
      if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error(ctx.s('bad'));
      const pool = {
        desktop: [
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15',
          'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
        ],
        mobile: [
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
          'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
          'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36',
        ],
      };
      const kind = o.kind || 'any';
      const list = kind === 'any' ? [...pool.desktop, ...pool.mobile] : pool[kind];
      const picked = Array.from({ length: n }, () => list[rand(list.length)]);
      return out(picked.join('\n'), ctx.s('count', { n: picked.length }), { name: 'user-agents.txt', kv: [[ctx.s('count'), String(picked.length)], [ctx.s('kind'), kind]] });
    },
  }),
};

export default tools;
