/* tools/dev/http.mjs — read a raw header block, or turn a curl call into fetch. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function parseHeaders(raw) {
  const lines = String(raw).replace(/\r\n/g, '\n').split('\n');
  const first = lines[0] && !/^[\w-]+\s*:/.test(lines[0].trim()) ? lines[0].trim() : '';
  const headers = [];
  for (const line of lines.slice(first ? 1 : 0)) {
    if (!line.trim()) continue;
    if (/^[ \t]/.test(line) && headers.length) {
      headers[headers.length - 1].value += ' ' + line.trim();
      continue;
    }
    const idx = line.indexOf(':');
    if (idx < 1) continue;
    headers.push({ name: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() });
  }
  return { first, headers };
}

function splitArgs(src) {
  const s = String(src).replace(/\\\r?\n/g, ' ').replace(/\r?\n/g, ' ');
  const out = [];
  let cur = '', q = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === q) q = null;
      else if (ch === '\\' && q === '"') { cur += s[i + 1] ?? ''; i += 1; }
      else cur += ch;
    } else if (ch === "'" || ch === '"') q = ch;
    else if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } }
    else if (ch === '\\') { cur += s[i + 1] ?? ''; i += 1; }
    else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

const VALUE_FLAGS = new Set(['-X', '--request', '-H', '--header', '-d', '--data', '--data-raw', '--data-binary',
  '--data-urlencode', '-u', '--user', '-b', '--cookie', '-A', '--user-agent', '-e', '--referer', '--url',
  '-F', '--form', '-o', '--output', '--connect-timeout', '-m', '--max-time', '--retry']);

export function curlToFetch(src) {
  const args = splitArgs(src).filter(Boolean);
  if (!args.length || args[0].toLowerCase() !== 'curl') throw new Error('NOT_CURL');
  let method = '', url = '', body = '', auth = '';
  const headers = [];
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    const takeValue = () => {
      const eq = a.indexOf('=');
      if (a.startsWith('--') && eq > 2) return a.slice(eq + 1);
      i += 1;
      return args[i] ?? '';
    };
    if (a === '-X' || a === '--request') method = takeValue().toUpperCase();
    else if (a === '-H' || a === '--header') {
      const h = takeValue();
      const idx = h.indexOf(':');
      if (idx > 0) headers.push([h.slice(0, idx).trim(), h.slice(idx + 1).trim()]);
    } else if (['-d', '--data', '--data-raw', '--data-binary', '--data-urlencode'].includes(a)) {
      body = body ? `${body}&${takeValue()}` : takeValue();
    } else if (a === '-u' || a === '--user') auth = takeValue();
    else if (a === '-b' || a === '--cookie') headers.push(['Cookie', takeValue()]);
    else if (a === '-A' || a === '--user-agent') headers.push(['User-Agent', takeValue()]);
    else if (a === '-e' || a === '--referer') headers.push(['Referer', takeValue()]);
    else if (a === '--url') url = takeValue();
    else if (VALUE_FLAGS.has(a)) takeValue();
    else if (!a.startsWith('-') && !url) url = a;
  }
  if (!url) throw new Error('NO_URL');
  if (auth && !headers.some(([k]) => k.toLowerCase() === 'authorization')) {
    headers.push(['Authorization', `Basic ${btoa(auth)}`]);
  }
  const useMethod = method || (body ? 'POST' : 'GET');
  const lines = [];
  lines.push('const res = await fetch(' + JSON.stringify(url) + ', {');
  lines.push(`  method: ${JSON.stringify(useMethod)},`);
  if (headers.length) {
    lines.push('  headers: {');
    headers.forEach(([k, v], idx) => lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)}${idx < headers.length - 1 ? ',' : ''}`));
    lines.push('  },');
  }
  if (body) lines.push(`  body: ${JSON.stringify(body)},`);
  lines.push('});');
  lines.push('const data = await res.json();');
  return { code: lines.join('\n'), method: useMethod, url, headers: headers.length, body: body.length };
}

export const tools = {
  'http-header-parse': {
    strings: {
      label: F('A raw header block', 'كتلة ترويسات خام'),
      run: F('Parse', 'حلّل'),
      done: F('{n} headers', '{n} ترويسة'),
      empty: F('Paste a request or response first', 'الصق طلباً أو استجابة أولاً'),
      start: F('Start line', 'سطر البداية'),
      count: F('Headers', 'الترويسات'),
      host: F('Host', 'المضيف'),
      type: F('Content type', 'نوع المحتوى'),
      none: F('none', 'لا يوجد'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 8, placeholder: 'GET /search?q=1 HTTP/1.1\nHost: example.com\nAccept: text/html', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text.trim()) throw new Error(ctx.s('empty'));
          const { first, headers } = parseHeaders(text);
          const body = headers.map((h) => `${h.name}: ${h.value}`).join('\n');
          const get = (name) => (headers.find((h) => h.name.toLowerCase() === name) || {}).value || ctx.s('none');
          return {
            text: body || ctx.s('none'),
            note: ctx.s('done', { n: headers.length }),
            downloads: [{ blob: blobFromText(body + '\n', 'text/plain;charset=utf-8'), name: 'headers.txt' }],
            kv: [
              [ctx.s('start'), first || ctx.s('none')],
              [ctx.s('count'), String(headers.length)],
              [ctx.s('host'), get('host')],
              [ctx.s('type'), get('content-type')],
            ],
          };
        },
      });
    },
  },
  'curl-to-fetch': {
    strings: {
      label: F('Paste a curl command', 'الصق أمر curl'),
      run: F('Convert', 'حوّل'),
      done: F('Ready to paste into a module', 'جاهز للصق في وحدة'),
      bad: F('That does not look like a curl command with a URL', 'لا يبدو أمر curl يحتوي رابطاً'),
      method: F('Method', 'الطريقة'),
      url: F('URL', 'الرابط'),
      headers: F('Headers', 'الترويسات'),
      body: F('Body bytes', 'بايتات الجسم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: "curl -X POST https://api.example.com/items -H 'Content-Type: application/json' -d '{\"name\":\"Ada\"}'", dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          let r;
          try { r = curlToFetch(text); } catch { throw new Error(ctx.s('bad')); }
          return {
            text: r.code,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(r.code + '\n', 'text/javascript;charset=utf-8'), name: 'request.mjs' }],
            kv: [
              [ctx.s('method'), r.method],
              [ctx.s('url'), r.url],
              [ctx.s('headers'), String(r.headers)],
              [ctx.s('body'), `${r.body} B`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
