/* tools/image/lib.mjs — shared plumbing for the image tools. */
import { mountImageTool, makeCanvas, canvasToBlob, downloadName } from '../../assets/js/kit.js';
export { makeCanvas, canvasToBlob };

export const F = (en, ar) => ({ en, ar });
export const L = (o, k) => (o[k] !== undefined ? o[k] : o.en[k]);

const pick = (v, lang) => (v && typeof v === 'object' ? (v[lang] ?? v.en) : v);

export function loc(o, ctx) {
  const lang = ctx.lang;
  return {
    ...o,
    label: pick(o.label, lang),
    help: o.help ? pick(o.help, lang) : undefined,
    options: o.options ? o.options.map((x) => ({ value: x.value, label: pick(x.label, lang) })) : undefined,
  };
}

/** Wrap a spec that takes decoded images and returns a canvas or a blob. */
export function imageTool(spec) {
  return {
    strings: spec.strings,
    mount(root, ctx) {
      return mountImageTool(root, ctx, {
        accept: spec.accept || 'image/*',
        multiple: !!spec.multiple,
        dropLabel: ctx.s('drop'),
        dropHint: ctx.s('dropHint'),
        noFile: ctx.s('noFile'),
        action: ctx.s('run'),
        options: (spec.options || []).map((o) => loc(o, ctx)),
        async run(imgs, o, env) {
          const res = await spec.run(imgs, o, env, ctx);
          const out = { downloads: [], note: res.note };
          if (res.kv) out.kv = res.kv;
          if (res.text) out.text = res.text;
          if (res.after) out.after = res.after;
          const type = res.type || 'image/png';
          if (res.blob) out.downloads.push({ blob: res.blob, name: res.name });
          if (res.canvas) {
            if (!res.blob) {
              const blob = await canvasToBlob(res.canvas, type, res.quality);
              out.downloads.push({ blob, name: res.name });
            }
            if (!res.noPreview) {
              const shown = env.result.canvas(res.canvas.width, res.canvas.height);
              shown.getContext('2d').drawImage(res.canvas, 0, 0);
            }
          }
          return out;
        },
      });
    },
  };
}

export function fitCanvas(img, w, h, bg) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h);
  return c;
}

export function cropCanvas(img, sx, sy, sw, sh) {
  const c = makeCanvas(sw, sh);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  return c;
}

export function outName(file, suffix, ext) {
  const base = String(file.name || 'image').replace(/\.[^.]+$/, '');
  return `${downloadName(base + (suffix || ''), ext)}`;
}
