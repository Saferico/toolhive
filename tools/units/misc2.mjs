/* tools/units/misc2.mjs — four more single-step conversions. */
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
    return out(fmt(r), ctx.s('result') + ': ' + fmt(r), { name: `${spec.to.toLowerCase()}.txt`, kv: [[ctx.s('result'), fmt(r)]] });
  },
});

export const tools = {
  'celsius-to-kelvin': conv({ from: '°C', to: 'K', fromAr: '°C', toAr: 'K', placeholder: '25', fn: (v) => v + 273.15 }),
  'watts-to-horsepower': conv({ from: 'watts', to: 'horsepower', fromAr: 'واط', toAr: 'حصان', placeholder: '1000', fn: (v) => v / 745.6998715822702 }),
  'knots-to-kmh': conv({ from: 'knots', to: 'km/h', fromAr: 'عقدة', toAr: 'كم/س', placeholder: '10', fn: (v) => v * 1.852 }),
  'oz-to-ml': conv({ from: 'US fluid ounces', to: 'millilitres', fromAr: 'أونصة سائلة', toAr: 'مل', placeholder: '8', fn: (v) => v * 29.5735295625 }),
};
