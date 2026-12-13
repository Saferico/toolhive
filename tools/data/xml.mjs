/* tools/data/xml.mjs — XML into JSON, with attributes kept apart. */
import { mountTextTool, blobFromText } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

function parseEl(el) {
  const out = {};
  for (const a of el.attributes) out['@' + a.name] = a.value;
  const kids = [...el.children];
  if (kids.length) {
    for (const kid of kids) {
      const value = parseEl(kid);
      const name = kid.tagName;
      if (out[name] === undefined) out[name] = value;
      else if (Array.isArray(out[name])) out[name].push(value);
      else out[name] = [out[name], value];
    }
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue.trim()).filter(Boolean).join(' ');
    if (text) out['#text'] = text;
    return out;
  }
  const text = (el.textContent || '').trim();
  if (Object.keys(out).length === 0) return text;
  if (text) out['#text'] = text;
  return out;
}

export const tools = {
  'xml-to-json': {
    strings: {
      label: F('XML', 'كود XML'),
      run: F('Convert to JSON', 'حوّل إلى JSON'),
      done: F('Converted', 'تم التحويل'),
      bad: F('That is not well-formed XML', 'هذا ليس XML صحيح البنية'),
      indent: F('Indent', 'المسافة البادئة'),
      elements: F('Elements', 'العناصر'),
      attributes: F('Attributes', 'الخصائص'),
      root: F('Root element', 'العنصر الجذر'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 10, placeholder: '<catalog><book id="1"><title>Dune</title></book></catalog>', dir: 'ltr' },
        action: ctx.s('run'),
        options: [
          { name: 'indent', type: 'number', value: 2, label: ctx.s('indent'), help: '0 – 8' },
        ],
        run: (text, o) => {
          const raw = text.trim();
          if (!raw) throw new Error(ctx.s('bad'));
          const doc = new DOMParser().parseFromString(raw, 'application/xml');
          if (doc.querySelector('parsererror')) throw new Error(ctx.s('bad'));
          const root = doc.documentElement;
          const json = JSON.stringify({ [root.tagName]: parseEl(root) }, null, Math.min(8, Math.max(0, Math.trunc(Number(o.indent)) || 0)));
          return {
            text: json,
            note: ctx.s('done'),
            downloads: [{ blob: blobFromText(json, 'application/json'), name: 'converted.json' }],
            kv: [
              [ctx.s('root'), root.tagName],
              [ctx.s('elements'), String(doc.querySelectorAll('*').length)],
              [ctx.s('attributes'), String([...doc.querySelectorAll('*')].reduce((n, el) => n + el.attributes.length, 0))],
            ],
          };
        },
      });
    },
  },
};

export default tools;
