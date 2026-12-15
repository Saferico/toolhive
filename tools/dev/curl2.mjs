/* tools/dev/curl2.mjs — read a curl command and write the same request in Python or Node. */
import { textTool, out, F } from '../_kit.mjs';

export function parseCurl(text) {
  const src = String(text).replace(/\\\r?\n/g, ' ');
  const tokens = [];
  const re = /'([^']*)'|"((?:[^"\\]|\\.)*)"|(\S+)/g;
  let m;
  while ((m = re.exec(src))) tokens.push(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2].replace(/\\(["\\])/g, '$1') : m[3]));
  const out = { method: '', url: '', headers: [], data: null, user: null };
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    const next = tokens[i + 1];
    if (tk === 'curl') continue;
    if (tk === '-X' || tk === '--request') { out.method = next || ''; i++; }
    else if (tk === '-H' || tk === '--header') { if (next) out.headers.push(next); i++; }
    else if (tk === '-d' || tk === '--data' || tk === '--data-raw' || tk === '--data-binary') { out.data = next ?? ''; i++; }
    else if (tk === '-u' || tk === '--user') { out.user = next || ''; i++; }
    else if (/^https?:\/\//.test(tk)) out.url = tk;
  }
  if (!out.url) throw new Error('no-url');
  if (!out.method) out.method = out.data === null ? 'GET' : 'POST';
  return out;
}

const pyStr = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

export const tools = {
  'curl-to-python': textTool({
    input: { rows: 6, placeholder: 'curl -X POST https://api.example.com/v1/items -H "Content-Type: application/json" -d \'{"a":1}\'' },
    strings: {
      label: F('Paste a curl command', 'الصق أمر curl'),
      bad: F('No URL found. Paste a curl command with an http(s) URL.', 'لم أجد رابطاً. الصق أمر curl يحتوي رابط http(s).'),
    },
    run(text, o, ctx) {
      let c;
      try { c = parseCurl(text); } catch { throw new Error(ctx.s('bad')); }
      const lines = ['import requests', ''];
      lines.push(`url = ${pyStr(c.url)}`);
      if (c.headers.length) {
        lines.push('headers = {');
        for (const h of c.headers) {
          const i = h.indexOf(':');
          const k = i < 0 ? h : h.slice(0, i).trim();
          const v = i < 0 ? '' : h.slice(i + 1).trim();
          lines.push(`    ${pyStr(k)}: ${pyStr(v)},`);
        }
        lines.push('}');
      } else lines.push('headers = {}');
      const fn = c.method.toLowerCase();
      lines.push('');
      if (c.data !== null && c.data !== undefined) {
        lines.push(`payload = ${pyStr(c.data)}`);
        lines.push('');
        lines.push(`response = requests.${fn}(url, headers=headers, data=payload)`);
      } else {
        lines.push(`response = requests.${fn}(url, headers=headers)`);
      }
      lines.push('response.raise_for_status()');
      lines.push('print(response.text)');
      return out(lines.join('\n'), 'Python requests', { name: 'request.py' });
    },
  }),

  'curl-to-node': textTool({
    input: { rows: 6, placeholder: 'curl -X POST https://api.example.com/v1/items -H "Content-Type: application/json" -d \'{"a":1}\'' },
    strings: {
      label: F('Paste a curl command', 'الصق أمر curl'),
      bad: F('No URL found. Paste a curl command with an http(s) URL.', 'لم أجد رابطاً. الصق أمر curl يحتوي رابط http(s).'),
    },
    run(text, o, ctx) {
      let c;
      try { c = parseCurl(text); } catch { throw new Error(ctx.s('bad')); }
      const lines = [`const response = await fetch(${JSON.stringify(c.url)}, {`];
      lines.push(`  method: ${JSON.stringify(c.method)},`);
      if (c.headers.length) {
        lines.push('  headers: {');
        for (const h of c.headers) {
          const i = h.indexOf(':');
          const k = i < 0 ? h : h.slice(0, i).trim();
          const v = i < 0 ? '' : h.slice(i + 1).trim();
          lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
        }
        lines.push('  },');
      }
      if (c.data !== null && c.data !== undefined) lines.push(`  body: ${JSON.stringify(c.data)},`);
      lines.push('});');
      lines.push('');
      lines.push('if (!response.ok) throw new Error(`HTTP ${response.status}`);');
      lines.push('const data = await response.json();');
      lines.push('console.log(data);');
      return out(lines.join('\n'), 'fetch', { name: 'request.mjs' });
    },
  }),
};

export default tools;
