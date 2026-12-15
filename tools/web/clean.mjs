/* tools/web/clean.mjs — drop tracking parameters, or normalise a URL for comparison. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const TRACKING = new Set(['fbclid', 'gclid', 'dclid', 'gbraid', 'wbraid', 'msclkid', 'yclid', 'twclid', 'ttclid',
  'igshid', 'ref_src', 'ref_url', '_hsenc', '_hsmi', 'vero_id', 'wickedid', 'oly_anon_id', 'oly_enc_id',
  's_cid', 'spm', 'scm', 'mkt_tok', 'trk', 'trkCampaign', 'cmpid', 'campaign_id', 'ncid', 'sr_share']);

const isTracking = (name) => TRACKING.has(name) || /^(utm_|ga_|mc_|pk_|mtm_|hsa_)/i.test(name);

export function stripTracking(input) {
  const url = new URL(String(input).trim());
  const removed = [];
  for (const name of [...url.searchParams.keys()]) {
    if (isTracking(name)) {
      removed.push(name);
      url.searchParams.delete(name);
    }
  }
  return { url: url.toString(), removed };
}

export function normalizeUrl(input, { dropFragment = true, dropTrailingSlash = false } = {}) {
  const url = new URL(String(input).trim());
  url.protocol = url.protocol.toLowerCase();
  url.hostname = url.hostname.toLowerCase();
  if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) url.port = '';
  const entries = [...url.searchParams.entries()].sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1));
  const search = new URLSearchParams();
  for (const [k, v] of entries) search.append(k, v);
  url.search = search.toString();
  if (dropFragment) url.hash = '';
  if (dropTrailingSlash && url.pathname.length > 1 && url.pathname.endsWith('/')) url.pathname = url.pathname.slice(0, -1);
  return url.toString();
}

export const tools = {
  'url-strip-tracking': {
    strings: {
      label: F('A link', 'رابط'),
      run: F('Strip the trackers', 'أزل أدوات التتبع'),
      done: F('Removed {n} parameters', 'أُزيل {n} معاملاً'),
      clean: F('Removed', 'المُزال'),
      kept: F('Parameters left', 'المعاملات المتبقية'),
      none: F('none', 'لا يوجد'),
      bad: F('Enter a full URL, starting with https://', 'أدخل رابطاً كاملاً يبدأ بـ https://'),
      result: F('Clean link', 'الرابط النظيف'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: 'https://example.com/page?utm_source=news&id=7&fbclid=abc', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          let r;
          try { r = stripTracking(text); } catch { throw new Error(ctx.s('bad')); }
          const left = [...new URL(r.url).searchParams.keys()];
          return {
            text: r.url,
            note: ctx.s('done', { n: r.removed.length }),
            downloads: [{ blob: blobFromText(r.url + '\n', 'text/plain;charset=utf-8'), name: 'clean-url.txt' }],
            kv: [
              [ctx.s('result'), r.url],
              [ctx.s('clean'), r.removed.length ? r.removed.join(', ') : ctx.s('none')],
              [ctx.s('kept'), left.length ? left.join(', ') : ctx.s('none')],
            ],
          };
        },
      });
    },
  },
  'url-normalize': {
    strings: {
      label: F('A link', 'رابط'),
      run: F('Normalise', 'وحّد'),
      done: F('Normalised', 'تم التوحيد'),
      bad: F('Enter a full URL, starting with https://', 'أدخل رابطاً كاملاً يبدأ بـ https://'),
      fragment: F('Drop the #fragment', 'احذف الجزء بعد #'),
      slash: F('Drop a trailing slash', 'احذف الشرطة الأخيرة'),
      result: F('Normalised link', 'الرابط الموحّد'),
      host: F('Host', 'المضيف'),
      params: F('Parameters', 'المعاملات'),
      changed: F('Changed', 'تغيّر'),
      yes: F('yes', 'نعم'),
      no: F('no', 'لا'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 3, placeholder: 'HTTPS://Example.COM:443/a/?b=2&a=1#top', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'fragment', type: 'checkbox', value: true, label: ctx.s('fragment') },
          { name: 'slash', type: 'checkbox', value: false, label: ctx.s('slash') },
        ],
        run: (text, o) => {
          let out;
          try { out = normalizeUrl(text, { dropFragment: o.fragment !== false, dropTrailingSlash: !!o.slash }); }
          catch { throw new Error(ctx.s('bad')); }
          const url = new URL(out);
          return {
            text: out,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(out + '\n', 'text/plain;charset=utf-8'), name: 'normalised-url.txt' }],
            kv: [
              [ctx.s('result'), out],
              [ctx.s('host'), url.host],
              [ctx.s('params'), String([...url.searchParams.keys()].length)],
              [ctx.s('changed'), out === String(text).trim() ? ctx.s('no') : ctx.s('yes')],
            ],
          };
        },
      });
    },
  },
};

export default tools;
