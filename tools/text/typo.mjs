/* tools/text/typo.mjs — typographic quotes, accents and invisible characters. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function smartQuotes(text) {
  return String(text)
    .replace(/(^|[\s([{<])"/g, '$1\u201C')
    .replace(/"/g, '\u201D')
    .replace(/(^|[\s([{<])'/g, '$1\u2018')
    .replace(/'/g, '\u2019');
}

const SPECIAL = { 'ł': 'l', 'Ł': 'L', 'ø': 'o', 'Ø': 'O', 'đ': 'd', 'Đ': 'D', 'ß': 'ss', 'æ': 'ae', 'Æ': 'AE', 'œ': 'oe', 'Œ': 'OE', 'þ': 'th', 'Þ': 'Th', 'ð': 'd' };

export function stripAccents(text) {
  return String(text)
    .replace(/[łŁøØđĐßæÆœŒþÞð]/g, (c) => SPECIAL[c])
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
}

const INVISIBLE = [
  ['\u200B', 'ZWSP'], ['\u200C', 'ZWNJ'], ['\u200D', 'ZWJ'], ['\u200E', 'LRM'], ['\u200F', 'RLM'],
  ['\u00A0', 'NBSP'], ['\u00AD', 'SHY'], ['\uFEFF', 'BOM'], ['\u2028', 'LSEP'], ['\u2029', 'PSEP'],
];

export function findInvisible(text) {
  const found = [];
  for (const [ch, name] of INVISIBLE) {
    const count = String(text).split(ch).length - 1;
    if (count) found.push({ ch, name, count });
  }
  return found;
}

export const tools = {
  'smart-quotes': {
    strings: {
      label: F('Paste text with straight quotes', 'الصق نصاً بعلامات تنصيص مستقيمة'),
      run: F('Make them curly', 'اجعلها منحنية'),
      done: F('{n} quotes changed', '{n} علامة تغيّرت'),
      empty: F('Paste some text first', 'الصق نصاً أولاً'),
      changed: F('Quotes changed', 'علامات تغيّرت'),
      bytes: F('Size', 'الحجم'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: '"Hello," she said.', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text) throw new Error(ctx.s('empty'));
          const out = smartQuotes(text);
          const changed = (text.match(/["']/g) || []).length;
          return {
            text: out,
            note: ctx.s('done', { n: changed }),
            downloads: [{ blob: blobFromText(out, 'text/plain;charset=utf-8'), name: 'typographic.txt' }],
            kv: [
              [ctx.s('changed'), String(changed)],
              [ctx.s('bytes'), `${new TextEncoder().encode(out).length} B`],
            ],
          };
        },
      });
    },
  },
  'strip-accents': {
    strings: {
      label: F('Paste text with accents', 'الصق نصاً بعلامات تشكيل'),
      run: F('Strip them', 'أزلها'),
      done: F('{n} characters removed', '{n} حرفاً أُزيل'),
      empty: F('Paste some text first', 'الصق نصاً أولاً'),
      before: F('Length before', 'الطول قبل'),
      after: F('Length after', 'الطول بعد'),
      removed: F('Characters removed', 'أحرف أُزيلت'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'café naïve Łódź', dir: 'ltr' },
        action: ctx.s('run'),
        run: (text) => {
          if (!text) throw new Error(ctx.s('empty'));
          const out = stripAccents(text);
          return {
            text: out,
            note: ctx.s('done', { n: text.length - out.length }),
            downloads: [{ blob: blobFromText(out, 'text/plain;charset=utf-8'), name: 'plain.txt' }],
            kv: [
              [ctx.s('before'), String(text.length)],
              [ctx.s('after'), String(out.length)],
              [ctx.s('removed'), String(text.length - out.length)],
            ],
          };
        },
      });
    },
  },
  'invisible-chars': {
    strings: {
      label: F('Paste text that looks fine but behaves oddly', 'الصق نصاً يبدو سليماً لكنه يتصرف بغرابة'),
      run: F('Find them', 'اعثر عليها'),
      done: F('{n} invisible characters', '{n} حرفاً خفياً'),
      empty: F('Paste some text first', 'الصق نصاً أولاً'),
      none: F('No invisible characters found', 'لم يُعثر على أحرف خفية'),
      remove: F('Remove them from the output', 'أزلها من الناتج'),
      found: F('Found', 'الموجود'),
      kinds: F('Kinds', 'الأنواع'),
      clean: F('Clean text', 'النص النظيف'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 6, placeholder: 'a\u200Bb\u00A0c', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'remove', type: 'checkbox', value: true, label: ctx.s('remove') }],
        run: (text, o) => {
          if (!text) throw new Error(ctx.s('empty'));
          const found = findInvisible(text);
          let out = text;
          if (o.remove !== false) for (const f of found) out = out.split(f.ch).join('');
          const total = found.reduce((n, f) => n + f.count, 0);
          return {
            text: out,
            note: total ? ctx.s('done', { n: total }) : ctx.s('none'),
            downloads: [{ blob: blobFromText(out, 'text/plain;charset=utf-8'), name: 'clean.txt' }],
            kv: [
              [ctx.s('found'), String(total)],
              [ctx.s('kinds'), found.length ? found.map((f) => f.name).join(', ') : ctx.s('none')],
              [ctx.s('clean'), `${out.length} / ${text.length}`],
            ],
          };
        },
      });
    },
  },
};

export default tools;
