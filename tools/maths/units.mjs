/* tools/maths/units.mjs — length, mass, volume and temperature. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const UNITS = {
  m: ['length', 1, 'metres', 'متر'], km: ['length', 1000, 'kilometres', 'كيلومتر'], cm: ['length', 0.01, 'centimetres', 'سنتيمتر'],
  mm: ['length', 0.001, 'millimetres', 'مليمتر'], mi: ['length', 1609.344, 'miles', 'ميل'], yd: ['length', 0.9144, 'yards', 'ياردة'],
  ft: ['length', 0.3048, 'feet', 'قدم'], in: ['length', 0.0254, 'inches', 'بوصة'],
  kg: ['mass', 1, 'kilograms', 'كيلوجرام'], g: ['mass', 0.001, 'grams', 'جرام'], mg: ['mass', 0.000001, 'milligrams', 'مليجرام'],
  t: ['mass', 1000, 'tonnes', 'طن'], lb: ['mass', 0.45359237, 'pounds', 'رطل'], oz: ['mass', 0.028349523125, 'ounces', 'أونصة'],
  L: ['volume', 1, 'litres', 'لتر'], mL: ['volume', 0.001, 'millilitres', 'مليلتر'], 'gal (US)': ['volume', 3.785411784, 'US gallons', 'جالون أمريكي'],
  'pt (US)': ['volume', 0.473176473, 'US pints', 'باينت أمريكي'],
  C: ['temp', 1, 'Celsius', 'مئوية'], F: ['temp', 1, 'Fahrenheit', 'فهرنهايت'], K: ['temp', 1, 'Kelvin', 'كلفن'],
};

const toBase = (v, u) => (u === 'C' ? v : u === 'F' ? (v - 32) * 5 / 9 : u === 'K' ? v - 273.15 : v * UNITS[u][1]);
const fromBase = (v, u) => (u === 'C' ? v : u === 'F' ? v * 9 / 5 + 32 : u === 'K' ? v + 273.15 : v / UNITS[u][1]);

export const tools = {
  'unit-convert': {
    strings: {
      label: F('A number', 'عدد'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Enter a number', 'أدخل عدداً'),
      mismatch: F('Those two units measure different things', 'هاتان الوحدتان تقيسان شيئين مختلفين'),
      from: F('From', 'من'),
      to: F('To', 'إلى'),
      result: F('Result', 'النتيجة'),
      family: F('Measures', 'يقيس'),
    },
    mount(root, ctx) {
      const lang = ctx.lang;
      const label = (u) => `${u} — ${lang === 'ar' ? UNITS[u][3] : UNITS[u][2]}`;
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '1', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'from', type: 'select', value: 'km', label: ctx.s('from'), options: Object.keys(UNITS).map((u) => ({ value: u, label: label(u) })) },
          { name: 'to', type: 'select', value: 'm', label: ctx.s('to'), options: Object.keys(UNITS).map((u) => ({ value: u, label: label(u) })) },
        ],
        run: (text, o) => {
          const v = Number(text.trim().replace(/,/g, ''));
          if (!Number.isFinite(v)) throw new Error(ctx.s('bad'));
          const from = UNITS[o.from] ? o.from : 'km';
          const to = UNITS[o.to] ? o.to : 'm';
          if (UNITS[from][0] !== UNITS[to][0]) throw new Error(ctx.s('mismatch'));
          const out = fromBase(toBase(v, from), to);
          const rounded = Math.abs(out) >= 1e-6 ? Number(out.toPrecision(12)) : out;
          const body = `${v} ${from} = ${rounded} ${to}`;
          const names = { length: F('length', 'طول'), mass: F('mass', 'كتلة'), volume: F('volume', 'حجم'), temp: F('temperature', 'حرارة') };
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'unit-convert.txt' }],
            kv: [
              [ctx.s('result'), `${rounded} ${to}`],
              [ctx.s('family'), names[UNITS[from][0]][lang]],
            ],
          };
        },
      });
    },
  },
};

export default tools;
