/* tools/dev/verify2.mjs — check things that carry a signature or a rule. */
import { textTool, out, F } from '../_kit.mjs';

const b64urlToBytes = (s) => {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/');
  const full = pad + '='.repeat((4 - (pad.length % 4)) % 4);
  return Uint8Array.from(atob(full), (c) => c.charCodeAt(0));
};
const bytesToB64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmac(hash, key, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)));
}

function validate(schema, value, path, errors) {
  if (!schema || typeof schema !== 'object') return;
  const t = schema.type;
  const actual = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  if (t) {
    const ok = t === actual || (t === 'integer' && actual === 'number' && Number.isInteger(value)) || (t === 'number' && actual === 'number');
    if (!ok) { errors.push(`${path || '$'}: expected ${t}, got ${actual}`); return; }
  }
  if (schema.enum && !schema.enum.some((v) => JSON.stringify(v) === JSON.stringify(value))) errors.push(`${path || '$'}: not one of the allowed values`);
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path || '$'}: below the minimum ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path || '$'}: above the maximum ${schema.maximum}`);
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path || '$'}: shorter than ${schema.minLength}`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(`${path || '$'}: longer than ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path || '$'}: does not match ${schema.pattern}`);
  }
  if (Array.isArray(value) && schema.items) value.forEach((v, i) => validate(schema.items, v, `${path}[${i}]`, errors));
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const req of schema.required || []) if (!(req in value)) errors.push(`${path || '$'}: missing ${req}`);
    for (const [k, sub] of Object.entries(schema.properties || {})) {
      if (k in value) validate(sub, value[k], path ? `${path}.${k}` : k, errors);
    }
  }
}

export const tools = {
  'jwt-verify': textTool({
    input: { rows: 6, placeholder: 'Paste the token' },
    strings: {
      label: F('Paste the JWT', 'الصق الرمز JWT'),
      secret: F('Secret or key used to sign it', 'السر أو المفتاح المستخدم للتوقيع'),
      valid: F('Signature is valid', 'التوقيع صالح'),
      invalid: F('Signature does not match', 'التوقيع غير مطابق'),
      alg: F('Algorithm', 'الخوارزمية'),
      payload: F('Payload', 'الحمولة'),
      bad: F('That does not look like a JWT: it needs three dot separated parts', 'هذا لا يبدو JWT: يحتاج ثلاثة أجزاء مفصولة بنقاط'),
      unsupported: F('Only HS256, HS384 and HS512 can be checked here', 'يمكن التحقق من HS256 وHS384 وHS512 فقط هنا'),
      noSecret: F('Type the secret that was used to sign it', 'اكتب السر الذي وُقّع به'),
    },
    options: [{ name: 'secret', type: 'text', value: '', label: F('Secret or key used to sign it', 'السر أو المفتاح المستخدم للتوقيع') }],
    async run(text, o, ctx) {
      const token = String(text).trim();
      const parts = token.split('.');
      if (parts.length !== 3) throw new Error(ctx.s('bad'));
      let header, payload;
      try {
        header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
        payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
      } catch { throw new Error(ctx.s('bad')); }
      const alg = String(header.alg || '');
      const map = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' };
      if (!map[alg]) throw new Error(ctx.s('unsupported'));
      const secret = String(o.secret || '');
      if (!secret) throw new Error(ctx.s('noSecret'));
      const mac = await hmac(map[alg], secret, `${parts[0]}.${parts[1]}`);
      const expect = bytesToB64url(mac);
      const ok = expect === parts[2];
      return out(JSON.stringify(payload, null, 2), ok ? ctx.s('valid') : ctx.s('invalid'), {
        name: 'payload.json',
        ok,
        kv: [[ctx.s('alg'), alg], [ctx.s('valid'), ok ? ctx.s('valid') : ctx.s('invalid')]],
      });
    },
  }),

  'hmac-sha1': textTool({
    input: { rows: 6, placeholder: 'Paste the message' },
    strings: {
      label: F('Message', 'الرسالة'),
      key: F('Secret key', 'المفتاح السري'),
      hex: F('Hex', 'hex'),
      b64: F('Base64', 'base64'),
      noKey: F('Type the secret key', 'اكتب المفتاح السري'),
    },
    options: [{ name: 'key', type: 'text', value: '', label: F('Secret key', 'المفتاح السري') }],
    async run(text, o, ctx) {
      const key = String(o.key || '');
      if (!key) throw new Error(ctx.s('noKey'));
      const mac = await hmac('SHA-1', key, String(text));
      const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
      const b64 = btoa(String.fromCharCode(...mac));
      return out(hex, ctx.s('hex'), { name: 'hmac.txt', kv: [[ctx.s('hex'), hex], [ctx.s('b64'), b64]] });
    },
  }),

  'hmac-sha512': textTool({
    input: { rows: 6, placeholder: 'Paste the message' },
    strings: {
      label: F('Message', 'الرسالة'),
      key: F('Secret key', 'المفتاح السري'),
      hex: F('Hex', 'hex'),
      b64: F('Base64', 'base64'),
      noKey: F('Type the secret key', 'اكتب المفتاح السري'),
    },
    options: [{ name: 'key', type: 'text', value: '', label: F('Secret key', 'المفتاح السري') }],
    async run(text, o, ctx) {
      const key = String(o.key || '');
      if (!key) throw new Error(ctx.s('noKey'));
      const mac = await hmac('SHA-512', key, String(text));
      const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
      const b64 = btoa(String.fromCharCode(...mac));
      return out(hex, ctx.s('hex'), { name: 'hmac.txt', kv: [[ctx.s('hex'), hex], [ctx.s('b64'), b64]] });
    },
  }),

  'git-hash-object': textTool({
    input: { rows: 8, placeholder: 'Paste a file as it would be committed' },
    strings: {
      label: F('Paste the file contents', 'الصق محتوى الملف'),
      hash: F('Blob hash', 'بصمة الكتلة'),
      bytes: F('Bytes', 'البايتات'),
      how: F('This is what git stores: sha1 of "blob <size>\\0" plus the bytes', 'هذا ما يخزنه git: بصمة sha1 لـ "blob <size>\\0" مع البايتات'),
      empty: F('Paste the file contents first', 'الصق محتوى الملف أولاً'),
    },
    async run(text, o, ctx) {
      const src = String(text);
      if (!src.length) throw new Error(ctx.s('empty'));
      const bytes = new TextEncoder().encode(src);
      const header = new TextEncoder().encode(`blob ${bytes.length}\u0000`);
      const all = new Uint8Array(header.length + bytes.length);
      all.set(header, 0);
      all.set(bytes, header.length);
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', all));
      const hash = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
      return out(hash, ctx.s('how'), { name: 'blob-hash.txt', kv: [[ctx.s('hash'), hash], [ctx.s('bytes'), String(bytes.length)]] });
    },
  }),

  'json-schema-validate': textTool({
    input: { rows: 10, placeholder: '{"id":1,"name":"ali"}' },
    strings: {
      label: F('Paste the JSON to check', 'الصق JSON المطلوب فحصه'),
      schema: F('Paste the JSON Schema', 'الصق مخطط JSON'),
      valid: F('Valid against the schema', 'صالح حسب المخطط'),
      errors: F('Errors', 'الأخطاء'),
      bad: F('The data or the schema is not valid JSON', 'البيانات أو المخطط ليس JSON صالحاً'),
      noSchema: F('Paste a schema first', 'الصق مخططاً أولاً'),
    },
    options: [{ name: 'schema', type: 'text', value: '', label: F('Paste the JSON Schema', 'الصق مخطط JSON') }],
    run(text, o, ctx) {
      let data, schema;
      try { data = JSON.parse(text); } catch { throw new Error(ctx.s('bad')); }
      const rawSchema = String(o.schema || '').trim();
      if (!rawSchema) throw new Error(ctx.s('noSchema'));
      try { schema = JSON.parse(rawSchema); } catch { throw new Error(ctx.s('bad')); }
      const errors = [];
      validate(schema, data, '', errors);
      const body = errors.length ? errors.join('\n') : ctx.s('valid');
      return out(body, errors.length ? ctx.s('errors', { n: errors.length }) : ctx.s('valid'), {
        name: 'validation.txt',
        ok: !errors.length,
        kv: [[ctx.s('errors'), String(errors.length)]],
      });
    },
  }),

  'uuid-v5': textTool({
    input: { rows: 2, placeholder: 'example.com' },
    strings: {
      label: F('The name to hash', 'الاسم المطلوب تجزئته'),
      space: F('Namespace', 'النطاق'),
      dns: F('DNS', 'DNS'),
      url: F('URL', 'URL'),
      oid: F('OID', 'OID'),
      x500: F('X.500', 'X.500'),
      uuid: F('UUID', 'UUID'),
      note: F('Same name and namespace always give the same UUID', 'الاسم والنطاق نفسهما يعطيان نفس المعرّف دائماً'),
      empty: F('Type a name first', 'اكتب اسماً أولاً'),
    },
    options: [{
      name: 'space', type: 'select', value: 'dns', label: F('Namespace', 'النطاق'),
      options: [
        { value: 'dns', label: F('DNS', 'DNS') },
        { value: 'url', label: F('URL', 'URL') },
        { value: 'oid', label: F('OID', 'OID') },
        { value: 'x500', label: F('X.500', 'X.500') },
      ],
    }],
    async run(text, o, ctx) {
      const name = String(text).trim();
      if (!name) throw new Error(ctx.s('empty'));
      const NS = {
        dns: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
        url: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
        oid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
        x500: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
      };
      const ns = NS[o.space || 'dns'];
      const nsBytes = Uint8Array.from(ns.replace(/-/g, '').match(/../g).map((h) => parseInt(h, 16)));
      const nameBytes = new TextEncoder().encode(name);
      const all = new Uint8Array(nsBytes.length + nameBytes.length);
      all.set(nsBytes, 0);
      all.set(nameBytes, nsBytes.length);
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', all)).slice(0, 16);
      digest[6] = (digest[6] & 0x0f) | 0x50;
      digest[8] = (digest[8] & 0x3f) | 0x80;
      const hex = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
      const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
      return out(uuid, ctx.s('note'), { name: 'uuid.txt', kv: [[ctx.s('uuid'), uuid], [ctx.s('space'), o.space || 'dns']] });
    },
  }),

  'base64-inspect': textTool({
    input: { rows: 8, placeholder: 'Paste base64 or a data URI' },
    strings: {
      label: F('Paste base64 text', 'الصق نص base64'),
      bytes: F('Decoded bytes', 'البايتات المفكوكة'),
      type: F('Looks like', 'يبدو أنه'),
      header: F('First bytes', 'أول البايتات'),
      text: F('Printable text', 'نص قابل للقراءة'),
      yes: F('Yes', 'نعم'),
      no: F('No', 'لا'),
      bad: F('That is not valid base64', 'هذا ليس base64 صالحاً'),
    },
    run(text, o, ctx) {
      let raw = String(text).trim();
      const m = raw.match(/^data:[^;]*;base64,([\s\S]*)$/);
      if (m) raw = m[1];
      raw = raw.replace(/\s+/g, '');
      let bytes;
      try { bytes = Uint8Array.from(atob(raw.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); } catch { throw new Error(ctx.s('bad')); }
      const head = [...bytes.slice(0, 8)];
      const hex = head.map((b) => b.toString(16).padStart(2, '0')).join(' ');
      let kind = 'unknown binary';
      if (bytes[0] === 0x89 && bytes[1] === 0x50) kind = 'PNG image';
      else if (bytes[0] === 0xff && bytes[1] === 0xd8) kind = 'JPEG image';
      else if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44) kind = 'PDF';
      else if (bytes[0] === 0x50 && bytes[1] === 0x4b) kind = 'ZIP or office file';
      else if (bytes[0] === 0x1f && bytes[1] === 0x8b) kind = 'gzip';
      else if (bytes[0] === 0x47 && bytes[1] === 0x49) kind = 'GIF image';
      let printable = false;
      try {
        const s = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        printable = !/[\u0000-\u0008\u000e-\u001f]/.test(s);
        if (printable && kind === 'unknown binary') kind = 'text';
      } catch { printable = false; }
      return out(`${ctx.s('bytes')}: ${bytes.length}\n${ctx.s('type')}: ${kind}\n${ctx.s('header')}: ${hex}`, ctx.s('type'), {
        name: 'inspect.txt',
        kv: [[ctx.s('bytes'), String(bytes.length)], [ctx.s('type'), kind], [ctx.s('header'), hex], [ctx.s('text'), printable ? ctx.s('yes') : ctx.s('no')]],
      });
    },
  }),

  'url-query-merge': textTool({
    input: { rows: 4, placeholder: 'https://example.com/page?utm_source=mail' },
    strings: {
      label: F('Paste a URL', 'الصق رابطاً'),
      add: F('Parameters to add or replace: a=1&b=2', 'معاملات للإضافة أو الاستبدال: a=1&b=2'),
      result: F('Merged URL', 'الرابط المدمج'),
      params: F('Parameters', 'المعاملات'),
      bad: F('Use a full URL like https://example.com/page', 'استخدم رابطاً كاملاً مثل https://example.com/page'),
    },
    options: [{ name: 'add', type: 'text', value: '', label: F('Parameters to add or replace: a=1&b=2', 'معاملات للإضافة أو الاستبدال') }],
    run(text, o, ctx) {
      const raw = String(text).trim();
      let url;
      try { url = new URL(raw); } catch { throw new Error(ctx.s('bad')); }
      const extra = new URLSearchParams(String(o.add || ''));
      for (const [k, v] of extra.entries()) url.searchParams.set(k, v);
      return out(url.toString(), ctx.s('result'), {
        name: 'url.txt', kv: [[ctx.s('result'), url.toString()], [ctx.s('params'), String([...url.searchParams.keys()].length)]],
      });
    },
  }),

  'code-stats': textTool({
    input: { rows: 10, placeholder: 'Paste code and it counts the lines' },
    strings: {
      label: F('Paste code', 'الصق كوداً'),
      total: F('Lines', 'الأسطر'),
      code: F('Code lines', 'أسطر الكود'),
      blank: F('Blank lines', 'أسطر فارغة'),
      comments: F('Comment lines', 'أسطر تعليقات'),
      longest: F('Longest line', 'أطول سطر'),
      empty: F('Nothing to count', 'لا شيء لعدّه'),
    },
    run(text, o, ctx) {
      const src = String(text);
      if (!src.trim()) throw new Error(ctx.s('empty'));
      const rows = src.split(/\r?\n/);
      let blank = 0, comments = 0, code = 0, longest = 0;
      let inBlock = false;
      for (const line of rows) {
        const t = line.trim();
        longest = Math.max(longest, line.length);
        if (!t) { blank++; continue; }
        if (inBlock) { comments++; if (t.includes('*/') || t.includes('-->')) inBlock = false; continue; }
        if (t.startsWith('/*') || t.startsWith('<!--')) { comments++; if (!t.includes('*/') && !t.includes('-->')) inBlock = true; continue; }
        if (/^(\/\/|#|--|;|%|'|\*)/.test(t)) { comments++; continue; }
        code++;
      }
      return out(`${ctx.s('total')}: ${rows.length}`, ctx.s('code', { n: code }), {
        name: 'code-stats.txt',
        kv: [[ctx.s('total'), String(rows.length)], [ctx.s('code'), String(code)], [ctx.s('blank'), String(blank)], [ctx.s('comments'), String(comments)], [ctx.s('longest'), String(longest)]],
      });
    },
  }),

  'indent-convert': textTool({
    input: { rows: 8, placeholder: '    indented with four spaces' },
    strings: {
      label: F('Paste code', 'الصق كوداً'),
      from: F('From', 'من'),
      to: F('To', 'إلى'),
      two: F('2 spaces', 'مسافتان'),
      four: F('4 spaces', '4 مسافات'),
      tab: F('A tab', 'جدولة'),
      changed: F('Lines changed', 'أسطر متغيرة'),
    },
    options: [
      { name: 'from', type: 'select', value: '4', label: F('From', 'من'), options: [{ value: '2', label: F('2 spaces', 'مسافتان') }, { value: '4', label: F('4 spaces', '4 مسافات') }, { value: 'tab', label: F('A tab', 'جدولة') }] },
      { name: 'to', type: 'select', value: '2', label: F('To', 'إلى'), options: [{ value: '2', label: F('2 spaces', 'مسافتان') }, { value: '4', label: F('4 spaces', '4 مسافات') }, { value: 'tab', label: F('A tab', 'جدولة') }] },
    ],
    run(text, o, ctx) {
      const unit = (v) => (v === 'tab' ? '\t' : ' '.repeat(Number(v)));
      const from = unit(o.from || '4'), to = unit(o.to || '2');
      let changed = 0;
      const body = String(text).split(/\r?\n/).map((line) => {
        let col = 0, rest = line;
        while (rest.startsWith(from)) { col++; rest = rest.slice(from.length); }
        if (!col) return line;
        changed++;
        return to.repeat(col) + rest;
      }).join('\n');
      return out(body, ctx.s('changed', { n: changed }), { name: 'indented.txt', kv: [[ctx.s('changed'), String(changed)]] });
    },
  }),

  'secret-scan': textTool({
    input: { rows: 10, placeholder: 'Paste a config or a log to look for keys' },
    strings: {
      label: F('Paste text to scan', 'الصق نصاً للفحص'),
      found: F('Possible secrets', 'أسرار محتملة'),
      kinds: F('Kinds', 'الأنواع'),
      clean: F('Nothing that looks like a secret', 'لا شيء يشبه السر'),
      aws: F('AWS access key', 'مفتاح AWS'),
      private: F('Private key block', 'كتلة مفتاح خاص'),
      jwt: F('JWT', 'رمز JWT'),
      token: F('Long token', 'رمز طويل'),
      google: F('Google API key', 'مفتاح جوجل'),
      slack: F('Slack token', 'رمز سلاك'),
      github: F('GitHub token', 'رمز GitHub'),
    },
    run(text, o, ctx) {
      const src = String(text);
      const rules = [
        ['aws', /AKIA[0-9A-Z]{16}/g],
        ['private', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
        ['jwt', /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g],
        ['google', /AIza[0-9A-Za-z_-]{35}/g],
        ['slack', /xox[baprs]-[0-9A-Za-z-]{10,}/g],
        ['github', /gh[pousr]_[A-Za-z0-9]{20,}/g],
        ['token', /\b[A-Za-z0-9_\-]{32,}\b/g],
      ];
      const found = [];
      for (const [kind, re] of rules) {
        for (const m of src.match(re) || []) {
          if (found.some((f) => f.value === m)) continue;
          found.push({ kind, value: m });
        }
      }
      if (!found.length) return out(ctx.s('clean'), ctx.s('clean'), { name: 'scan.txt', kv: [[ctx.s('found'), '0']] });
      const mask = (v) => (v.length <= 8 ? v : `${v.slice(0, 4)}…${v.slice(-4)}`);
      const body = found.map((f) => `${ctx.s(f.kind)}: ${mask(f.value)} (${f.value.length} chars)`).join('\n');
      return out(body, ctx.s('found', { n: found.length }), {
        name: 'scan.txt',
        kv: [[ctx.s('found'), String(found.length)], [ctx.s('kinds'), [...new Set(found.map((f) => ctx.s(f.kind)))].join(', ')]],
      });
    },
  }),

  'http-request-build': textTool({
    input: { rows: 6, placeholder: 'Paste a JSON body, or leave empty for a GET' },
    strings: {
      label: F('Request body (optional)', 'جسم الطلب (اختياري)'),
      method: F('Method', 'الطريقة'),
      host: F('Host', 'المضيف'),
      path: F('Path', 'المسار'),
      type: F('Content type', 'نوع المحتوى'),
      header: F('Request', 'الطلب'),
      bad: F('Fill in the host and the path', 'أدخل المضيف والمسار'),
    },
    options: [
      { name: 'method', type: 'select', value: 'GET', label: F('Method', 'الطريقة'), options: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => ({ value: m, label: m })) },
      { name: 'host', type: 'text', value: 'api.example.com', label: F('Host', 'المضيف') },
      { name: 'path', type: 'text', value: '/v1/items', label: F('Path', 'المسار') },
      { name: 'type', type: 'text', value: 'application/json', label: F('Content type', 'نوع المحتوى') },
    ],
    run(text, o, ctx) {
      const host = String(o.host || '').trim();
      const path = String(o.path || '').trim() || '/';
      if (!host || !path.startsWith('/')) throw new Error(ctx.s('bad'));
      const body = String(text);
      const lines = [`${o.method || 'GET'} ${path} HTTP/1.1`, `Host: ${host}`, 'Accept: application/json'];
      if (body.trim()) {
        const bytes = new TextEncoder().encode(body).length;
        lines.push(`Content-Type: ${String(o.type || 'application/json')}`, `Content-Length: ${bytes}`);
      }
      lines.push('Connection: close', '', body.trim() ? body : '');
      const req = lines.join('\n');
      return out(req, ctx.s('header'), { name: 'request.http' });
    },
  }),
};

export default tools;
