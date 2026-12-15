/* tools/dev/code3.mjs — CSS and regex reading, MIME types, git and docker refs, IPv4, SQL. */
import { textTool, out, F } from '../_kit.mjs';

const linesOf = (t) => String(t).split(/\r?\n/);
const nonEmpty = (t) => linesOf(t).filter((l) => l.trim() !== '');

const MIME_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg',
  'image/avif': 'avif', 'image/bmp': 'bmp', 'image/tiff': 'tiff', 'image/x-icon': 'ico',
  'application/pdf': 'pdf', 'application/zip': 'zip', 'application/gzip': 'gz', 'application/json': 'json',
  'application/xml': 'xml', 'application/javascript': 'js', 'application/wasm': 'wasm',
  'text/plain': 'txt', 'text/html': 'html', 'text/css': 'css', 'text/csv': 'csv', 'text/markdown': 'md',
  'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/ogg': 'ogg', 'video/mp4': 'mp4', 'video/webm': 'webm',
  'font/woff': 'woff', 'font/woff2': 'woff2', 'font/ttf': 'ttf', 'font/otf': 'otf',
};

export const tools = {
  'css-class-extract': textTool({
    input: { rows: 8, placeholder: '.card { color: red }\n.card-title, #x .badge { }' },
    strings: {
      label: F('Paste CSS', 'الصق CSS'),
      classes: F('Class names', 'أسماء الأصناف'),
      empty: F('No class selectors found', 'لم أجد أصنافاً'),
    },
    run(text, o, ctx) {
      const found = new Set();
      const re = /\.(-?[_A-Za-z][\w-]*)/g;
      let m;
      while ((m = re.exec(String(text)))) found.add(m[1]);
      if (!found.size) throw new Error(ctx.s('empty'));
      const list = [...found].sort();
      return out(list.join('\n'), ctx.s('classes') + ': ' + list.length, { name: 'classes.txt', kv: [[ctx.s('classes'), String(list.length)]] });
    },
  }),

  'css-important-count': textTool({
    input: { rows: 8, placeholder: '.a { color: red !important; }' },
    strings: {
      label: F('Paste CSS', 'الصق CSS'),
      count: F('!important uses', 'مرات !important'),
      lines: F('Lines that use it', 'الأسطر التي تستخدمه'),
      none: F('No !important found, which is the good news', 'لا يوجد !important، وهذه بشرى'),
    },
    run(text, o, ctx) {
      const hits = linesOf(text).filter((l) => /!\s*important/i.test(l));
      const total = (String(text).match(/!\s*important/gi) || []).length;
      const body = hits.length ? hits.map((l) => l.trim()).join('\n') : ctx.s('none');
      return out(body, ctx.s('count') + ': ' + total, { name: 'important.txt', kv: [[ctx.s('count'), String(total)], [ctx.s('lines'), String(hits.length)]] });
    },
  }),

  'regex-flags-describe': textTool({
    input: { rows: 2, placeholder: 'gim' },
    strings: {
      label: F('Paste the flags, like gim', 'الصق الأعلام، مثل gim'),
      flags: F('Flags', 'الأعلام'),
      unknown: F('Unknown flag {f}', 'علم غير معروف {f}'),
      empty: F('No flags given', 'لم تُعطَ أعلام'),
    },
    run(text, o, ctx) {
      const flags = String(text).trim();
      if (!flags) throw new Error(ctx.s('empty'));
      const known = {
        g: ['global: keep going after the first match', 'شامل: تابع بعد أول مطابقة'],
        i: ['ignore case: match upper and lower alike', 'تجاهل حالة الأحرف'],
        m: ['multiline: ^ and $ match at every line break', 'متعدد الأسطر: ^ و$ عند كل سطر'],
        s: ['dotAll: the dot also matches line breaks', 'النقطة تشمل فواصل الأسطر'],
        u: ['unicode: treat the pattern as code points', 'يونيكود: تعامل مع نقاط الترميز'],
        y: ['sticky: match only at the current position', 'لاصق: طابق عند الموضع الحالي فقط'],
        d: ['indices: results carry their positions', 'مواضع: النتائج تحمل مواقعها'],
        v: ['unicode sets: extended character classes', 'مجموعات يونيكود الموسعة'],
      };
      const rows = [];
      for (const f of flags) {
        if (!known[f]) throw new Error(ctx.s('unknown', { f }));
        rows.push(`${f}  ${known[f][ctx.lang === 'ar' ? 1 : 0]}`);
      }
      return out(rows.join('\n'), ctx.s('flags') + ': ' + flags.length, { name: 'flags.txt', kv: [[ctx.s('flags'), String(flags.length)]] });
    },
  }),

  'base64-mime': textTool({
    input: { rows: 6, placeholder: 'data:image/png;base64,iVBORw0KGgo=' },
    strings: {
      label: F('Paste base64 or a data URI', 'الصق base64 أو رابط data'),
      type: F('Type', 'النوع'),
      size: F('Bytes', 'البايتات'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
      bad: F('That is not valid base64', 'هذا ليس base64 صالحاً'),
    },
    run(text, o, ctx) {
      let raw = String(text).trim();
      if (!raw) throw new Error(ctx.s('empty'));
      let declared = '';
      const m = raw.match(/^data:([^;,]+)[^,]*,/);
      if (m) { declared = m[1]; raw = raw.slice(m[0].length); }
      raw = raw.replace(/\s+/g, '');
      let bytes;
      try { bytes = Uint8Array.from(atob(raw.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); } catch { throw new Error(ctx.s('bad')); }
      const magic = (b) => {
        if (b[0] === 0x89 && b[1] === 0x50) return 'image/png';
        if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
        if (b[0] === 0x47 && b[1] === 0x49) return 'image/gif';
        if (b[0] === 0x25 && b[1] === 0x50) return 'application/pdf';
        if (b[0] === 0x50 && b[1] === 0x4b) return 'application/zip';
        if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57) return 'image/webp';
        return 'application/octet-stream';
      };
      const type = declared || (bytes.length >= 12 ? magic(bytes) : 'application/octet-stream');
      return out(type, ctx.s('type') + ': ' + type, {
        name: 'type.txt',
        kv: [[ctx.s('type'), type], [ctx.s('size'), String(bytes.length)]],
      });
    },
  }),

  'mime-to-ext': textTool({
    input: { rows: 2, placeholder: 'image/webp' },
    strings: {
      label: F('Paste a MIME type', 'الصق نوع MIME'),
      ext: F('Extension', 'الامتداد'),
      bad: F('That MIME type is not in the list', 'هذا النوع غير موجود في القائمة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    run(text, o, ctx) {
      const type = String(text).trim().toLowerCase().split(';')[0];
      if (!type) throw new Error(ctx.s('empty'));
      const ext = MIME_EXT[type];
      if (!ext) throw new Error(ctx.s('bad'));
      return out(ext, ctx.s('ext') + ': ' + ext, { name: 'extension.txt', kv: [[ctx.s('ext'), ext]] });
    },
  }),

  'git-remote-parse': textTool({
    input: { rows: 2, placeholder: 'git@github.com:Saferico/toolhive.git' },
    strings: {
      label: F('Paste a git remote URL', 'الصق رابط remote من git'),
      host: F('Host', 'المضيف'),
      owner: F('Owner', 'المالك'),
      repo: F('Repository', 'المستودع'),
      https: F('HTTPS URL', 'رابط HTTPS'),
      ssh: F('SSH URL', 'رابط SSH'),
      bad: F('That does not look like a git remote', 'هذا لا يشبه remote من git'),
    },
    run(text, o, ctx) {
      const raw = String(text).trim().replace(/\.git$/, '');
      let host, path;
      const ssh = raw.match(/^[\w.-]+@([^:]+):(.+)$/);
      if (ssh) { host = ssh[1]; path = ssh[2]; }
      else {
        const url = raw.match(/^(?:https?|git|ssh):\/\/(?:[^@/]+@)?([^/]+)\/(.+)$/);
        if (!url) throw new Error(ctx.s('bad'));
        host = url[1];
        path = url[2];
      }
      const parts = path.split('/').filter(Boolean);
      if (parts.length < 2) throw new Error(ctx.s('bad'));
      const repo = parts[parts.length - 1];
      const owner = parts.slice(0, -1).join('/');
      return out(`${host}/${owner}/${repo}`, `${ctx.s('host')}: ${host}`, {
        name: 'remote.txt',
        kv: [[ctx.s('host'), host], [ctx.s('owner'), owner], [ctx.s('repo'), repo], [ctx.s('https'), `https://${host}/${owner}/${repo}`], [ctx.s('ssh'), `git@${host}:${owner}/${repo}.git`]],
      });
    },
  }),

  'docker-image-tag': textTool({
    input: { rows: 2, placeholder: 'ghcr.io/owner/app:1.2.3' },
    strings: {
      label: F('Paste an image reference', 'الصق مرجع صورة'),
      registry: F('Registry', 'السجل'),
      repo: F('Repository', 'المستودع'),
      tag: F('Tag', 'الوسم'),
      bad: F('That does not look like an image reference', 'هذا لا يشبه مرجع صورة'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    run(text, o, ctx) {
      let ref = String(text).trim();
      if (!ref) throw new Error(ctx.s('empty'));
      let digest = '';
      const at = ref.indexOf('@');
      if (at > 0) { digest = ref.slice(at + 1); ref = ref.slice(0, at); }
      const slash = ref.indexOf('/');
      const first = slash > 0 ? ref.slice(0, slash) : '';
      const registry = first && (first.includes('.') || first.includes(':') || first === 'localhost') ? first : 'docker.io';
      const rest = registry === 'docker.io' && !first.includes('.') ? ref : ref.slice(slash + 1);
      if (!rest) throw new Error(ctx.s('bad'));
      const colon = rest.lastIndexOf(':');
      const hasTag = colon > rest.lastIndexOf('/') && colon > 0;
      const repo = hasTag ? rest.slice(0, colon) : rest;
      const tag = hasTag ? rest.slice(colon + 1) : 'latest';
      const kv = [[ctx.s('registry'), registry], [ctx.s('repo'), repo], [ctx.s('tag'), tag]];
      if (digest) kv.push(['Digest', digest]);
      return out(`${registry}/${repo}:${tag}`, ctx.s('tag') + ': ' + tag, { name: 'image.txt', kv });
    },
  }),

  'semver-to-npm-range': textTool({
    input: { rows: 2, placeholder: '1.4.2' },
    strings: {
      label: F('Paste a version, like 1.4.2', 'الصق إصداراً، مثل 1.4.2'),
      caret: F('Caret (same major)', 'علامة ^ (نفس الرئيسي)'),
      tilde: F('Tilde (same minor)', 'علامة ~ (نفس الفرعي)'),
      exact: F('Exact', 'مطابق'),
      atLeast: F('At least this', 'هذا أو أحدث'),
      bad: F('Use a version like 1.4.2', 'استخدم إصداراً مثل 1.4.2'),
    },
    run(text, o, ctx) {
      const m = String(text).trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-[\w.]+)?$/);
      if (!m) throw new Error(ctx.s('bad'));
      const v = `${m[1]}.${m[2]}.${m[3]}`;
      const kv = [[ctx.s('caret'), `^${v}`], [ctx.s('tilde'), `~${v}`], [ctx.s('exact'), v], [ctx.s('atLeast'), `>=${v}`]];
      return out(kv.map(([k, val]) => `${val}  ${k}`).join('\n'), ctx.s('exact') + ': ' + v, { name: 'ranges.txt', kv });
    },
  }),

  'ipv4-to-binary': textTool({
    input: { rows: 2, placeholder: '192.168.1.10' },
    strings: {
      label: F('Paste an IPv4 address', 'الصق عنوان IPv4'),
      binary: F('Binary', 'ثنائي'),
      integer: F('As a number', 'كعدد'),
      hex: F('Hex', 'ست عشري'),
      bad: F('That is not an IPv4 address', 'هذا ليس عنوان IPv4'),
    },
    run(text, o, ctx) {
      const parts = String(text).trim().split('.');
      if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) throw new Error(ctx.s('bad'));
      const octets = parts.map(Number);
      const binary = octets.map((n) => n.toString(2).padStart(8, '0')).join('.');
      const value = octets.reduce((a, b) => a * 256 + b, 0);
      return out(binary, ctx.s('binary') + ': ' + binary, {
        name: 'ipv4.txt',
        kv: [[ctx.s('binary'), binary], [ctx.s('integer'), String(value)], [ctx.s('hex'), '0x' + value.toString(16)]],
      });
    },
  }),

  'unicode-code-point': textTool({
    input: { rows: 6, placeholder: 'aéم' },
    strings: {
      label: F('Paste the text', 'الصق النص'),
      count: F('Code points', 'نقاط الترميز'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
    },
    run(text, o, ctx) {
      const chars = [...String(text)].filter((c) => c !== '\n');
      if (!chars.length) throw new Error(ctx.s('empty'));
      const body = chars.map((c) => {
        const cp = c.codePointAt(0);
        return `${c}\tU+${cp.toString(16).toUpperCase().padStart(4, '0')}\t${cp}`;
      }).join('\n');
      return out(body, ctx.s('count') + ': ' + chars.length, { name: 'code-points.txt', kv: [[ctx.s('count'), String(chars.length)]] });
    },
  }),

  'sql-where-build': textTool({
    input: { rows: 8, placeholder: 'status=open\ncity=Cairo' },
    strings: {
      label: F('One key=value per line', 'مفتاح=قيمة في كل سطر'),
      where: F('WHERE clause', 'شرط WHERE'),
      conds: F('Conditions', 'الشروط'),
      empty: F('No key=value lines found', 'لم أجد أسطر مفتاح=قيمة'),
      numeric: F('Leave numbers bare', 'اترك الأرقام بلا اقتباس'),
    },
    options: [{ name: 'numeric', type: 'checkbox', value: true, label: F('Leave numbers bare', 'اترك الأرقام بلا اقتباس') }],
    run(text, o, ctx) {
      const rows = nonEmpty(text).map((l) => {
        const i = l.indexOf('=');
        return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
      }).filter(([k]) => k);
      if (!rows.length) throw new Error(ctx.s('empty'));
      const value = (v) => (o.numeric && /^-?\d+(\.\d+)?$/.test(v) ? v : `'${v.replace(/'/g, "''")}'`);
      const body = rows.map(([k, v]) => `${k} = ${value(v)}`).join('\n  AND ');
      return out(`WHERE ${body}`, ctx.s('conds') + ': ' + rows.length, { name: 'where.sql', kv: [[ctx.s('conds'), String(rows.length)]] });
    },
  }),

  'hostname-validate': textTool({
    input: { rows: 2, placeholder: 'api.example.co.uk' },
    strings: {
      label: F('Paste a host name', 'الصق اسم مضيف'),
      valid: F('A valid host name', 'اسم مضيف صالح'),
      yes: F('Yes', 'نعم'),
      no: F('No: {why}', 'لا: {why}'),
      empty: F('Nothing to read', 'لا شيء للقراءة'),
      label: F('Longest label', 'أطول مقطع'),
      labels: F('Labels', 'المقاطع'),
    },
    run(text, o, ctx) {
      const host = String(text).trim().toLowerCase().replace(/\.$/, '');
      if (!host) throw new Error(ctx.s('empty'));
      const labels = host.split('.');
      let why = '';
      if (host.length > 253) why = 'longer than 253 characters';
      else if (labels.some((l) => !l.length)) why = 'a label is empty';
      else if (labels.some((l) => l.length > 63)) why = 'a label is longer than 63 characters';
      else if (labels.some((l) => !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(l))) why = 'a label has a character a host name cannot carry';
      const body = why ? ctx.s('no', { why }) : ctx.s('yes');
      return out(body, ctx.s('valid') + ': ' + body, {
        name: 'hostname.txt',
        kv: [[ctx.s('valid'), body], [ctx.s('labels'), String(labels.length)], [ctx.s('label'), String(Math.max(...labels.map((l) => l.length)))]],
      });
    },
  }),
};
