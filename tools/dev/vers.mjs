/* tools/dev/vers.mjs — semantic versions: bump one, or sort a list of them. */
import { textTool, out, F } from '../_kit.mjs';

const RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/;

export function parseVersion(s) {
  const m = String(s).trim().match(RE);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] || '', build: m[5] || '' };
}

export function compareVersions(a, b) {
  const x = parseVersion(a), y = parseVersion(b);
  if (!x || !y) return String(a).localeCompare(String(b));
  for (const k of ['major', 'minor', 'patch']) if (x[k] !== y[k]) return x[k] - y[k];
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  const xs = x.pre.split('.'), ys = y.pre.split('.');
  for (let i = 0; i < Math.max(xs.length, ys.length); i++) {
    const p = xs[i], q = ys[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    const pn = /^\d+$/.test(p), qn = /^\d+$/.test(q);
    if (pn && qn) { if (Number(p) !== Number(q)) return Number(p) - Number(q); }
    else if (pn) return -1;
    else if (qn) return 1;
    else if (p !== q) return p < q ? -1 : 1;
  }
  return 0;
}

export const tools = {
  'semver-bump': textTool({
    input: { rows: 2, placeholder: '1.4.2' },
    strings: {
      label: F('A version like 1.4.2', 'إصدار مثل 1.4.2'),
      part: F('Bump', 'ارفع'),
      done: F('Bumped', 'تم الرفع'),
      bad: F('Use a version like 1.4.2 or 2.0.0-beta.1', 'استخدم إصداراً مثل 1.4.2 أو 2.0.0-beta.1'),
    },
    options: [{
      name: 'part', type: 'select', value: 'patch', label: F('Bump', 'ارفع'),
      options: [
        { value: 'major', label: F('Major', 'الرئيسي') },
        { value: 'minor', label: F('Minor', 'الفرعي') },
        { value: 'patch', label: F('Patch', 'الترقيعي') },
        { value: 'prerelease', label: F('Prerelease', 'ما قبل الإصدار') },
      ],
    }],
    run(text, o, ctx) {
      const v = parseVersion(text);
      if (!v) throw new Error(ctx.s('bad'));
      const part = o.part || 'patch';
      let next;
      if (part === 'major') next = `${v.major + 1}.0.0`;
      else if (part === 'minor') next = `${v.major}.${v.minor + 1}.0`;
      else if (part === 'patch') next = `${v.major}.${v.minor}.${v.patch + 1}`;
      else {
        if (!v.pre) next = `${v.major}.${v.minor}.${v.patch}-beta.1`;
        else {
          const bits = v.pre.split('.');
          const last = bits[bits.length - 1];
          if (/^\d+$/.test(last)) bits[bits.length - 1] = String(Number(last) + 1);
          else bits.push('1');
          next = `${v.major}.${v.minor}.${v.patch}-${bits.join('.')}`;
        }
      }
      return out(next, ctx.s('done'), { name: 'version.txt' });
    },
  }),

  'version-sort': textTool({
    input: { rows: 8, placeholder: '1.10.0\n1.9.3\n2.0.0-rc.1\n2.0.0' },
    strings: {
      label: F('One version per line', 'إصدار في كل سطر'),
      order: F('Order', 'الترتيب'),
      asc: F('Oldest first', 'الأقدم أولاً'),
      desc: F('Newest first', 'الأحدث أولاً'),
      count: F('Versions', 'الإصدارات'),
      bad: F('No versions found', 'لم أجد إصدارات'),
    },
    options: [{
      name: 'order', type: 'select', value: 'asc', label: F('Order', 'الترتيب'),
      options: [{ value: 'asc', label: F('Oldest first', 'الأقدم أولاً') }, { value: 'desc', label: F('Newest first', 'الأحدث أولاً') }],
    }],
    run(text, o, ctx) {
      const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) throw new Error(ctx.s('bad'));
      const sorted = [...lines].sort(compareVersions);
      if ((o.order || 'asc') === 'desc') sorted.reverse();
      return out(sorted.join('\n'), ctx.s('count', { n: sorted.length }), {
        name: 'versions.txt', kv: [[ctx.s('count'), String(sorted.length)]],
      });
    },
  }),
};

export default tools;
