/* tools/units/misc4.mjs — ten more single-step conversions. */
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
  'stone-to-lbs': conv({ from: 'stone', to: 'pounds', fromAr: 'ستون', toAr: 'رطل', placeholder: '11', slug: 'pounds', fn: (v) => v * 14 }),
  'ml-to-litres': conv({ from: 'millilitres', to: 'litres', fromAr: 'مليلتر', toAr: 'لتر', placeholder: '500', slug: 'litres', fn: (v) => v / 1000 }),
  'meters-to-yards': conv({ from: 'metres', to: 'yards', fromAr: 'متر', toAr: 'ياردة', placeholder: '100', slug: 'yards', fn: (v) => v * 1.0936133 }),
  'km-to-meters': conv({ from: 'kilometres', to: 'metres', fromAr: 'كيلومتر', toAr: 'متر', placeholder: '5', slug: 'metres', fn: (v) => v * 1000 }),
  'days-to-hours': conv({ from: 'days', to: 'hours', fromAr: 'يوم', toAr: 'ساعة', placeholder: '3', slug: 'hours', fn: (v) => v * 24 }),
  'weeks-to-days': conv({ from: 'weeks', to: 'days', fromAr: 'أسبوع', toAr: 'يوم', placeholder: '4', slug: 'days', fn: (v) => v * 7 }),
  'kb-to-mb': conv({ from: 'kilobytes', to: 'megabytes', fromAr: 'كيلوبايت', toAr: 'ميجابايت', placeholder: '2048', slug: 'megabytes', fn: (v) => v / 1024 }),
  'joules-to-calories': conv({ from: 'joules', to: 'calories', fromAr: 'جول', toAr: 'سعرة', placeholder: '4184', slug: 'calories', fn: (v) => v / 4.184 }),
  'bar-to-psi': conv({ from: 'bar', to: 'psi', fromAr: 'بار', toAr: 'psi', placeholder: '2', slug: 'psi', fn: (v) => v * 14.5037738 }),
  'mps-to-kmh': conv({ from: 'metres per second', to: 'km/h', fromAr: 'متر/ث', toAr: 'كم/س', placeholder: '10', slug: 'kmh', fn: (v) => v * 3.6 }),
};
