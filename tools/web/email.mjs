/* tools/web/email.mjs — check email addresses without sending anything. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

const TLD = /^[a-z]{2,63}$/i;

export function checkEmail(input) {
  const s = String(input).trim();
  if (!s) return { ok: false, why: 'empty' };
  if (/\s/.test(s)) return { ok: false, why: 'space' };
  const at = s.split('@');
  if (at.length === 1) return { ok: false, why: 'no-at' };
  if (at.length > 2) return { ok: false, why: 'two-at' };
  const [local, domain] = at;
  if (!local) return { ok: false, why: 'no-local' };
  if (!domain) return { ok: false, why: 'no-domain' };
  if (/^\.|\.$/.test(local)) return { ok: false, why: 'local-dot' };
  if (/\.\./.test(local)) return { ok: false, why: 'local-double-dot' };
  if (!/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local)) return { ok: false, why: 'local-chars' };
  if (!/^[A-Za-z0-9.-]+$/.test(domain)) return { ok: false, why: 'domain-chars' };
  if (!domain.includes('.')) return { ok: false, why: 'domain-no-dot' };
  if (/^[.-]|[.-]$/.test(domain)) return { ok: false, why: 'domain-edge' };
  if (/\.\./.test(domain)) return { ok: false, why: 'domain-double-dot' };
  const tld = domain.split('.').pop();
  if (!TLD.test(tld)) return { ok: false, why: 'tld' };
  return { ok: true, why: 'ok', local, domain: domain.toLowerCase() };
}

export const tools = {
  'email-validate': {
    strings: {
      label: F('Email addresses, one per line', 'عناوين بريد، كل عنوان في سطر'),
      run: F('Check them', 'تحقق منها'),
      done: F('Checked {n}', 'فُحص {n}'),
      checked: F('Checked', 'فُحص'),
      valid: F('Valid', 'صحيح'),
      invalid: F('Invalid', 'غير صحيح'),
      bad: F('Type at least one address', 'اكتب عنواناً واحداً على الأقل'),
      note: F('Syntax only. Nothing is sent, and no mail server is contacted.', 'فحص صيغة فقط. لا يُرسل شيء ولا يُتصل بأي خادم بريد.'),
      ok: F('looks valid', 'يبدو صحيحاً'),
      'no-at': F('there is no @ in it', 'لا يوجد @ فيه'),
      'two-at': F('it has more than one @', 'فيه أكثر من @'),
      'no-local': F('nothing comes before the @', 'لا شيء قبل @'),
      'no-domain': F('nothing comes after the @', 'لا شيء بعد @'),
      'local-dot': F('the part before the @ starts or ends with a dot', 'الجزء قبل @ يبدأ أو ينتهي بنقطة'),
      'local-double-dot': F('two dots in a row before the @', 'نقطتان متتاليتان قبل @'),
      'local-chars': F('it has a character that is not allowed before the @', 'فيه حرف غير مسموح قبل @'),
      'domain-chars': F('the domain has a character that is not allowed', 'في النطاق حرف غير مسموح'),
      'domain-no-dot': F('the domain needs a dot in it, like example.com', 'يحتاج النطاق نقطة مثل example.com'),
      'domain-edge': F('the domain starts or ends with a dot or a dash', 'النطاق يبدأ أو ينتهي بنقطة أو شرطة'),
      'domain-double-dot': F('two dots in a row in the domain', 'نقطتان متتاليتان في النطاق'),
      tld: F('the ending after the last dot must be two letters or more', 'ما بعد آخر نقطة يجب أن يكون حرفين أو أكثر'),
      space: F('it has a space in it', 'فيه مسافة'),
      empty: F('it is empty', 'فارغ'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 5, placeholder: 'ada@example.com', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
          if (!lines.length) throw new Error(ctx.s('bad'));
          let good = 0;
          const out = lines.map((line) => {
            const r = checkEmail(line);
            if (r.ok) good += 1;
            return `${line}: ${r.ok ? ctx.s('ok') : ctx.s(r.why)}`;
          });
          const body = out.join('\n');
          return {
            text: body,
            note: ctx.s('done', { n: lines.length }),
            downloads: [{ blob: blobFromText(body, 'text/plain;charset=utf-8'), name: 'email-check.txt' }],
            kv: [
              [ctx.s('checked'), String(lines.length)],
              [ctx.s('valid'), String(good)],
              [ctx.s('invalid'), String(lines.length - good)],
            ],
          };
        },
      });
    },
  },
};

export default tools;
