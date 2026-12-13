/* tools/files/datauri.mjs — wrap text in a data: URI. */
import { mountTextTool, blobFromText, textToBytes, bytesToBase64 } from '../../assets/js/kit.js';

const F = (en, ar) => ({ en, ar });

export function dataUri(text, mime) {
  return `data:${mime};base64,${bytesToBase64(textToBytes(text))}`;
}

export const tools = {
  'data-uri': {
    strings: {
      label: F('The text to wrap', 'النص المطلوب تغليفه'),
      run: F('Make the data URI', 'أنشئ data URI'),
      done: F('Made {n} bytes of base64', 'أُنشئ {n} بايت من base64'),
      mime: F('Content type', 'نوع المحتوى'),
      length: F('Data URI length', 'طول data URI'),
      bytes: F('Base64 length', 'طول base64'),
      bad: F('Type something to wrap first', 'اكتب شيئاً لتغليفه أولاً'),
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), rows: 4, placeholder: '<svg xmlns="http://www.w3.org/2000/svg"></svg>', dir: 'ltr' },
        action: ctx.s('run'),
        options: [{ name: 'mime', type: 'text', value: 'image/svg+xml', label: ctx.s('mime') }],
        run: (text, o) => {
          if (!text.trim()) throw new Error(ctx.s('bad'));
          const mime = String(o.mime || '').trim() || 'text/plain';
          const uri = dataUri(text, mime);
          const b64 = uri.slice(uri.indexOf(',') + 1);
          return {
            text: uri,
            note: ctx.s('done', { n: b64.length }),
            downloads: [{ blob: blobFromText(uri, 'text/plain;charset=utf-8'), name: 'data-uri.txt' }],
            kv: [
              [ctx.s('length'), String(uri.length)],
              [ctx.s('bytes'), String(b64.length)],
              [ctx.s('mime'), mime],
            ],
          };
        },
      });
    },
  },
};

export default tools;
