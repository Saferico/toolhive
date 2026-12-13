/* tools/image/encode.mjs — image ⇄ Base64, both directions, on device. */
import { mountTextTool, mountImageTool, base64ToBytes, bytesToBase64, fmtBytes } from '../../assets/js/kit.js';
import { F, L, outName } from './lib.mjs';

export const tools = {
  'image-to-base64': {
    strings: {
      en: { drop: 'Choose an image', dropHint: 'Encoded in the browser', noFile: 'Choose an image first', run: 'Encode', done: 'Data URI ready ({size})', css: 'CSS snippet' },
      ar: { drop: 'اختر صورة', dropHint: 'يُرمَّز في المتصفح', noFile: 'اختر صورة أولاً', run: 'ترميز', done: 'Data URI جاهز ({size})', css: 'مقطع CSS' },
    },
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        accept: 'image/*', dropLabel: ctx.s('drop'), dropHint: ctx.s('dropHint'), noFile: ctx.s('noFile'), action: ctx.s('run'),
        async run(imgs) {
          const { file } = imgs[0];
          const bytes = new Uint8Array(await file.arrayBuffer());
          const b64 = bytesToBase64(bytes);
          const uri = `data:${file.type || 'image/png'};base64,${b64}`;
          const name = outName(file, '-base64', 'txt');
          return {
            text: uri,
            downloads: [{ blob: new Blob([uri], { type: 'text/plain' }), name }],
            kv: [[ctx.s('css'), `background-image:url(${uri.slice(0, 48)}…)`]],
            note: ctx.s('done', { size: fmtBytes(uri.length) }),
          };
        },
      });
    },
  },

  'base64-to-image': {
    strings: {
      en: { label: 'Paste Base64 or a data URI', placeholder: 'data:image/png;base64,iVBORw0KGgo…', run: 'Decode', done: 'Decoded {type} · {size}', bad: 'That does not look like Base64 image data' },
      ar: { label: 'الصق Base64 أو Data URI', placeholder: 'data:image/png;base64,iVBORw0KGgo…', run: 'فك الترميز', done: 'تم فك {type} · {size}', bad: 'هذا لا يبدو بيانات صورة Base64' },
    },
    mount(root, ctx) {
      return mountTextTool(root, ctx, {
        input: { label: ctx.s('label'), placeholder: ctx.s('placeholder'), rows: 6, dir: 'ltr' },
        async run(text) {
          const clean = String(text).trim();
          if (!clean) return '';
          const m = clean.match(/^data:([\w/+.-]+);base64,(.*)$/s);
          const mime = m ? m[1] : null;
          const b64 = (m ? m[2] : clean).replace(/\s+/g, '');
          let bytes;
          try { bytes = base64ToBytes(b64); } catch { throw new Error(ctx.s('bad')); }
          if (!bytes.length) throw new Error(ctx.s('bad'));
          let type = mime;
          if (!type) {
            const sig = [...bytes.slice(0, 4)].map((b) => b.toString(16).padStart(2, '0')).join('');
            type = sig.startsWith('89504e47') ? 'image/png' : sig.startsWith('ffd8ff') ? 'image/jpeg'
              : sig.startsWith('52494646') ? 'image/webp' : sig.startsWith('47494638') ? 'image/gif' : 'application/octet-stream';
          }
          const ext = type.split('/')[1] || 'bin';
          const blob = new Blob([bytes], { type });
          const url = URL.createObjectURL(blob);
          const img = document.createElement('img');
          img.src = url;
          img.alt = 'decoded image';
          img.style.cssText = 'max-height:420px;border-radius:10px;border:1px solid var(--line)';
          img.setAttribute('data-output-image', '');
          const wrap = document.createElement('div');
          wrap.append(img);
          return {
            node: wrap,
            downloads: [{ blob, name: `decoded.${ext}` }],
            kv: [[ctx.s('label'), `${bytes.length} bytes`]],
            note: ctx.s('done', { type, size: fmtBytes(bytes.length) }),
          };
        },
      });
    },
  },
};
