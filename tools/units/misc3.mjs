/* tools/units/misc3.mjs — six more one-step conversions. */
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
  'kelvin-to-celsius': conv({ from: 'kelvin', to: '°C', fromAr: 'كلفن', toAr: '°C', placeholder: '298.15', slug: 'celsius', fn: (v) => v - 273.15 }),
  'kg-to-stone': conv({ from: 'kilograms', to: 'stone', fromAr: 'كيلوجرام', toAr: 'ستون', placeholder: '70', slug: 'stone', fn: (v) => v / 6.35029318 }),
  'mbps-to-mbs': conv({ from: 'megabits per second', to: 'megabytes per second', fromAr: 'ميجابت/ث', toAr: 'ميجابايت/ث', placeholder: '100', slug: 'mbs', fn: (v) => v / 8 }),
  'kw-to-hp': conv({ from: 'kilowatts', to: 'horsepower', fromAr: 'كيلوواط', toAr: 'حصان', placeholder: '100', slug: 'hp', fn: (v) => v / 0.7456998715822702 }),
  'psi-to-bar': conv({ from: 'psi', to: 'bar', fromAr: 'psi', toAr: 'بار', placeholder: '32', slug: 'bar', fn: (v) => v * 0.0689475729 }),
  'miles-to-nautical': conv({ from: 'miles', to: 'nautical miles', fromAr: 'ميل', toAr: 'ميل بحري', placeholder: '100', slug: 'nautical', fn: (v) => v / 1.150779448 }),
};
