/* tools/gen/random2.mjs — random values and the tools that check them.
 *
 * Everything here draws from crypto.getRandomValues, not Math.random: a
 * password, a lottery draw or a token that a page generates should not be
 * predictable from the rest of the page's random stream.
 */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';
import { L } from '../_labels.mjs';

const F = (en, ar) => ({ en, ar });

const rnd = (n) => {
  const out = new Uint32Array(n);
  crypto.getRandomValues(out);
  return out;
};

/* Uniform integer in [0, max) without modulo bias. */
function randInt(max) {
  const limit = Math.floor(0xffffffff / max) * max;
  let v;
  do { v = rnd(1)[0]; } while (v >= limit);
  return v % max;
}

const pick = (list) => list[randInt(list.length)];

const ALPHA = {
  alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  hex: '0123456789abcdef',
  base58: '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz',
  nanoid: 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict',
};

const S = {
  run: F('Generate', 'أنشئ'),
  done: F('Ready', 'جاهز'),
  count: F('How many', 'الكمية'),
  length: F('Length', 'الطول'),
  charset: F('Characters', 'الأحرف'),
  bad: F('Check the numbers you entered', 'تحقق من الأرقام التي أدخلتها'),
  list: F('Result', 'النتيجة'),
};

const countOf = (o, fallback = 1, max = 200) => {
  const n = Math.round(Number(o.count ?? fallback));
  if (!Number.isFinite(n) || n < 1 || n > max) throw new Error('bad');
  return n;
};

const lenOf = (o, fallback, min = 1, max = 4096) => {
  const n = Math.round(Number(o.length ?? fallback));
  if (!Number.isFinite(n) || n < min || n > max) throw new Error('bad');
  return n;
};

function genTool({ label, placeholder, options, run }) {
  return {
    strings: { ...S, label },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder, dir: 'ltr' },
        action: ctx.s('run'),
        options,
        run: (text, o) => {
          let out;
          try {
            out = run(text, o, ctx);
          } catch {
            throw new Error(ctx.s('bad'));
          }
          return {
            text: out.text,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(`${out.text}\n`, 'text/plain;charset=utf-8'), name: out.name || 'random.txt' }],
            kv: out.kv,
          };
        },
      });
    },
  };
}

const WORDS = ('acorn amber anchor apple arrow aspen atlas baker beacon birch bloom bramble breeze brick bridge brook cabin candle cedar chalk cherry cinder clover cobalt comet copper coral cotton crane creek crystal dawn delta desert drift ember falcon feather fern field finch flint forest fossil frost garnet glacier granite grove harbor hazel heather heron hollow indigo iris ivory jasper juniper kelp kettle lantern laurel ledge lemon lilac linen lunar maple marble meadow mesa mint mirror moss nectar nickel north oak ocean olive onyx opal orbit orchid pebble pepper pine plum quartz quill raven reed ridge river robin saffron sage sand sapphire scarlet shadow silver slate snow solar spruce star stone storm summit thistle thunder timber topaz tulip umber valley velvet violet walnut wave willow window winter wren zephyr').split(' ');

/* UUID v4 shape, with the version and variant nibbles checked. */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function charsetsOf(s) {
  return {
    lower: /[a-z]/.test(s),
    upper: /[A-Z]/.test(s),
    digits: /[0-9]/.test(s),
    symbols: /[^A-Za-z0-9\s]/.test(s),
    space: /\s/.test(s),
  };
}

const tools = {
  'uuid-validate': {
    strings: {
      label: F('A UUID', 'معرّف UUID'),
      run: F('Check it', 'افحصه'),
      done: F('Checked', 'تم الفحص'),
      version: F('Version', 'الإصدار'),
      variant: F('Variant', 'النوع'),
      valid: F('Valid', 'صالح'),
      invalid: F('Not a valid UUID', 'ليس معرّف UUID صالحاً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: '550e8400-e29b-41d4-a716-446655440000', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const raw = String(text).trim().replace(/^\{|\}$/g, '');
          const ok = UUID_RE.test(raw);
          const v = ok ? raw.split('-')[2][0] : '';
          const variantNibble = ok ? raw.split('-')[3][0].toLowerCase() : '';
          const variant = !ok ? '' : ['8', '9', 'a', 'b'].includes(variantNibble) ? 'RFC 4122' : 'other';
          return {
            text: ok ? `Valid UUID version ${v}` : 'Not a valid UUID',
            note: ok ? ctx.s('done') : ctx.s('invalid'),
            ok,
            kv: [
              [ctx.s('valid'), ok ? 'yes' : 'no'],
              [ctx.s('version'), v || '—'],
              [ctx.s('variant'), variant || '—'],
              [L(ctx, 'canonical'), ok ? raw.toLowerCase() : '—'],
            ],
          };
        },
      });
    },
  },
  'nanoid-generate': genTool({
    label: F('Nothing to type: press the button', 'لا شيء للكتابة: اضغط الزر'),
    placeholder: '',
    options: [
      { name: 'length', type: 'number', value: 21, min: 4, max: 64, label: F('Length', 'الطول') },
      { name: 'count', type: 'number', value: 5, min: 1, max: 100, label: F('How many', 'الكمية') },
    ],
    run: (text, o, ctx) => {
      const len = lenOf(o, 21, 4, 64);
      const n = countOf(o, 5, 100);
      const list = Array.from({ length: n }, () => Array.from({ length: len }, () => pick(ALPHA.nanoid)).join(''));
      return { text: list.join('\n'), name: 'nanoid.txt', kv: [[ctx.s('length'), String(len)], [ctx.s('count'), String(n)]] };
    },
  }),
  'random-string': genTool({
    label: F('Nothing to type: press the button', 'لا شيء للكتابة: اضغط الزر'),
    placeholder: '',
    options: [
      { name: 'length', type: 'number', value: 16, min: 1, max: 4096, label: F('Length', 'الطول') },
      { name: 'count', type: 'number', value: 5, min: 1, max: 100, label: F('How many', 'الكمية') },
      { name: 'charset', type: 'select', value: 'alnum', label: F('Characters', 'الأحرف'), options: [
        { value: 'alnum', label: F('Letters and digits', 'حروف وأرقام') },
        { value: 'lower', label: F('Lowercase letters', 'حروف صغيرة') },
        { value: 'upper', label: F('Uppercase letters', 'حروف كبيرة') },
        { value: 'digits', label: F('Digits only', 'أرقام فقط') },
        { value: 'hex', label: F('Hex', 'ست عشري') },
        { value: 'base58', label: F('Base58', 'base58') },
      ] },
    ],
    run: (text, o, ctx) => {
      const len = lenOf(o, 16);
      const n = countOf(o, 5, 100);
      const set = ALPHA[o.charset] || ALPHA.alnum;
      const list = Array.from({ length: n }, () => Array.from({ length: len }, () => pick(set)).join(''));
      return { text: list.join('\n'), name: 'random-strings.txt', kv: [[ctx.s('length'), String(len)], [ctx.s('charset'), set.length + ' possible']] };
    },
  }),
  'random-hex-colour': genTool({
    label: F('Nothing to type: press the button', 'لا شيء للكتابة: اضغط الزر'),
    placeholder: '',
    options: [{ name: 'count', type: 'number', value: 10, min: 1, max: 200, label: F('How many', 'الكمية') }],
    run: (text, o, ctx) => {
      const n = countOf(o, 10, 200);
      const list = Array.from({ length: n }, () => {
        const v = rnd(1)[0];
        return '#' + [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => x.toString(16).padStart(2, '0')).join('');
      });
      return { text: list.join('\n'), name: 'colours.txt', kv: [[ctx.s('count'), String(n)]] };
    },
  }),
  'random-date': genTool({
    label: F('Two dates, one per line (or leave blank)', 'تاريخان، واحد في كل سطر (أو اتركه فارغاً)'),
    placeholder: '2000-01-01\n2030-12-31',
    options: [{ name: 'count', type: 'number', value: 5, min: 1, max: 200, label: F('How many', 'الكمية') }],
    run: (text, o, ctx) => {
      const n = countOf(o, 5, 200);
      const parts = String(text).trim().split(/\s*[\n,]\s*/).filter(Boolean);
      const parse = (s) => {
        const m = String(s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (!m) throw new Error('bad');
        return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      };
      const from = parts[0] ? parse(parts[0]) : Date.UTC(2000, 0, 1);
      const to = parts[1] ? parse(parts[1]) : Date.UTC(2030, 11, 31);
      if (to <= from) throw new Error('bad');
      const span = Math.floor((to - from) / 86400000);
      const list = Array.from({ length: n }, () => new Date(from + randInt(span + 1) * 86400000).toISOString().slice(0, 10));
      return {
        text: list.join('\n'),
        name: 'random-dates.txt',
        kv: [[L(ctx, 'from'), new Date(from).toISOString().slice(0, 10)], [L(ctx, 'to'), new Date(to).toISOString().slice(0, 10)], [ctx.s('count'), String(n)]],
      };
    },
  }),
  'shuffle-list': genTool({
    label: F('One item per line', 'عنصر في كل سطر'),
    placeholder: 'Alice\nBob\nCarol\nDave',
    run: (text, o, ctx) => {
      const items = String(text).split(/\r?\n/).filter((x) => x.trim() !== '');
      if (items.length < 2) throw new Error('bad');
      for (let i = items.length - 1; i > 0; i--) {
        const j = randInt(i + 1);
        [items[i], items[j]] = [items[j], items[i]];
      }
      return { text: items.join('\n'), name: 'shuffled.txt', kv: [[L(ctx, 'items'), String(items.length)]] };
    },
  }),
  'coin-flip': genTool({
    label: F('Nothing to type: press the button', 'لا شيء للكتابة: اضغط الزر'),
    placeholder: '',
    options: [{ name: 'count', type: 'number', value: 10, min: 1, max: 1000, label: F('How many flips', 'عدد الرميات') }],
    run: (text, o, ctx) => {
      const n = countOf(o, 10, 1000);
      const flips = Array.from({ length: n }, () => (randInt(2) ? 'heads' : 'tails'));
      const heads = flips.filter((f) => f === 'heads').length;
      return {
        text: flips.join(' '),
        name: 'coin-flips.txt',
        kv: [[L(ctx, 'heads'), String(heads)], [L(ctx, 'tails'), String(n - heads)], [ctx.s('count'), String(n)]],
      };
    },
  }),
  'lottery-numbers': genTool({
    label: F('Nothing to type: press the button', 'لا شيء للكتابة: اضغط الزر'),
    placeholder: '',
    options: [
      { name: 'picks', type: 'number', value: 6, min: 1, max: 12, label: F('Numbers per draw', 'أرقام في السحب') },
      { name: 'high', type: 'number', value: 49, min: 2, max: 99, label: F('Highest number', 'أعلى رقم') },
      { name: 'count', type: 'number', value: 5, min: 1, max: 100, label: F('How many draws', 'عدد السحوبات') },
    ],
    run: (text, o, ctx) => {
      const picks = Math.round(Number(o.picks ?? 6));
      const high = Math.round(Number(o.high ?? 49));
      const n = countOf(o, 5, 100);
      if (!(picks >= 1 && picks <= high && high <= 99)) throw new Error('bad');
      const draws = Array.from({ length: n }, () => {
        const pool = Array.from({ length: high }, (_, i) => i + 1);
        const chosen = [];
        for (let i = 0; i < picks; i++) chosen.push(pool.splice(randInt(pool.length), 1)[0]);
        return chosen.sort((a, b) => a - b).map((x) => String(x).padStart(2, '0')).join(' ');
      });
      return { text: draws.join('\n'), name: 'draws.txt', kv: [[ctx.s('count'), String(n)], [L(ctx, 'range'), `1 to ${high}`]] };
    },
  }),
  'random-bytes': genTool({
    label: F('Nothing to type: press the button', 'لا شيء للكتابة: اضغط الزر'),
    placeholder: '',
    options: [
      { name: 'length', type: 'number', value: 16, min: 1, max: 1024, label: F('How many bytes', 'عدد البايتات') },
      { name: 'format', type: 'select', value: 'hex', label: F('Format', 'الصيغة'), options: [
        { value: 'hex', label: F('Hex', 'ست عشري') },
        { value: 'base64', label: F('Base64', 'Base64') },
      ] },
    ],
    run: (text, o, ctx) => {
      const n = lenOf(o, 16, 1, 1024);
      const bytes = new Uint8Array(n);
      for (let i = 0; i < n; i += 65536) crypto.getRandomValues(bytes.subarray(i, Math.min(n, i + 65536)));
      let out;
      if (o.format === 'base64') {
        let bin = '';
        for (const b of bytes) bin += String.fromCharCode(b);
        out = btoa(bin);
      } else {
        out = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
      }
      return { text: out, name: 'random-bytes.txt', kv: [[L(ctx, 'bytes'), String(n)], [ctx.s('list'), out.length + ' ' + L(ctx, 'characters')]] };
    },
  }),
  'passphrase-generate': genTool({
    label: F('Nothing to type: press the button', 'لا شيء للكتابة: اضغط الزر'),
    placeholder: '',
    options: [
      { name: 'words', type: 'number', value: 4, min: 3, max: 12, label: F('Words', 'الكلمات') },
      { name: 'sep', type: 'select', value: '-', label: F('Join with', 'الوصل بـ'), options: [
        { value: '-', label: '-' }, { value: '.', label: '.' }, { value: ' ', label: F('Space', 'مسافة') }, { value: '_', label: '_' }] },
      { name: 'cap', type: 'checkbox', value: true, label: F('Capitalise each word', 'ابدأ كل كلمة بحرف كبير') },
      { name: 'num', type: 'checkbox', value: true, label: F('Add a number at the end', 'أضف رقماً في النهاية') },
    ],
    run: (text, o, ctx) => {
      const n = Math.round(Number(o.words ?? 4));
      if (!(n >= 3 && n <= 12)) throw new Error('bad');
      const words = [];
      const used = new Set();
      while (words.length < n) {
        const w = pick(WORDS);
        if (used.has(w)) continue;
        used.add(w);
        words.push(o.cap ? w[0].toUpperCase() + w.slice(1) : w);
      }
      const phrase = words.join(o.sep ?? '-') + (o.num ? String(randInt(90) + 10) : '');
      const bits = Math.round(n * Math.log2(WORDS.length));
      return { text: phrase, name: 'passphrase.txt', kv: [[L(ctx, 'words'), String(n)], [L(ctx, 'wordList'), String(WORDS.length)], [L(ctx, 'entropy'), `${bits} bits`]] };
    },
  }),
  'password-strength': {
    strings: {
      label: F('A password to check', 'كلمة مرور للفحص'),
      run: F('Check it', 'افحصها'),
      done: F('Checked', 'تم الفحص'),
      bits: F('Entropy', 'الإنتروبيا'),
      verdict: F('Verdict', 'التقييم'),
      pool: F('Character pool', 'مجموعة الأحرف'),
      classes: F('Character types', 'أنواع الأحرف'),
      weak: F('weak', 'ضعيفة'),
      fair: F('fair', 'مقبولة'),
      strong: F('strong', 'قوية'),
      best: F('very strong', 'قوية جداً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 2, placeholder: 'correct horse battery staple', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          const pw = String(text);
          if (!pw) throw new Error(ctx.s('weak'));
          const cs = charsetsOf(pw);
          let pool = 0;
          const kinds = [];
          if (cs.lower) { pool += 26; kinds.push('lower'); }
          if (cs.upper) { pool += 26; kinds.push('upper'); }
          if (cs.digits) { pool += 10; kinds.push('digits'); }
          if (cs.symbols) { pool += 33; kinds.push('symbols'); }
          if (cs.space) { pool += 1; kinds.push('space'); }
          const bits = pw.length * Math.log2(Math.max(2, pool));
          const verdict = bits < 28 ? ctx.s('weak') : bits < 36 ? ctx.s('fair') : bits < 60 ? ctx.s('strong') : ctx.s('best');
          const repeated = /(.)\1{2,}/.test(pw);
          const sequential = /(012|123|234|345|456|567|678|789|abc|bcd|cde|def)/i.test(pw);
          return {
            text: `${bits.toFixed(1)} bits`,
            note: verdict,
            kv: [
              [ctx.s('bits'), `${bits.toFixed(1)} bits`],
              [ctx.s('verdict'), verdict],
              [ctx.s('pool'), `${pool} characters`],
              [ctx.s('classes'), kinds.join(', ') || 'none'],
              [L(ctx, 'repeated'), repeated ? L(ctx, 'yes') : L(ctx, 'no')],
              [L(ctx, 'sequential'), sequential ? L(ctx, 'yes') : L(ctx, 'no')],
            ],
          };
        },
      });
    },
  },
};

export { tools };
export default tools;
