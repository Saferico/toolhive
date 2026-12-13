/* tools/web/agents.mjs — read a user-agent string. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function parseUA(ua) {
  const s = String(ua).trim();
  const pick = (re) => { const m = s.match(re); return m ? m[1] : null; };
  let browser = 'Unknown';
  let version = '';
  if (/Edg\//.test(s)) { browser = 'Edge'; version = pick(/Edg\/([\d.]+)/); }
  else if (/OPR\//.test(s)) { browser = 'Opera'; version = pick(/OPR\/([\d.]+)/); }
  else if (/Firefox\//.test(s)) { browser = 'Firefox'; version = pick(/Firefox\/([\d.]+)/); }
  else if (/Chrome\//.test(s)) { browser = 'Chrome'; version = pick(/Chrome\/([\d.]+)/); }
  else if (/Version\/[\d.]+.*Safari\//.test(s)) { browser = 'Safari'; version = pick(/Version\/([\d.]+)/); }

  let engine = 'Unknown';
  if (/Gecko\/\d/.test(s) && /Firefox\//.test(s)) engine = 'Gecko';
  else if (/AppleWebKit\//.test(s)) engine = /Chrome\/|Edg\/|OPR\//.test(s) ? 'Blink' : 'WebKit';

  let os = 'Unknown';
  let device = 'Desktop';
  if (/Windows NT 10\.0/.test(s)) os = 'Windows 10 or 11';
  else if (/Windows NT 6\.3/.test(s)) os = 'Windows 8.1';
  else if (/Windows NT/.test(s)) os = 'Windows';
  else if (/iPhone|iPad|iPod/.test(s)) os = 'iOS';
  else if (/Android/.test(s)) os = 'Android';
  else if (/Mac OS X/.test(s)) os = 'macOS';
  else if (/CrOS/.test(s)) os = 'ChromeOS';
  else if (/Linux/.test(s)) os = 'Linux';
  if (/Mobile|iPhone|iPod|Android.*Mobile/.test(s)) device = 'Mobile';
  else if (/iPad|Tablet/.test(s)) device = 'Tablet';

  return { browser, version: version || '', engine, os, device };
}

export const tools = {
  'user-agent-parse': {
    strings: {
      label: F('A user-agent string', 'سلسلة وكيل المستخدم'),
      run: F('Read it', 'اقرأها'),
      done: F('Read', 'تم'),
      browser: F('Browser', 'المتصفح'),
      version: F('Version', 'الإصدار'),
      engine: F('Engine', 'المحرك'),
      os: F('Operating system', 'نظام التشغيل'),
      device: F('Device', 'الجهاز'),
      bad: F('Paste a user-agent string first', 'الصق سلسلة وكيل المستخدم أولاً'),
      unknown: F('Not recognised', 'غير معروف'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 4, placeholder: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = text.trim();
          if (!raw) throw new Error(ctx.s('bad'));
          const r = parseUA(raw);
          const body = `${ctx.s('browser')}: ${r.browser}${r.version ? ' ' + r.version : ''}\n${ctx.s('engine')}: ${r.engine}\n${ctx.s('os')}: ${r.os}\n${ctx.s('device')}: ${r.device}`;
          return {
            text: body,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'user-agent.txt' }],
            kv: [
              [ctx.s('browser'), r.browser === 'Unknown' ? ctx.s('unknown') : r.browser],
              [ctx.s('version'), r.version || '—'],
              [ctx.s('engine'), r.engine],
              [ctx.s('os'), r.os],
              [ctx.s('device'), r.device],
            ],
          };
        },
      });
    },
  },
};

export default tools;
