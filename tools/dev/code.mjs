/* tools/dev/code.mjs — developer encoders, hashes and converters. All local. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });
const LBL = { label: F('Paste your data', 'الصق بياناتك'), run: F('Run', 'تشغيل'), done: F('Done', 'تم') };
const enc = (s) => new TextEncoder().encode(s);
const dec = (b) => new TextDecoder('utf-8', { fatal: true }).decode(b);
const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => { const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; };
const normB64 = (s) => { let t = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return t; };

function textTool({ strings = {}, options = [], input = {}, run }) {
  return {
    strings: { ...LBL, ...strings },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: input.rows || 10, placeholder: input.placeholder || '', dir: 'ltr' },
        action: ctx.s('run'),
        options: options.map((o) => ({
          name: o.name, type: o.type, value: o.value, help: o.help, label: o.label[ctx.lang],
          options: o.options && o.options.map((x) => ({ value: x.value, label: x.label[ctx.lang] })),
        })),
        run: (text, o) => run(text, o, ctx),
      });
    },
  };
}

export const tools = {
  'base64-encode': textTool({
    strings: { done: F('Encoded', 'تم الترميز') },
    options: [{ name: 'urlsafe', type: 'checkbox', value: false, label: F('URL-safe (- and _ instead of + and /)', 'آمن في الروابط (- و_ بدل + و/)') }],
    run: (text, o, ctx) => {
      let out = b64(enc(text));
      if (o.urlsafe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return { text: out, note: `${ctx.s('done')} · ${out.length} chars`, downloads: [{ blob: blobFromText(out, 'text/plain'), name: 'encoded.txt' }] };
    },
  }),
  'base64-decode': textTool({
    strings: { done: F('Decoded', 'تم فك الترميز'), bad: F('Not valid Base64 text', 'ليس Base64 صالحاً') },
    run: (text, o, ctx) => {
      const s = normB64(text);
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error(ctx.s('bad'));
      let out; try { out = dec(unb64(s)); } catch { throw new Error(ctx.s('bad')); }
      return { text: out, note: `${ctx.s('done')} · ${out.length} chars` };
    },
  }),
  'url-encode': textTool({
    strings: { done: F('Encoded', 'تم الترميز') },
    options: [{ name: 'mode', type: 'select', value: 'component', label: F('Scope', 'النطاق'), options: [
      { value: 'component', label: F('Whole value', 'القيمة كاملة') }, { value: 'uri', label: F('Keep URL structure', 'الحفاظ على بنية الرابط') }] }],
    run: (text, o, ctx) => {
      const out = o.mode === 'uri' ? encodeURI(text) : encodeURIComponent(text);
      return { text: out, note: `${ctx.s('done')} · ${out.length} chars` };
    },
  }),
  'url-decode': textTool({
    strings: { done: F('Decoded', 'تم فك الترميز'), bad: F('Malformed percent-encoding', 'ترميز نسبة غير صالح') },
    run: (text, o, ctx) => {
      let out; try { out = decodeURIComponent(text); } catch { throw new Error(ctx.s('bad')); }
      return { text: out, note: `${ctx.s('done')} · ${out.length} chars` };
    },
  }),
  'html-encode': textTool({
    strings: { done: F('Encoded', 'تم الترميز') },
    run: (text, o, ctx) => {
      const out = text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
      return { text: out, note: `${ctx.s('done')} · ${out.length} chars` };
    },
  }),
  'html-decode': textTool({
    strings: { done: F('Decoded', 'تم فك الترميز') },
    run: (text, o, ctx) => {
      const out = text.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos|nbsp);/g, (m, e) => {
        const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }[e];
        if (named) return named;
        const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : m;
      });
      return { text: out, note: `${ctx.s('done')} · ${out.length} chars` };
    },
  }),
  'uuid-generate': textTool({
    strings: { label: F('How many to generate', 'كم عدد المعرفات'), done: F('Generated', 'تم الإنشاء'), bad: F('Enter a number from 1 to 1000', 'أدخل رقماً من 1 إلى 1000') },
    input: { rows: 2, placeholder: '5' },
    options: [{ name: 'upper', type: 'checkbox', value: false, label: F('Uppercase', 'أحرف كبيرة') }],
    run: (text, o, ctx) => {
      const raw = text.trim() || '1';
      const n = Number(raw);
      if (!/^\d+$/.test(raw) || n < 1 || n > 1000) throw new Error(ctx.s('bad'));
      const ids = [];
      for (let i = 0; i < n; i++) {
        let id;
        if (crypto.randomUUID) id = crypto.randomUUID();
        else {
          const b = crypto.getRandomValues(new Uint8Array(16));
          b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
          const hx = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
          id = `${hx.slice(0, 8)}-${hx.slice(8, 12)}-${hx.slice(12, 16)}-${hx.slice(16, 20)}-${hx.slice(20)}`;
        }
        ids.push(o.upper ? id.toUpperCase() : id);
      }
      const out = ids.join('\n');
      return { text: out, note: `${ctx.s('done')} · ${n}`, downloads: [{ blob: blobFromText(out, 'text/plain'), name: 'uuids.txt' }] };
    },
  }),
  'hash-text': textTool({
    strings: { done: F('Hashed', 'تم الحساب') },
    options: [{ name: 'algo', type: 'select', value: 'SHA-256', label: F('Algorithm', 'الخوارزمية'), options: [
      { value: 'SHA-256', label: { en: 'SHA-256', ar: 'SHA-256' } }, { value: 'SHA-1', label: { en: 'SHA-1', ar: 'SHA-1' } }, { value: 'SHA-512', label: { en: 'SHA-512', ar: 'SHA-512' } }] }],
    run: async (text, o, ctx) => {
      const algo = o.algo || 'SHA-256';
      const hex = [...new Uint8Array(await crypto.subtle.digest(algo, enc(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
      return { text: hex, note: `${ctx.s('done')} · ${algo} · ${hex.length} hex chars`, downloads: [{ blob: blobFromText(hex, 'text/plain'), name: 'hash.txt' }] };
    },
  }),
  'jwt-decode': textTool({
    strings: { done: F('Decoded', 'تم فك الترميز'), bad: F('Not a JWT (expected dot-separated parts)', 'ليس JWT') },
    run: (text, o, ctx) => {
      const parts = text.trim().split('.');
      if (parts.length < 2) throw new Error(ctx.s('bad'));
      let header, payload;
      try {
        header = JSON.parse(dec(unb64(normB64(parts[0]))));
        payload = JSON.parse(dec(unb64(normB64(parts[1]))));
      } catch { throw new Error(ctx.s('bad')); }
      const exp = payload.exp ? new Date(payload.exp * 1000).toISOString() : '';
      return {
        text: JSON.stringify({ header, payload }, null, 2),
        note: `${ctx.s('done')}${exp ? ` · exp ${exp}` : ''} · signature not verified`,
        kv: [['alg', String(header.alg ?? '—')], ['typ', String(header.typ ?? '—')], ['exp', exp || '—']],
      };
    },
  }),
  'timestamp-convert': textTool({
    strings: { label: F('Unix timestamp or ISO date', 'طابع يونكس أو تاريخ ISO'), done: F('Converted', 'تم التحويل'), bad: F('Cannot read a timestamp or date from that', 'تعذر قراءة طابع زمني أو تاريخ') },
    input: { rows: 2, placeholder: '1700000000  or  2023-11-14T22:13:20Z' },
    run: (text, o, ctx) => {
      const raw = text.trim();
      if (!raw) throw new Error(ctx.s('bad'));
      let d;
      if (/^-?\d+(\.\d+)?$/.test(raw)) { const n = Number(raw); d = new Date(n > 1e11 ? n : n * 1000); } else d = new Date(raw);
      if (Number.isNaN(d.getTime())) throw new Error(ctx.s('bad'));
      const sec = Math.floor(d.getTime() / 1000);
      return {
        text: `${d.toISOString()}\n${sec}\n${d.toUTCString()}`,
        kv: [['Unix (s)', String(sec)], ['Unix (ms)', String(d.getTime())], ['ISO 8601 (UTC)', d.toISOString()], ['UTC', d.toUTCString()], ['Local', d.toString()]],
        note: ctx.s('done'),
      };
    },
  }),
};
