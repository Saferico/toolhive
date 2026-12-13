/* tools/misc/extra.mjs — small encoders, converters and checks that fill out the thin families. */
import { textTool, F, out } from '../_kit.mjs';

const enc = (s) => new TextEncoder().encode(s);
const dec = (b) => new TextDecoder('utf-8', { fatal: true }).decode(b);
const hexOf = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (s) => {
  const clean = s.replace(/[\s,]/g, '').replace(/^0x/i, '');
  if (!/^[0-9a-f]*$/i.test(clean) || clean.length % 2) throw new Error('expected an even number of hex digits');
  const buf = new Uint8Array(clean.length / 2);
  for (let i = 0; i < buf.length; i++) buf[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return buf;
};

export const tools = {
  'hex-encode': textTool({
    strings: { label: F('Text to encode', 'نص للترميز'), done: F('Encoded', 'تم الترميز') },
    input: { rows: 3, placeholder: 'Hi' },
    run: (text, o, ctx) => {
      const h = hexOf(enc(text));
      return out(h, `${ctx.s('done')} · ${h.length / 2} bytes`, { name: 'hex.txt', kv: [['Hex', h], ['Bytes', String(h.length / 2)]] });
    },
  }),
  'hex-decode': textTool({
    strings: { label: F('Hex to decode', 'ست عشري للفك'), done: F('Decoded', 'تم فك الترميز'), bad: F('Expected hex digits, an even number of them', 'توقعت أرقاماً ست عشرية بعدد زوجي') },
    input: { rows: 3, placeholder: '4869' },
    run: (text, o, ctx) => {
      let v;
      try { v = dec(fromHex(text)); } catch { throw new Error(ctx.s('bad')); }
      return out(v, `${ctx.s('done')} · ${v.length} chars`, { name: 'text.txt' });
    },
  }),
  'text-to-binary': textTool({
    strings: { label: F('Text', 'نص'), done: F('Converted', 'تم التحويل') },
    input: { rows: 3, placeholder: 'Hi' },
    run: (text, o, ctx) => {
      const bytes = enc(text);
      const bits = [...bytes].map((b) => b.toString(2).padStart(8, '0')).join(' ');
      return out(bits, `${ctx.s('done')} · ${bytes.length} bytes`, { name: 'binary.txt' });
    },
  }),
  'binary-to-text': textTool({
    strings: { label: F('Binary, 8 bits per character', 'ثنائي، 8 بتات لكل حرف'), done: F('Converted', 'تم التحويل'), bad: F('Expected groups of eight 0s and 1s', 'توقعت مجموعات من ثمانية أصفار وآحاد') },
    input: { rows: 3, placeholder: '01001000 01101001' },
    run: (text, o, ctx) => {
      const groups = text.trim().split(/\s+/).filter(Boolean);
      if (!groups.length || groups.some((g) => !/^[01]{8}$/.test(g))) throw new Error(ctx.s('bad'));
      let v;
      try { v = dec(new Uint8Array(groups.map((g) => parseInt(g, 2)))); } catch { throw new Error(ctx.s('bad')); }
      return out(v, `${ctx.s('done')} · ${groups.length} bytes`, { name: 'text.txt' });
    },
  }),
  'json-escape': textTool({
    strings: { label: F('Text to escape for JSON', 'نص للتهريب إلى JSON'), done: F('Escaped', 'تم التهريب') },
    input: { rows: 3, placeholder: 'He said "hi"' },
    run: (text, o, ctx) => {
      const v = JSON.stringify(text).slice(1, -1);
      return out(v, `${ctx.s('done')} · ${v.length} chars`, { name: 'escaped.txt' });
    },
  }),
  'json-unescape': textTool({
    strings: { label: F('Escaped text', 'نص مهرب'), done: F('Unescaped', 'تم فك التهريب'), bad: F('Not a valid escaped JSON string', 'ليس نص JSON مهرباً صالحاً') },
    input: { rows: 3, placeholder: 'He said \\"hi\\"' },
    run: (text, o, ctx) => {
      let v;
      try { v = JSON.parse(`"${text.trim()}"`); } catch { throw new Error(ctx.s('bad')); }
      return out(v, `${ctx.s('done')} · ${v.length} chars`, { name: 'text.txt' });
    },
  }),
  'csv-to-tsv': textTool({
    strings: { label: F('CSV', 'CSV'), done: F('Converted', 'تم التحويل') },
    input: { rows: 6, placeholder: 'a,b\n1,2' },
    run: (text, o, ctx) => {
      const rows = text.replace(/\r/g, '').split('\n').filter((l) => l.length);
      const lines = rows.map((line) => {
        const cells = [];
        let field = '', inQ = false;
        for (let i = 0; i < line.length; i++) {
          const c = line[i];
          if (inQ) {
            if (c === '"' && line[i + 1] === '"') { field += '"'; i++; }
            else if (c === '"') inQ = false;
            else field += c;
          } else if (c === '"') inQ = true;
          else if (c === ',') { cells.push(field); field = ''; }
          else field += c;
        }
        cells.push(field);
        return cells.join('\t');
      });
      const v = lines.join('\n');
      return out(v, `${ctx.s('done')} · ${lines.length} rows`, { name: 'data.tsv', kv: [['Rows', String(lines.length)], ['Columns', String(lines[0].split('\t').length)]] });
    },
  }),
  'date-format-convert': textTool({
    strings: { label: F('A date (YYYY-MM-DD)', 'تاريخ'), done: F('Converted', 'تم التحويل'), bad: F('Expected YYYY-MM-DD', 'توقعت YYYY-MM-DD') },
    input: { rows: 2, placeholder: '2024-03-05' },
    options: [{ name: 'style', type: 'select', value: 'dmy', label: F('Format', 'الصيغة'), options: [
      { value: 'dmy', label: { en: 'DD/MM/YYYY', ar: 'DD/MM/YYYY' } },
      { value: 'mdy', label: { en: 'MM/DD/YYYY', ar: 'MM/DD/YYYY' } },
      { value: 'long', label: { en: '5 March 2024', ar: '5 March 2024' } }] }],
    run: (text, o, ctx) => {
      const m = text.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) throw new Error(ctx.s('bad'));
      const [, y, mo, d] = m;
      const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const v = o.style === 'mdy' ? `${mo}/${d}/${y}` : o.style === 'long' ? `${Number(d)} ${MONTHS[Number(mo) - 1]} ${y}` : `${d}/${mo}/${y}`;
      return out(v, `${ctx.s('done')} · ${v}`, { name: 'date.txt', kv: [['Result', v], ['ISO', `${y}-${mo}-${d}`]] });
    },
  }),
  'prime-check': textTool({
    strings: { label: F('A whole number', 'عدد صحيح'), done: F('Checked', 'تم الفحص'), bad: F('Enter a whole number of 2 or more', 'أدخل عدداً صحيحاً 2 أو أكثر') },
    input: { rows: 2, placeholder: '97' },
    run: (text, o, ctx) => {
      const raw = text.trim();
      if (!/^\d+$/.test(raw) || Number(raw) < 2) throw new Error(ctx.s('bad'));
      const n = Number(raw);
      const factors = [];
      let rest = n;
      for (let p = 2; p * p <= rest; p++) while (rest % p === 0) { factors.push(p); rest /= p; }
      if (rest > 1) factors.push(rest);
      const isPrime = factors.length === 1;
      const v = isPrime ? `${n} is prime` : `${n} is not prime`;
      return out(v, `${ctx.s('done')} · ${isPrime ? 'prime' : 'composite'}`, {
        name: 'prime.txt',
        kv: [['Prime', isPrime ? 'yes' : 'no'], ['Prime factors', factors.join(' × ')], ['Number of factors', String(factors.length)]],
      });
    },
  }),
  'path-split': textTool({
    strings: { label: F('A file path', 'مسار ملف'), done: F('Split', 'تم التقسيم') },
    input: { rows: 2, placeholder: '/home/user/report.pdf' },
    run: (text, o, ctx) => {
      const p = text.trim();
      const slash = p.lastIndexOf('/');
      const dir = slash >= 0 ? (p.slice(0, slash) || '/') : '.';
      const name = slash >= 0 ? p.slice(slash + 1) : p;
      const dot = name.lastIndexOf('.');
      const ext = dot > 0 ? name.slice(dot + 1) : '';
      const stem = dot > 0 ? name.slice(0, dot) : name;
      return out(name, `${ctx.s('done')} · ${name}`, {
        name: 'path.txt',
        kv: [['Directory', dir], ['File name', name], ['Extension', ext || '(none)'], ['Base name', stem]],
      });
    },
  }),
};

export default tools;
