/* tools/maths/geometry2.mjs — shapes and sizes: aspect ratios, lines, circles. */
import { textTool, out, F } from '../_kit.mjs';

const gcd = (a, b) => (b ? gcd(b, Math.abs(a) % Math.abs(b)) : Math.abs(a));
const trim = (n) => String(Math.round(n * 1e4) / 1e4);

export const tools = {
  'aspect-ratio': textTool({
    input: { rows: 2, placeholder: '1920x1080' },
    strings: {
      label: F('A size like 1920x1080', 'مقاس مثل 1920x1080'),
      width: F('New width', 'العرض الجديد'),
      height: F('New height', 'الارتفاع الجديد'),
      ratio: F('Ratio', 'النسبة'),
      decimal: F('As a decimal', 'كعدد عشري'),
      bad: F('Use a size like 1920x1080', 'استخدم مقاساً مثل 1920x1080'),
    },
    options: [{ name: 'width', type: 'number', value: '', label: F('New width', 'العرض الجديد') }],
    run(text, o, ctx) {
      const m = String(text).trim().match(/^(\d+(?:\.\d+)?)\s*[x×:]\s*(\d+(?:\.\d+)?)$/i);
      if (!m) throw new Error(ctx.s('bad'));
      const w = Number(m[1]), h = Number(m[2]);
      if (!w || !h) throw new Error(ctx.s('bad'));
      const g = gcd(Math.round(w), Math.round(h)) || 1;
      const ratio = `${Math.round(w) / g}:${Math.round(h) / g}`;
      const newWidth = o.width === null || o.width === '' ? null : Number(o.width);
      const rows = [[ctx.s('ratio'), ratio], [ctx.s('decimal'), trim(w / h)]];
      if (newWidth) rows.push([ctx.s('width'), trim(newWidth)], [ctx.s('height'), trim((newWidth * h) / w)]);
      return out(rows.map(([k, v]) => `${k}: ${v}`).join('\n'), ctx.s('ratio'), { name: 'ratio.txt', kv: rows });
    },
  }),

  'slope-line': textTool({
    input: { rows: 2, placeholder: '0 0 2 4' },
    strings: {
      label: F('Two points: x1 y1 x2 y2', 'نقطتان: x1 y1 x2 y2'),
      slope: F('Slope', 'الميل'),
      intercept: F('Y intercept', 'تقاطع Y'),
      distance: F('Distance', 'المسافة'),
      midpoint: F('Midpoint', 'نقطة المنتصف'),
      angle: F('Angle from horizontal', 'الزاوية عن الأفق'),
      equation: F('Equation', 'المعادلة'),
      bad: F('Use four numbers: x1 y1 x2 y2', 'استخدم أربعة أرقام: x1 y1 x2 y2'),
      vertical: F('The line is vertical, so it has no slope', 'الخط عمودي، فلا ميل له'),
    },
    run(text, o, ctx) {
      const p = String(text).trim().split(/[\s,]+/).map(Number);
      if (p.length !== 4 || p.some((n) => !Number.isFinite(n))) throw new Error(ctx.s('bad'));
      const [x1, y1, x2, y2] = p;
      const dx = x2 - x1, dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      const mid = `${trim((x1 + x2) / 2)}, ${trim((y1 + y2) / 2)}`;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const rows = [[ctx.s('distance'), trim(dist)], [ctx.s('midpoint'), mid], [ctx.s('angle'), `${trim(angle)}°`]];
      if (dx === 0) rows.unshift([ctx.s('slope'), ctx.s('vertical')]);
      else {
        const m = dy / dx, b = y1 - m * x1;
        rows.unshift([ctx.s('slope'), trim(m)], [ctx.s('intercept'), trim(b)], [ctx.s('equation'), `y = ${trim(m)}x ${b < 0 ? '-' : '+'} ${trim(Math.abs(b))}`]);
      }
      return out(rows.map(([k, v]) => `${k}: ${v}`).join('\n'), ctx.s('slope'), { name: 'line.txt', kv: rows });
    },
  }),

  'circle-calc': textTool({
    input: { rows: 2, placeholder: '5' },
    strings: {
      label: F('A length for the circle', 'طول للدائرة'),
      what: F('What that length is', 'ما هو هذا الطول'),
      radius: F('Radius', 'نصف القطر'),
      diameter: F('Diameter', 'القطر'),
      circumference: F('Circumference', 'المحيط'),
      area: F('Area', 'المساحة'),
      bad: F('Use a positive number', 'استخدم رقماً موجباً'),
    },
    options: [{
      name: 'what', type: 'select', value: 'radius', label: F('What that length is', 'ما هو هذا الطول'),
      options: [{ value: 'radius', label: F('Radius', 'نصف القطر') }, { value: 'diameter', label: F('Diameter', 'القطر') }, { value: 'circumference', label: F('Circumference', 'المحيط') }],
    }],
    run(text, o, ctx) {
      const v = Number(String(text).trim());
      if (!Number.isFinite(v) || v <= 0) throw new Error(ctx.s('bad'));
      const what = o.what || 'radius';
      const r = what === 'radius' ? v : what === 'diameter' ? v / 2 : v / (2 * Math.PI);
      const rows = [
        [ctx.s('radius'), trim(r)],
        [ctx.s('diameter'), trim(r * 2)],
        [ctx.s('circumference'), trim(2 * Math.PI * r)],
        [ctx.s('area'), trim(Math.PI * r * r)],
      ];
      return out(rows.map(([k, val]) => `${k}: ${val}`).join('\n'), ctx.s('area'), { name: 'circle.txt', kv: rows });
    },
  }),
};

export default tools;
