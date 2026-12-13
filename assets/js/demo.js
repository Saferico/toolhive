/* assets/js/demo.js — the live demo on the home page.
 *
 * One job: prove the promise in the first screen. Drop an image, it is
 * re-encoded in this tab, and the page shows the before and after sizes.
 * The section ships hidden and is only revealed once this file has run and
 * checked that the browser can do the work, so a failure leaves nothing
 * behind rather than a broken box.
 */
const section = document.querySelector('[data-demo]');
const input = document.querySelector('[data-demo-input]');
const out = document.querySelector('[data-demo-out]');
const img = document.querySelector('[data-demo-img]');
const stat = document.querySelector('[data-demo-stat]');

const hide = () => { if (section) section.remove(); };
const bytes = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

try {
  if (!section || !input || !out || !img || !stat) throw new Error('demo markup missing');
  if (typeof HTMLCanvasElement === 'undefined' || typeof Blob === 'undefined') throw new Error('no canvas');
  if (typeof HTMLCanvasElement.prototype.toBlob !== 'function') throw new Error('no encoder');

  const template = stat.dataset.template || '{a} → {b}';

  const run = async (file) => {
    if (!file || !/^image\//.test(file.type)) return;
    const bitmap = await createImageBitmap(file).catch(() => new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = URL.createObjectURL(file);
    }));
    const w = bitmap.width || bitmap.naturalWidth;
    const h = bitmap.height || bitmap.naturalHeight;
    const scale = Math.min(1, 1400 / w);
    const tw = Math.max(1, Math.round(w * scale));
    const th = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    const g = canvas.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(bitmap, 0, 0, tw, th);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.78));
    if (!blob) throw new Error('encode failed');
    img.src = URL.createObjectURL(blob);
    img.alt = '';
    stat.textContent = template
      .replace('{a}', bytes(file.size))
      .replace('{b}', bytes(blob.size))
      .replace('{w}', String(w))
      .replace('{h}', String(h))
      .replace('{w2}', String(tw))
      .replace('{h2}', String(th));
    out.hidden = false;
    section.dataset.done = '1';
  };

  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    run(file).catch(hide);
  });
  section.addEventListener('dragover', (e) => { e.preventDefault(); section.dataset.drag = '1'; });
  section.addEventListener('dragleave', () => { delete section.dataset.drag; });
  section.addEventListener('drop', (e) => {
    e.preventDefault();
    delete section.dataset.drag;
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    run(file).catch(hide);
  });

  section.hidden = false;
} catch {
  hide();
}
