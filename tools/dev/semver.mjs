/* tools/dev/semver.mjs — compare semantic versions and test a range. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function parse(v) {
  const m = String(v).trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/);
  if (!m) return null;
  return {
    major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]),
    pre: m[4] ? m[4].split('.') : [],
  };
}

function cmpIdent(a, b) {
  const an = /^\d+$/.test(a), bn = /^\d+$/.test(b);
  if (an && bn) return Math.sign(Number(a) - Number(b));
  if (an) return -1;
  if (bn) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function compare(x, y) {
  const a = parse(x), b = parse(y);
  if (!a || !b) return null;
  for (const k of ['major', 'minor', 'patch']) {
    if (a[k] !== b[k]) return Math.sign(a[k] - b[k]);
  }
  if (!a.pre.length && !b.pre.length) return 0;
  if (!a.pre.length) return 1;
  if (!b.pre.length) return -1;
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    if (a.pre[i] === undefined) return -1;
    if (b.pre[i] === undefined) return 1;
    const c = cmpIdent(a.pre[i], b.pre[i]);
    if (c) return c;
  }
  return 0;
}

function parts(v) {
  const p = parse(v);
  if (!p) throw new Error('BAD_VERSION');
  return [p.major, p.minor, p.patch];
}

function upper(ver, op) {
  const [ma, mi, pa] = parts(ver);
  if (op === '^') {
    if (ma > 0) return `${ma + 1}.0.0`;
    if (mi > 0) return `0.${mi + 1}.0`;
    return `0.0.${pa + 1}`;
  }
  if (op === '~') return `${ma}.${mi + 1}.0`;
  return null;
}

export function satisfies(version, range) {
  if (!parse(version)) throw new Error('BAD_VERSION');
  const sets = String(range).split('||').map((s) => s.trim()).filter(Boolean);
  if (!sets.length) throw new Error('BAD_RANGE');
  return sets.some((set) => {
    const tokens = set.split(/\s+/).filter(Boolean);
    return tokens.every((tok) => {
      if (tok === '*' || tok === 'x' || tok === 'X') return true;
      const m = tok.match(/^(\^|~|>=|<=|>|<|=)?(.+)$/);
      const op = m[1] || '=';
      const ver = m[2].replace(/^v/, '');
      if (/^[xX]$|\.\*$/.test(ver)) {
        const base = ver.replace(/\.?[xX*]+$/, '');
        return base === '' || compare(version, base + '.0.0') >= 0;
      }
      const [ma, mi, pa] = parts(ver);
      if (op === '^' || op === '~') {
        const hi = upper(`${ma}.${mi}.${pa}`, op);
        return compare(version, `${ma}.${mi}.${pa}`) >= 0 && compare(version, hi) < 0;
      }
      const c = compare(version, `${ma}.${mi}.${pa}`);
      if (op === '>=') return c >= 0;
      if (op === '<=') return c <= 0;
      if (op === '>') return c > 0;
      if (op === '<') return c < 0;
      return c === 0;
    });
  });
}

export const tools = {
  'semver-compare': {
    strings: {
      label: F('Two versions, one per line', 'إصداران، واحد في كل سطر'),
      run: F('Compare', 'قارن'),
      done: F('Compared', 'تمت المقارنة'),
      bad: F('Each line must be a version like 1.2.3 or 2.0.0-beta.1', 'كل سطر يجب أن يكون إصداراً مثل 1.2.3 أو 2.0.0-beta.1'),
      result: F('Result', 'النتيجة'),
      first: F('First', 'الأول'),
      second: F('Second', 'الثاني'),
      pre: F('Pre-release', 'إصدار مبدئي'),
      older: F('Sorts first', 'يأتي أولاً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '1.10.0\n1.9.0', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (lines.length !== 2 || !parse(lines[0]) || !parse(lines[1])) throw new Error(ctx.s('bad'));
          const c = compare(lines[0], lines[1]);
          const sym = c > 0 ? '>' : c < 0 ? '<' : '=';
          const body = `${lines[0]} ${sym} ${lines[1]}`;
          const a = parse(lines[0]), b = parse(lines[1]);
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'semver.txt' }],
            kv: [
              [ctx.s('result'), String(c)],
              [ctx.s('older'), c <= 0 ? lines[0] : lines[1]],
              [ctx.s('pre'), String(a.pre.length > 0) + ' / ' + String(b.pre.length > 0)],
            ],
          };
        },
      });
    },
  },
  'semver-satisfies': {
    strings: {
      label: F('A version on the first line, a range on the second', 'الإصدار في السطر الأول والنطاق في الثاني'),
      run: F('Check', 'افحص'),
      done: F('Checked', 'تم الفحص'),
      bad: F('Put a version on line one and a range on line two, like 1.4.2 and ^1.2.0', 'ضع إصداراً في السطر الأول ونطاقاً في الثاني، مثل 1.4.2 و^1.2.0'),
      badRange: F('That range is not valid', 'هذا النطاق غير صالح'),
      version: F('Version', 'الإصدار'),
      range: F('Range', 'النطاق'),
      result: F('Satisfies', 'يطابق'),
      any: F('Any', 'أي إصدار'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: '1.4.2\n^1.2.0', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'any', type: 'checkbox', value: true, label: ctx.s('any') }],
        run: (text) => {
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (lines.length !== 2) throw new Error(ctx.s('bad'));
          if (!parse(lines[0])) throw new Error(ctx.s('bad'));
          let ok;
          try { ok = satisfies(lines[0], lines[1]); } catch { throw new Error(ctx.s('badRange')); }
          const body = String(ok);
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'semver-range.txt' }],
            kv: [
              [ctx.s('version'), lines[0]],
              [ctx.s('range'), lines[1]],
              [ctx.s('result'), String(ok)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
