/* tools/files/paths.mjs — clean up file paths, one per line. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function normalisePath(input, style = 'posix') {
  const raw = String(input).trim();
  if (!raw) return '';
  const win = style === 'windows';
  const sep = win ? '\\' : '/';
  const driveMatch = raw.match(/^([A-Za-z]:)/);
  const drive = driveMatch ? driveMatch[1].toUpperCase() : '';
  let rest = drive ? raw.slice(drive.length) : raw;
  const lead = (rest.match(/^[\\/]+/) || [''])[0];
  const absolute = lead.length > 0;
  const unc = win && lead.length >= 2 && !drive;
  const segs = rest.split(/[\\/]+/);
  const stack = [];
  for (const seg of segs) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length && stack[stack.length - 1] !== '..') stack.pop();
      else if (!absolute && !drive) stack.push('..');
      continue;
    }
    stack.push(seg);
  }
  const trailing = /[\\/]$/.test(rest) && stack.length > 0;
  const joined = stack.join(sep);
  let out = `${drive}${unc ? sep + sep : absolute ? sep : ''}${joined}`;
  if (trailing && out && !out.endsWith(sep)) out += sep;
  return out || (drive ? `${drive}${sep}` : absolute ? sep : '.');
}

export const tools = {
  'path-normalize': {
    strings: {
      label: F('Paths, one per line', 'مسارات، كل واحد في سطر'),
      run: F('Clean them up', 'نظّفها'),
      done: F('Cleaned {n} paths', 'نُظّف {n} مساراً'),
      doneOne: F('Cleaned 1 path', 'نُظّف مسار واحد'),
      style: F('Write the result for', 'اكتب الناتج بأسلوب'),
      paths: F('Paths', 'المسارات'),
      changed: F('Changed', 'تغيّر'),
      bad: F('Nothing to clean up', 'لا شيء لتنظيفه'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 5, placeholder: '/home/ada//docs/../notes.txt', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'style', type: 'select', value: 'posix', label: ctx.s('style'), options: [
          { value: 'posix', label: 'Linux / macOS (/)' },
          { value: 'windows', label: 'Windows (\\)' },
        ] }],
        run: (text, o) => {
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (!lines.length) throw new Error(ctx.s('bad'));
          const style = o.style === 'windows' ? 'windows' : 'posix';
          const out = lines.map((l) => normalisePath(l, style));
          let changed = 0;
          for (let i = 0; i < lines.length; i++) if (lines[i] !== out[i]) changed += 1;
          const body = out.join('\n');
          return {
            text: body,
            note: lines.length === 1 ? ctx.s('doneOne') : ctx.s('done', { n: lines.length }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'paths.txt' }],
            kv: [
              [ctx.s('paths'), String(lines.length)],
              [ctx.s('changed'), String(changed)],
              [ctx.s('style'), style === 'windows' ? 'Windows' : 'Linux / macOS'],
            ],
          };
        },
      });
    },
  },
};

export default tools;
