/* tools/web/url4.mjs — read the fragment and port, tidy the host, compare and write Markdown links. */
import { textTool, out, F } from '../_kit.mjs';

const parseUrl = (text, ctx) => {
  try { return new URL(String(text).trim()); } catch { throw new Error(ctx.s('bad')); }
};

export const tools = {
  'url-fragment-extract': textTool({
    input: { rows: 2, placeholder: 'https://example.com/doc#section-3' },
    strings: {
      label: F('The link', 'الرابط'),
      fragment: F('Fragment', 'الجزء'),
      none: F('None', 'لا شيء'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const body = u.hash ? u.hash.replace(/^#/, '') : ctx.s('none');
      return out(body, ctx.s('fragment') + ': ' + body, { name: 'fragment.txt', kv: [[ctx.s('fragment'), body]] });
    },
  }),

  'url-port-extract': textTool({
    input: { rows: 2, placeholder: 'https://example.com:8443/path' },
    strings: {
      label: F('The link', 'الرابط'),
      port: F('Port', 'المنفذ'),
      scheme: F('Scheme', 'البروتوكول'),
      default: F('Default for the scheme', 'الافتراضي للبروتوكول'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const fallback = u.protocol === 'https:' ? '443' : u.protocol === 'http:' ? '80' : '';
      const port = u.port || fallback;
      const note = u.port ? port : `${port} (${ctx.s('default')})`;
      return out(note, ctx.s('port') + ': ' + note, { name: 'port.txt', kv: [[ctx.s('port'), note], [ctx.s('scheme'), u.protocol.replace(':', '')]] });
    },
  }),

  'url-to-https': textTool({
    input: { rows: 2, placeholder: 'http://example.com/a' },
    strings: {
      label: F('The link', 'الرابط'),
      full: F('Full link', 'الرابط الكامل'),
      changed: F('Changed', 'تغيّر'),
      no: F('Already secure', 'آمن بالفعل'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      const before = u.toString();
      u.protocol = 'https:';
      if (u.port === '80') u.port = '';
      const body = u.toString();
      const changed = body !== before ? 'yes' : ctx.s('no');
      return out(body, ctx.s('full') + ': ' + body, { name: 'link.txt', kv: [[ctx.s('full'), body], [ctx.s('changed'), changed]] });
    },
  }),

  'url-remove-www': textTool({
    input: { rows: 2, placeholder: 'https://www.example.com/a' },
    strings: {
      label: F('The link', 'الرابط'),
      full: F('Full link', 'الرابط الكامل'),
      host: F('Host', 'المضيف'),
      bad: F('That is not a full link with http or https', 'هذا ليس رابطاً كاملاً بـ http أو https'),
    },
    run(text, o, ctx) {
      const u = parseUrl(text, ctx);
      u.hostname = u.hostname.replace(/^www\./i, '');
      const body = u.toString();
      return out(body, ctx.s('host') + ': ' + u.hostname, { name: 'link.txt', kv: [[ctx.s('full'), body], [ctx.s('host'), u.hostname]] });
    },
  }),

  'url-compare': textTool({
    input: { rows: 3, placeholder: 'https://example.com/a/?utm_source=x\nhttps://example.com/a' },
    strings: {
      label: F('Two links, one per line', 'رابطان، سطر لكل واحد'),
      answer: F('Same page?', 'نفس الصفحة؟'),
      yes: F('Yes, they point to the same page', 'نعم، يشيران إلى الصفحة نفسها'),
      no: F('No, they differ', 'لا، يختلفان'),
      bad: F('Write two full links, one per line', 'اكتب رابطين كاملين، سطر لكل واحد'),
      first: F('First, cleaned', 'الأول بعد التنظيف'),
      second: F('Second, cleaned', 'الثاني بعد التنظيف'),
    },
    run(text, o, ctx) {
      const list = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (list.length < 2) throw new Error(ctx.s('bad'));
      const clean = (raw) => {
        let u;
        try { u = new URL(raw); } catch { throw new Error(ctx.s('bad')); }
        for (const name of [...u.searchParams.keys()]) {
          if (/^utm_/i.test(name) || ['fbclid', 'gclid'].includes(name)) u.searchParams.delete(name);
        }
        u.hash = '';
        u.hostname = u.hostname.replace(/^www\./i, '');
        u.pathname = u.pathname.replace(/\/+$/, '') || '/';
        return u.toString();
      };
      const a = clean(list[0]), b = clean(list[1]);
      const same = a === b;
      return out(same ? ctx.s('yes') : ctx.s('no'), ctx.s('answer') + ': ' + (same ? ctx.s('yes') : ctx.s('no')), {
        name: 'compare.txt',
        kv: [[ctx.s('answer'), same ? ctx.s('yes') : ctx.s('no')], [ctx.s('first'), a], [ctx.s('second'), b]],
      });
    },
  }),

  'url-to-markdown': textTool({
    input: { rows: 3, placeholder: 'https://example.com/post\nA good post' },
    strings: {
      label: F('Link, then optional link text on the next line', 'الرابط، ثم نص الرابط إن أردت في السطر التالي'),
      markdown: F('Markdown', 'Markdown'),
      bad: F('Put a full link on the first line', 'ضع رابطاً كاملاً في السطر الأول'),
    },
    run(text, o, ctx) {
      const list = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!list.length) throw new Error(ctx.s('bad'));
      const raw = list[0];
      let u;
      try { u = new URL(raw); } catch { throw new Error(ctx.s('bad')); }
      const label = list[1] || u.hostname.replace(/^www\./, '') || raw;
      const body = `[${label.replace(/[[\]]/g, '')}](${u.toString()})`;
      return out(body, ctx.s('markdown'), { name: 'link.md', kv: [[ctx.s('markdown'), body]] });
    },
  }),
};
