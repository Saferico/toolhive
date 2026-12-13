/* tools/units/convert.mjs — unit conversion.
 *
 * Two shapes, one factor table:
 *   - eight multi-unit converters, where you pick the unit on each side;
 *   - the single-pair converters people search for by name ("kg to lbs").
 * A factor is defined once, so every tool that uses it agrees with the others.
 * Where a unit has an exact legal definition (the international inch, the
 * avoirdupois pound, the US gallon) the exact value is used, not a rounded one.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const U = (factor, en, ar) => ({ factor, en, ar });

const FAMILIES = {
  length: {
    en: 'Length', ar: 'الطول',
    units: {
      mm: U(0.001, 'millimetres', 'ملليمتر'),
      cm: U(0.01, 'centimetres', 'سنتيمتر'),
      m: U(1, 'metres', 'متر'),
      km: U(1000, 'kilometres', 'كيلومتر'),
      in: U(0.0254, 'inches', 'بوصة'),
      ft: U(0.3048, 'feet', 'قدم'),
      yd: U(0.9144, 'yards', 'ياردة'),
      mi: U(1609.344, 'miles', 'ميل'),
      nmi: U(1852, 'nautical miles', 'ميل بحري'),
    },
  },
  mass: {
    en: 'Mass', ar: 'الكتلة',
    units: {
      mg: U(1e-6, 'milligrams', 'ملليجرام'),
      g: U(0.001, 'grams', 'جرام'),
      kg: U(1, 'kilograms', 'كيلوجرام'),
      t: U(1000, 'tonnes', 'طن'),
      oz: U(0.028349523125, 'ounces', 'أونصة'),
      lb: U(0.45359237, 'pounds', 'رطل'),
      st: U(6.35029318, 'stone', 'ستون'),
    },
  },
  volume: {
    en: 'Volume', ar: 'الحجم',
    units: {
      ml: U(0.001, 'millilitres', 'ملليلتر'),
      l: U(1, 'litres', 'لتر'),
      m3: U(1000, 'cubic metres', 'متر مكعب'),
      tsp: U(0.00492892159375, 'US teaspoons', 'ملعقة صغيرة'),
      tbsp: U(0.01478676478125, 'US tablespoons', 'ملعقة كبيرة'),
      'fl oz': U(0.0295735295625, 'US fluid ounces', 'أونصة سائلة'),
      cups: U(0.2365882365, 'US cups', 'كوب'),
      pt: U(0.473176473, 'US pints', 'باينت'),
      qt: U(0.946352946, 'US quarts', 'كوارت'),
      gal: U(3.785411784, 'US gallons', 'جالون أمريكي'),
      'gal uk': U(4.54609, 'UK gallons', 'جالون بريطاني'),
    },
  },
  area: {
    en: 'Area', ar: 'المساحة',
    units: {
      'mm²': U(1e-6, 'square millimetres', 'مليمتر مربع'),
      'cm²': U(1e-4, 'square centimetres', 'سنتيمتر مربع'),
      'm²': U(1, 'square metres', 'متر مربع'),
      ha: U(10000, 'hectares', 'هكتار'),
      'km²': U(1e6, 'square kilometres', 'كيلومتر مربع'),
      'in²': U(0.00064516, 'square inches', 'بوصة مربعة'),
      'ft²': U(0.09290304, 'square feet', 'قدم مربع'),
      'yd²': U(0.83612736, 'square yards', 'ياردة مربعة'),
      acres: U(4046.8564224, 'acres', 'فدان'),
      'mi²': U(2589988.110336, 'square miles', 'ميل مربع'),
    },
  },
  speed: {
    en: 'Speed', ar: 'السرعة',
    units: {
      'm/s': U(1, 'metres per second', 'متر في الثانية'),
      'km/h': U(1 / 3.6, 'kilometres per hour', 'كيلومتر في الساعة'),
      mph: U(0.44704, 'miles per hour', 'ميل في الساعة'),
      kn: U(0.5144444444444445, 'knots', 'عقدة'),
      'ft/s': U(0.3048, 'feet per second', 'قدم في الثانية'),
    },
  },
  data: {
    en: 'Data size', ar: 'حجم البيانات',
    units: {
      bit: U(0.125, 'bits', 'بت'),
      B: U(1, 'bytes', 'بايت'),
      KB: U(1000, 'kilobytes (1000 B)', 'كيلوبايت (1000 بايت)'),
      MB: U(1000000, 'megabytes (1000 KB)', 'ميجابايت (1000 كيلوبايت)'),
      GB: U(1e9, 'gigabytes (1000 MB)', 'جيجابايت (1000 ميجابايت)'),
      TB: U(1e12, 'terabytes (1000 GB)', 'تيرابايت (1000 جيجابايت)'),
      KiB: U(1024, 'kibibytes (1024 B)', 'كيبي بايت (1024 بايت)'),
      MiB: U(1048576, 'mebibytes (1024 KiB)', 'ميبي بايت'),
      GiB: U(1073741824, 'gibibytes (1024 MiB)', 'جيبي بايت'),
    },
  },
  time: {
    en: 'Time', ar: 'الزمن',
    units: {
      ns: U(1e-9, 'nanoseconds', 'نانوثانية'),
      'µs': U(1e-6, 'microseconds', 'ميكروثانية'),
      ms: U(0.001, 'milliseconds', 'مللي ثانية'),
      s: U(1, 'seconds', 'ثانية'),
      min: U(60, 'minutes', 'دقيقة'),
      h: U(3600, 'hours', 'ساعة'),
      day: U(86400, 'days', 'يوم'),
      week: U(604800, 'weeks', 'أسبوع'),
      year: U(31557600, 'Julian years (365.25 days)', 'سنة يوليانية (365.25 يوم)'),
    },
  },
};

/* Temperature is not a factor: it has an offset. */
const TEMP = {
  '°C': { en: 'degrees Celsius', ar: 'درجة مئوية', toK: (v) => v + 273.15, fromK: (v) => v - 273.15 },
  '°F': { en: 'degrees Fahrenheit', ar: 'درجة فهرنهايت', toK: (v) => (v - 32) * 5 / 9 + 273.15, fromK: (v) => (v - 273.15) * 9 / 5 + 32 },
  K: { en: 'kelvin', ar: 'كلفن', toK: (v) => v, fromK: (v) => v },
  '°R': { en: 'degrees Rankine', ar: 'درجة رانكين', toK: (v) => v * 5 / 9, fromK: (v) => v * 9 / 5 },
};

/* Ten significant digits, trailing zeros trimmed, plain digits for everyday
   magnitudes. A conversion is exact to the factor, so showing more than the
   double can hold would be false precision. */
export function fmtNum(v) {
  if (!Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a < 1e-9 || a >= 1e15) {
    const [m, e] = v.toExponential(9).split('e');
    return `${String(Number(m))}e${e}`;
  }
  return String(Number(v.toPrecision(10)));
}

const parseNumber = (text) => {
  const raw = String(text).trim().replace(/,/g, '').replace(/\u2212/g, '-').replace(/\s+/g, '');
  if (!raw) throw new Error('Enter a number');
  const v = Number(raw);
  if (!Number.isFinite(v)) throw new Error('Enter a number');
  return v;
};

const unitName = (family, key, lang) => FAMILIES[family].units[key][lang === 'ar' ? 'ar' : 'en'];
const tempName = (key, lang) => TEMP[key][lang === 'ar' ? 'ar' : 'en'];

function convertLinear(family, v, from, to) {
  const units = FAMILIES[family].units;
  return (v * units[from].factor) / units[to].factor;
}

function convertTemp(v, from, to) {
  return TEMP[to].fromK(TEMP[from].toK(v));
}

/* ------------------------------------------------------------------ tools */
function multiTool(family) {
  const units = Object.keys(FAMILIES[family].units);
  return {
    strings: {
      label: F('A value', 'قيمة'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Enter a number', 'أدخل عدداً'),
      from: F('From', 'من'),
      to: F('To', 'إلى'),
      result: F('Result', 'النتيجة'),
      all: F('The same value in every unit', 'القيمة نفسها بكل وحدة'),
    },
    mount(root, ctx) {
      const lang = ctx.lang;
      const opt = (u) => ({ value: u, label: unitName(family, u, lang) });
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '1', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'from', type: 'select', value: units[1], label: ctx.s('from'), options: units.map(opt) },
          { name: 'to', type: 'select', value: units[0], label: ctx.s('to'), options: units.map(opt) },
        ],
        run: (text, o) => {
          const v = parseNumber(text);
          const from = FAMILIES[family].units[o.from] ? o.from : units[1];
          const to = FAMILIES[family].units[o.to] ? o.to : units[0];
          const out = convertLinear(family, v, from, to);
          const body = `${fmtNum(v)} ${from} = ${fmtNum(out)} ${to}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: `${family}.txt` }],
            kv: [
              [ctx.s('result'), `${fmtNum(out)} ${to}`],
              ...units.map((u) => [u, fmtNum(convertLinear(family, v, from, u))]),
            ],
          };
        },
      });
    },
  };
}

function tempTool() {
  const units = Object.keys(TEMP);
  return {
    strings: {
      label: F('A temperature', 'درجة حرارة'),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Enter a number', 'أدخل عدداً'),
      from: F('From', 'من'),
      to: F('To', 'إلى'),
      result: F('Result', 'النتيجة'),
    },
    mount(root, ctx) {
      const lang = ctx.lang;
      const opt = (u) => ({ value: u, label: `${u} — ${tempName(u, lang)}` });
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '100', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'from', type: 'select', value: '°C', label: ctx.s('from'), options: units.map(opt) },
          { name: 'to', type: 'select', value: '°F', label: ctx.s('to'), options: units.map(opt) },
        ],
        run: (text, o) => {
          const v = parseNumber(text);
          const from = TEMP[o.from] ? o.from : '°C';
          const to = TEMP[o.to] ? o.to : '°F';
          if ((from === 'K' || from === '°R') && v < 0) throw new Error(ctx.lang === 'ar' ? 'لا يمكن أن تكون الحرارة المطلقة أقل من الصفر' : 'Absolute temperature cannot be below zero');
          const out = convertTemp(v, from, to);
          const body = `${fmtNum(v)} ${from} = ${fmtNum(out)} ${to}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'temperature.txt' }],
            kv: [
              [ctx.s('result'), `${fmtNum(out)} ${to}`],
              ...units.map((u) => [u, fmtNum(convertTemp(v, from, u))]),
            ],
          };
        },
      });
    },
  };
}

/* A fixed pair: one number in, one number out, with the factor shown so the
   reader can check the arithmetic. */
const FORMULA = {
  '°C>°F': '°F = °C × 9/5 + 32',
  '°F>°C': '°C = (°F − 32) × 5/9',
  '°C>K': 'K = °C + 273.15',
  'K>°C': '°C = K − 273.15',
  '°F>K': 'K = (°F − 32) × 5/9 + 273.15',
  'K>°F': '°F = (K − 273.15) × 9/5 + 32',
};

function pairTool(family, from, to, sample) {
  const isTemp = family === 'temp';
  return {
    strings: {
      label: isTemp
        ? F(`Temperature in ${TEMP[from].en}`, `درجة الحرارة بـ${TEMP[from].ar}`)
        : F(`A value in ${unitName(family, from, 'en')}`, `قيمة بـ${unitName(family, from, 'ar')}`),
      run: F('Convert', 'حوّل'),
      done: F('Converted', 'تم التحويل'),
      bad: F('Enter a number', 'أدخل عدداً'),
      result: F('Result', 'النتيجة'),
      factor: F('One step of the scale', 'خطوة واحدة في السلّم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: sample, dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const v = parseNumber(text);
          const out = isTemp ? convertTemp(v, from, to) : convertLinear(family, v, from, to);
          const body = `${fmtNum(v)} ${from} = ${fmtNum(out)} ${to}`;
          const factorRow = isTemp
            ? [ctx.s('factor'), FORMULA[`${from}>${to}`] || '']
            : [ctx.s('factor'), `1 ${from} = ${fmtNum(convertLinear(family, 1, from, to))} ${to}`];
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: `${from}-to-${to}.txt`.replace(/[^\w.\-]+/g, '') }],
            kv: [
              [ctx.s('result'), `${fmtNum(out)} ${to}`],
              factorRow,
            ],
          };
        },
      });
    },
  };
}

/* id: [family, from, to, sample input] */
const PAIRS = {
  'inches-to-cm': ['length', 'in', 'cm', '12'],
  'cm-to-inches': ['length', 'cm', 'in', '30.48'],
  'feet-to-meters': ['length', 'ft', 'm', '6'],
  'meters-to-feet': ['length', 'm', 'ft', '1.8288'],
  'miles-to-km': ['length', 'mi', 'km', '5'],
  'km-to-miles': ['length', 'km', 'mi', '8.04672'],
  'yards-to-meters': ['length', 'yd', 'm', '100'],
  'kg-to-lbs': ['mass', 'kg', 'lb', '70'],
  'lbs-to-kg': ['mass', 'lb', 'kg', '10'],
  'grams-to-ounces': ['mass', 'g', 'oz', '100'],
  'ounces-to-grams': ['mass', 'oz', 'g', '4'],
  'liters-to-gallons': ['volume', 'l', 'gal', '10'],
  'gallons-to-liters': ['volume', 'gal', 'l', '5'],
  'ml-to-cups': ['volume', 'ml', 'cups', '500'],
  'sqft-to-sqm': ['area', 'ft²', 'm²', '1000'],
  'sqm-to-sqft': ['area', 'm²', 'ft²', '100'],
  'acres-to-hectares': ['area', 'acres', 'ha', '10'],
  'hectares-to-acres': ['area', 'ha', 'acres', '5'],
  'mph-to-kmh': ['speed', 'mph', 'km/h', '60'],
  'kmh-to-mph': ['speed', 'km/h', 'mph', '100'],
  'knots-to-mph': ['speed', 'kn', 'mph', '20'],
  'mb-to-gb': ['data', 'MB', 'GB', '2048'],
  'gb-to-mb': ['data', 'GB', 'MB', '1.5'],
  'bytes-to-mb': ['data', 'B', 'MB', '1500000'],
  'celsius-to-fahrenheit': ['temp', '°C', '°F', '100'],
  'fahrenheit-to-celsius': ['temp', '°F', '°C', '212'],
};

const tools = {
  'length-convert': multiTool('length'),
  'mass-convert': multiTool('mass'),
  'volume-convert': multiTool('volume'),
  'area-convert': multiTool('area'),
  'speed-convert': multiTool('speed'),
  'data-size-convert': multiTool('data'),
  'time-convert': multiTool('time'),
  'temperature-convert': tempTool(),
};

for (const [id, [family, from, to, sample]] of Object.entries(PAIRS)) {
  tools[id] = pairTool(family, from, to, sample);
}

export { tools };
export default tools;
