/* tools/units/misc5.mjs — five more conversions: area, speed, cooking volumes. */
import { textTool, out, F } from '../_kit.mjs';

const num = (t) => Number(String(t).trim().replace(/,/g, ''));
const fmt = (n) => String(Math.round(n * 1e6) / 1e6);

const conv = (spec) => textTool({
  input: { rows: 2, placeholder: spec.placeholder },
  strings: {
    label: F(`Value in ${spec.from}`, `القيمة بـ${spec.fromAr}`),
    result: F(`In ${spec.to}`, `بالـ${spec.toAr}`),
    bad: F('Use a number', 'استخدم رقماً'),
  },
  run(text, o, ctx) {
    const v = num(text);
    if (Number.isNaN(v)) throw new Error(ctx.s('bad'));
    const r = spec.fn(v);
    return out(fmt(r), ctx.s('result') + ': ' + fmt(r), { name: `${spec.slug}.txt`, kv: [[ctx.s('result'), fmt(r)]] });
  },
});

export const tools = {
  'sqkm-to-sqmi': conv({ from: 'square kilometres', to: 'square miles', fromAr: 'كم²', toAr: 'ميل²', placeholder: '100', slug: 'sqmi', fn: (v) => v / 2.58998811 }),
  'hectares-to-sqkm': conv({ from: 'hectares', to: 'square kilometres', fromAr: 'هكتار', toAr: 'كم²', placeholder: '250', slug: 'sqkm', fn: (v) => v / 100 }),
  'mph-to-mps': conv({ from: 'miles per hour', to: 'metres per second', fromAr: 'ميل/س', toAr: 'متر/ث', placeholder: '60', slug: 'mps', fn: (v) => v * 0.44704 }),
  'tbsp-to-ml': conv({ from: 'tablespoons', to: 'millilitres', fromAr: 'ملعقة كبيرة', toAr: 'مل', placeholder: '2', slug: 'ml', fn: (v) => v * 14.7867648 }),
  'cups-to-litres': conv({ from: 'US cups', to: 'litres', fromAr: 'كوب أمريكي', toAr: 'لتر', placeholder: '4', slug: 'litres', fn: (v) => v * 0.2365882365 }),
};
