/* kit.js — the shared UI and file toolkit every tool is built from.
 * Loaded as a module by boot-tool.js. No framework, no dependencies.
 *
 * Conventions the tests rely on (do not change without updating tests/):
 *   form        [data-form]      the tool's input form
 *   primary     [data-run]       the button that does the work
 *   result      [data-result]    the result panel
 *   output text [data-output]    plain-text / HTML output
 *   download    a[data-download] with a `download` attribute and data-size
 *   status      [data-status]    short status line inside the result panel
 */

import { decodeState, encodeState } from './share.js';
import { MAX_TEXT_FILE, looksLikeText, mimeFor, outputExtension, outputFileName } from './textio.js';

export const lang = document.documentElement.lang === 'ar' ? 'ar' : 'en';
export const isRTL = lang === 'ar';
const D = document;

/* ------------------------------------------------------------------ DOM */
export function h(tag, attrs, ...children) {
  const el = D.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : D.createTextNode(String(c)));
  }
  return el;
}
export const qs = (sel, root = D) => root.querySelector(sel);
export const qsa = (sel, root = D) => [...root.querySelectorAll(sel)];

/* ------------------------------------------------------------- numbers */
export function fmtBytes(n) {
  if (!Number.isFinite(n)) return '—';
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB'];
  let v = n / 1024, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 10 ? v.toFixed(0) : v.toFixed(1)} ${units[i]}`;
}

/* --------------------------------------------------------------- files */
export async function readBytes(file) {
  if (file.arrayBuffer) return new Uint8Array(await file.arrayBuffer());
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(new Uint8Array(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsArrayBuffer(file);
  });
}
export function readText(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsText(file);
  });
}
export function readDataURL(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(file);
  });
}
export function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('image decode failed'));
    img.src = src;
  });
}
export async function fileToImage(file) {
  const url = URL.createObjectURL(file);
  try { return await loadImage(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
}

/* ------------------------------------------------------------ download */
export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename, rel: 'noopener' });
  D.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (window.__TEST__) {
    // Test seam: the same bytes the anchor just served, recorded for assertions.
    const fr = new FileReader();
    fr.onload = () => {
      window.__downloads = window.__downloads || [];
      window.__downloads.push({
        filename, type: blob.type || '', size: blob.size,
        b64: String(fr.result).split(',')[1] || '',
      });
    };
    fr.readAsDataURL(blob);
  }
}

export function bytesToBase64(bytes) {
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(s);
}
export function base64ToBytes(b64) {
  const bin = atob(b64.replace(/[\r\n\s]/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function bytesToText(bytes, encoding = 'utf-8') {
  return new TextDecoder(encoding).decode(bytes);
}
export function textToBytes(str, encoding = 'utf-8') {
  return new TextEncoder().encode(str);
}
export function blobFromText(text, mime = 'text/plain;charset=utf-8') {
  return new Blob([text], { type: mime });
}

/* --------------------------------------------------------------- toast */
let toastEl;
export function toast(msg) {
  if (!toastEl) {
    toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
    D.body.append(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.classList.add('is-on');
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove('is-on'), 1800);
}

/* --------------------------------------------------------------- forms */
export function fieldWrap(label, control, help) {
  const id = control.id || `f${Math.random().toString(36).slice(2, 8)}`;
  control.id = id;
  return h('div', { class: 'field' },
    h('label', { class: 'field-label', for: id }, label),
    control,
    help ? h('p', { class: 'field-help' }, help) : null);
}

export function textField(o) {
  const input = h(o.multiline ? 'textarea' : 'input', {
    class: o.mono ? 'input mono' : 'input',
    name: o.name, type: o.multiline ? null : (o.type || 'text'),
    value: o.value ?? '', placeholder: o.placeholder || '',
    rows: o.multiline ? (o.rows || 8) : null,
    spellcheck: o.spellcheck === false ? 'false' : null,
    dir: o.dir || null,
    'data-input': o.primary ? '' : null,
    'data-opt': !o.primary && o.name ? o.name : null,
    min: o.min, max: o.max, step: o.step, autocomplete: 'off',
  });
  return fieldWrap(labelText(o.label), input, o.help);
}

export function selectField(o) {
  const sel = h('select', { class: 'input', name: o.name, 'data-opt': o.name },
    o.options.map((op) => h('option', { value: op.value, selected: String(op.value) === String(o.value) }, labelText(op.label))));
  return fieldWrap(labelText(o.label), sel, o.help);
}

/* A label may be a plain string or a {en, ar} pair. Tools that keep their
   strings inline pass the pair straight through, so it is resolved here once
   for every field type. */
export function labelText(label) {
  if (label && typeof label === 'object' && (label.en !== undefined || label.ar !== undefined)) {
    return label[lang] ?? label.en ?? label.ar ?? '';
  }
  return label;
}

export function numberField(o) {
  const input = h('input', {
    class: 'input', type: 'number', name: o.name, 'data-opt': o.name,
    value: o.value ?? '', min: o.min, max: o.max, step: o.step ?? 'any', inputmode: 'decimal',
  });
  return fieldWrap(labelText(o.label), input, o.help);
}

export function checkField(o) {
  const input = h('input', { type: 'checkbox', name: o.name, 'data-opt': o.name, checked: o.value !== false });
  return h('label', { class: 'check' }, input, h('span', null, labelText(o.label)));
}

export function colorField(o) {
  // A hex text input plus the native picker: the value stays visible and copyable,
  // and the tool works even where the native picker renders oddly.
  const picker = h('input', { class: 'input color-swatch', type: 'color', value: o.value || '#000000', 'aria-label': labelText(o.label) });
  const hex = h('input', { class: 'input mono', type: 'text', name: o.name, 'data-opt': o.name, value: o.value || '#000000', spellcheck: 'false', maxlength: '7', dir: 'ltr' });
  picker.addEventListener('input', () => { hex.value = picker.value; hex.dispatchEvent(new Event('change', { bubbles: true })); });
  hex.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(hex.value)) picker.value = hex.value; });
  return fieldWrap(labelText(o.label), h('div', { class: 'color-row' }, picker, hex), o.help);
}

export function buildOptions(specs = []) {
  const nodes = [];
  for (const o of specs) {
    if (o.type === 'select') nodes.push(selectField(o));
    else if (o.type === 'number') nodes.push(numberField(o));
    else if (o.type === 'checkbox') nodes.push(checkField(o));
    else if (o.type === 'color') nodes.push(colorField(o));
    else nodes.push(textField(o));
  }
  return h('div', { class: 'opts' }, nodes);
}

export function readOptions(form) {
  const out = {};
  qsa('[data-opt]', form).forEach((el) => {
    const k = el.dataset.opt;
    if (el.type === 'checkbox') out[k] = el.checked;
    else if (el.type === 'number') out[k] = el.value === '' ? null : Number(el.value);
    else out[k] = el.value;
  });
  return out;
}

/* Put saved option values back into a form (the inverse of readOptions).
   A value a select does not offer is ignored rather than invented. */
export function applyOptions(form, values) {
  for (const [k, v] of Object.entries(values || {})) {
    const el = qsa('[data-opt]', form).find((x) => x.dataset.opt === k);
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!v;
    else if (el.tagName === 'SELECT') {
      if ([...el.options].some((op) => op.value === String(v))) el.value = String(v);
    } else el.value = String(v);
  }
}

/* Ctrl+Enter (Cmd+Enter on a Mac) runs the tool from anywhere in its form,
   including a multi-line text box where plain Enter adds a line. */
export function bindRunShortcut(form, run) {
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) {
      e.preventDefault();
      run();
    }
  });
}

/* ------------------------------------------------------------- dropzone */
export function dropzone(o = {}) {
  const input = h('input', {
    type: 'file', class: 'sr-only', name: o.name || 'file',
    accept: o.accept || '', multiple: !!o.multiple, 'data-input': 'file',
  });
  const list = h('ul', { class: 'filelist' });
  const zone = h('label', { class: 'drop' },
    h('span', { class: 'drop-icon', 'aria-hidden': 'true', html: icon('upload') }),
    h('span', { class: 'drop-title' }, o.label || 'Choose file'),
    h('span', { class: 'drop-hint' }, o.hint || ''),
    input);
  const state = { files: [] };
  const sync = () => {
    state.files = [...input.files];
    list.textContent = '';
    for (const f of state.files) {
      list.append(h('li', null,
        h('span', { class: 'filelist-name' }, f.name),
        h('span', { class: 'filelist-size' }, bidiNode(fmtBytes(f.size)))));
    }
    zone.classList.toggle('has-files', state.files.length > 0);
    if (o.onChange) o.onChange(state.files);
  };
  input.addEventListener('change', sync);
  ['dragenter', 'dragover'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('is-over'); }));
  zone.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    // The picker enforces `accept` and `multiple`; a drop does not, so apply
    // both here before handing the files to the tool.
    let dropped = [...e.dataTransfer.files].filter((f) => accepts(o.accept, f));
    if (!o.multiple) dropped = dropped.slice(0, 1);
    if (!dropped.length) { toast(lang === 'ar' ? 'نوع الملف غير مدعوم هنا' : 'That file type is not supported here'); return; }
    const dt = new DataTransfer();
    dropped.forEach((f) => dt.items.add(f));
    input.files = dt.files;
    sync();
  });
  const el = h('div', { class: 'field' }, zone, list);
  return { el, input, files: () => state.files, clear() { input.value = ''; sync(); }, sync };
}

/* Does `file` match an <input accept> list such as "image/*,.pdf"? */
export function accepts(accept, file) {
  const list = String(accept || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!list.length) return true;
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();
  return list.some((a) => {
    if (a.startsWith('.')) return name.endsWith(a);
    if (a.endsWith('/*')) return type.startsWith(a.slice(0, -1));
    return type === a;
  });
}

/* --------------------------------------------------------------- icons */
const ICONS = {
  upload: '<path d="M12 16V4m0 0L7 9m5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  download: '<path d="M12 4v12m0 0 5-5m-5 5-5-5M4 19h16"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  alert: '<path d="M12 8v5m0 3v.5M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
  doc: '<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v4h4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
  text: '<path d="M4 6h16M4 12h12M4 18h8"/>',
  code: '<path d="m9 8-4 4 4 4m6-8 4 4-4 4"/>',
  tool: '<path d="M14.7 6.3a4 4 0 1 0 5 5L21 21H3l8.7-8.7Z"/>',
};
export function icon(name, size = 20) {
  const p = ICONS[name] || ICONS.tool;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

/* ---------------------------------------------------------- result panel */

/* Numbers with a Latin unit (1.2 MB, 62.47 m², 10.4 s) read backwards inside RTL text.
   Wrap each run in <bdi dir="ltr"> so the unit stays attached to its number on both sites. */
const UNIT_RUN = new RegExp('\\d[\\d.,]*\\s?(?:KB|MB|GB|TB|B|m²|m2|mm|cm|km|px|ms|s|%|kg)\\b'
  + '|\\d[\\d.,]*\\s(?:files|file|pages|page|lines|line|rows|row|words|word|chars|characters|tags|parameters|rooms|walls|doors|windows|numbers|colours|colors)\\b', 'g');
export function bidiNode(text) {
  const str = String(text == null ? '' : text);
  const frag = document.createDocumentFragment();
  let last = 0;
  for (const m of str.matchAll(UNIT_RUN)) {
    if (m.index > last) frag.append(document.createTextNode(str.slice(last, m.index)));
    frag.append(h('bdi', { dir: 'ltr' }, m[0]));
    last = m.index + m[0].length;
  }
  if (last < str.length) frag.append(document.createTextNode(str.slice(last)));
  return frag;
}

export function resultPanel(ctx) {
  const body = h('div', { class: 'result-body', 'data-result-body': '' });
  const status = h('p', { class: 'result-status', 'data-status': '', 'aria-live': 'polite' }, ctx.s('tool.idle'));
  const downloads = h('div', { class: 'result-downloads', 'data-downloads': '' });
  const el = h('section', { class: 'panel panel-result', 'data-result': '' },
    h('header', { class: 'panel-head' },
      h('h2', { class: 'panel-title' }, ctx.s('tool.result')),
      h('span', { class: 'spinner', 'aria-hidden': 'true' })),
    status, downloads, body);
  let busy = 0;
  // Object URLs for previews and download links stay alive until revoked, so
  // every run would otherwise leak the previous result's memory.
  let urls = [];
  const objectURL = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
  const release = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };

  const api = {
    release,
    el, body, downloads,
    busy(on) { busy += on ? 1 : -1; el.classList.toggle('is-busy', busy > 0); },
    status(text, kind = '') { status.replaceChildren(bidiNode(text)); status.dataset.kind = kind; },
    clear() { release(); body.textContent = ''; downloads.textContent = ''; status.textContent = ctx.s('tool.idle'); status.dataset.kind = ''; },
    text(str) {
      body.textContent = '';
      const pre = h('pre', { class: 'out', 'data-output': '', dir: 'ltr' }, str);
      body.append(pre);
      return pre;
    },
    html(node) { body.textContent = ''; body.append(node); return node; },
    append(node) { body.append(node); return node; },
    pre(node) { body.textContent = ''; body.append(node); return node; },
    file(blob, name) {
      const a = h('a', {
        class: 'btn btn-download', href: objectURL(blob), download: name,
        'data-download': name, 'data-size': String(blob.size), rel: 'noopener',
      }, h('span', { html: icon('download', 18) }), h('span', null, name), h('span', { class: 'dl-size' }, bidiNode(fmtBytes(blob.size))));
      downloads.append(a);
      if (window.__TEST__) {
        const fr = new FileReader();
        fr.onload = () => {
          window.__downloads = window.__downloads || [];
          window.__downloads.push({ filename: name, type: blob.type || '', size: blob.size, b64: String(fr.result).split(',')[1] || '' });
        };
        fr.readAsDataURL(blob);
      }
      return a;
    },
    image(blob, alt = '') {
      const url = objectURL(blob);
      const img = h('img', { class: 'out-image', src: url, alt, 'data-output-image': '' });
      body.append(img);
      return img;
    },
    canvas(w, hgt) {
      const c = h('canvas', { class: 'out-canvas', 'data-output-canvas': '' });
      c.width = w; c.height = hgt;
      body.append(c);
      return c;
    },
    table(rows, headers) {
      const t = h('table', { class: 'out-table', 'data-output': '' },
        headers ? h('thead', null, h('tr', null, headers.map((x) => h('th', null, x)))) : null,
        h('tbody', null, rows.map((r) => h('tr', null, r.map((c) => h('td', null, bidiNode(c)))))));
      body.append(t);
      return t;
    },
    kv(pairs) {
      const dl = h('dl', { class: 'kv', 'data-output': '' },
        pairs.map(([k, v]) => h('div', { class: 'kv-row' }, h('dt', null, k), h('dd', null, bidiNode(v)))));
      body.append(dl);
      return dl;
    },
  };
  return api;
}

/* -------------------------------------------------------------- copy btn */
export function copyButton(getText, ctx) {
  const b = h('button', { type: 'button', class: 'btn btn-ghost btn-sm' },
    h('span', { html: icon('copy', 16) }), h('span', null, ctx.s('tool.copy')));
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(getText());
      b.lastChild.textContent = ctx.s('tool.copied');
      setTimeout(() => { b.lastChild.textContent = ctx.s('tool.copy'); }, 1400);
    } catch { toast(lang === 'ar' ? 'المتصفح منع النسخ' : 'Clipboard blocked by the browser'); }
  });
  return b;
}

/* ------------------------------------------------------------ text tool */
export function mountTextTool(root, ctx, spec) {
  const r = resultPanel(ctx);
  const inputField = textField({
    label: spec.input.label, value: spec.input.value ?? '', placeholder: spec.input.placeholder,
    multiline: spec.input.multiline !== false, rows: spec.input.rows || 8, primary: true,
    dir: spec.input.dir, spellcheck: false, help: spec.input.help,
  });
  const opts = spec.options ? buildOptions(spec.options) : null;
  const runBtn = h('button', { type: 'submit', class: 'btn btn-primary', 'data-run': '', title: ctx.s('tool.shortcut') },
    spec.action || ctx.s('tool.run'));
  const copy = copyButton(() => qs('[data-output]', r.el)?.textContent || '', ctx);
  const share = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'data-share': '' },
    h('span', null, ctx.s('tool.share')));
  // Open a text file into the input (or drop one on it), and save the output
  // as a file named after the tool, with the extension it should have.
  const toolId = root.closest?.('[data-tool]')?.dataset.tool || root.dataset?.tool || 'result';
  const fileInput = h('input', { type: 'file', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true' });
  const openBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'data-open-file': '' },
    h('span', { html: icon('upload', 16) }), h('span', null, ctx.s('tool.openfile')));
  const saveBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'data-save-output': '' },
    h('span', { html: icon('download', 16) }), h('span', null, ctx.s('tool.download')));
  const form = h('form', { class: 'panel panel-input', 'data-form': '', novalidate: true },
    h('div', { class: 'panel-body' }, inputField, opts),
    h('div', { class: 'panel-foot' }, runBtn, spec.live ? null : copy, saveBtn, openBtn, share, fileInput));
  const loadTextFile = async (file) => {
    if (!file) return;
    if (!looksLikeText(file)) { toast(ctx.s('tool.openfile.binary')); return; }
    if (file.size > MAX_TEXT_FILE) { toast(ctx.s('tool.openfile.big')); return; }
    const box = qs('[data-input]', form);
    box.value = await readText(file);
    box.dispatchEvent(new Event('input', { bubbles: true }));
    if (!spec.live) go();
  };
  openBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => { loadTextFile(fileInput.files[0]); fileInput.value = ''; });
  const box = qs('[data-input]', form);
  box.addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
  box.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file) return; // plain text dropped: let the browser insert it
    e.preventDefault();
    loadTextFile(file);
  });
  saveBtn.addEventListener('click', () => {
    const text = qs('[data-output]', r.el)?.textContent || '';
    if (!text.trim()) { toast(ctx.s('tool.download.empty')); return; }
    const ext = outputExtension(toolId, text);
    download(new Blob([text], { type: `${mimeFor(ext)};charset=utf-8` }), outputFileName(toolId, text));
  });
  share.addEventListener('click', async () => {
    const frag = encodeState(qs('[data-input]', form).value, opts ? readOptions(form) : {});
    if (!frag) { toast(ctx.s('tool.share.toolong')); return; }
    const link = `${location.origin}${location.pathname}#${frag}`;
    try { history.replaceState(null, '', `#${frag}`); } catch {}
    try {
      await navigator.clipboard.writeText(link);
      toast(ctx.s('tool.share.done'));
    } catch {
      toast(link.length < 200 ? link : ctx.s('tool.share.inbar'));
    }
  });
  bindRunShortcut(form, () => go());

  let seq = 0;
  async function go() {
    const raw = qs('[data-input]', form).value;
    const o = opts ? readOptions(form) : {};
    const mine = ++seq;
    r.busy(true);
    r.status(ctx.s('tool.working'));
    try {
      const out = await spec.run(raw, o, { ctx, form, result: r });
      // Live tools re-run on every keystroke: a slow earlier run must not
      // overwrite the result of a newer one.
      if (mine !== seq) return;
      r.release();
      r.downloads.textContent = '';
      r.body.textContent = '';
      if (out === undefined || out === null) { r.status(ctx.s('tool.done')); return; }
      if (typeof out === 'string') {
        r.text(out);
        if (!out.trim()) r.status(spec.emptyText || '—');
        else r.status(ctx.s('tool.done'), 'ok');
      } else {
        if (out.text != null) r.text(out.text);
        if (out.node) r.pre(out.node);
        if (out.html != null) r.html(h('div', { class: 'out-html', html: out.html }));
        if (out.note) r.status(out.note, out.ok === false ? 'warn' : 'ok');
        else r.status(ctx.s('tool.done'), 'ok');
        for (const d of out.downloads || []) r.file(d.blob, d.name);
        if (out.kv) r.kv(out.kv);
        if (out.table) r.table(out.table.rows, out.table.headers);
        if (out.after) out.after(r);
      }
    } catch (err) {
      if (mine !== seq) return;
      r.body.textContent = '';
      r.downloads.textContent = '';
      r.status(`${ctx.s('tool.error')}: ${err && err.message ? err.message : err}`, 'error');
    } finally {
      r.busy(false);
    }
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  if (spec.live) {
    let t;
    qs('[data-input]', form).addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(go, 160);
    });
    if (opts) opts.addEventListener('input', () => { clearTimeout(t); t = setTimeout(go, 60); });
  }
  root.append(h('div', { class: 'tool-grid' }, form, r.el));
  // A shared link (#s=...) reopens the tool with the same input and options
  // and runs it, so the person who opens it sees the same result.
  const shared = decodeState(location.hash);
  if (shared) {
    qs('[data-input]', form).value = shared.input;
    if (opts) applyOptions(form, shared.options);
    go();
  } else if (spec.live) go();
  return { form, result: r, go };
}

/* ------------------------------------------------------------ file tool */
export function mountFileTool(root, ctx, spec) {
  const r = resultPanel(ctx);
  const dz = dropzone({ accept: spec.accept, multiple: spec.multiple, label: spec.dropLabel, hint: spec.dropHint, onChange: spec.onChange });
  const opts = spec.options ? buildOptions(spec.options) : null;
  const runBtn = h('button', { type: 'submit', class: 'btn btn-primary', 'data-run': '', title: ctx.s('tool.shortcut') }, spec.action || ctx.s('tool.run'));
  const form = h('form', { class: 'panel panel-input', 'data-form': '', novalidate: true },
    h('div', { class: 'panel-body' }, dz.el, opts),
    h('div', { class: 'panel-foot' }, runBtn));

  let running = false;
  async function go() {
    const files = dz.files();
    if (!files.length) { r.status(spec.noFile || (lang === 'ar' ? 'اختر ملفاً أولاً' : 'Choose a file first'), 'warn'); return; }
    // A second press while a big file is still being processed would start a
    // parallel run whose output gets mixed into the first one's.
    if (running) return;
    running = true;
    runBtn.disabled = true;
    const o = opts ? readOptions(form) : {};
    r.busy(true);
    r.status(ctx.s('tool.working'));
    r.release();
    r.body.textContent = '';
    r.downloads.textContent = '';
    try {
      const out = await spec.run(files, o, { ctx, result: r });
      for (const d of (out && out.downloads) || []) r.file(d.blob, d.name);
      if (out && out.text != null) r.text(out.text);
      if (out && out.kv) r.kv(out.kv);
      if (out && out.table) r.table(out.table.rows, out.table.headers);
      if (out && out.image) r.image(out.image.blob, out.image.alt || '');
      if (out && out.node) r.pre(out.node);
      if (out && out.after) out.after(r);
      r.status((out && out.note) || ctx.s('tool.done'), out && out.ok === false ? 'warn' : 'ok');
    } catch (err) {
      r.body.textContent = '';
      r.status(`${ctx.s('tool.error')}: ${err && err.message ? err.message : err}`, 'error');
    } finally {
      running = false;
      runBtn.disabled = false;
      r.busy(false);
    }
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  bindRunShortcut(form, () => go());
  root.append(h('div', { class: 'tool-grid' }, form, r.el));
  return { form, result: r, drop: dz, go };
}

/* ----------------------------------------------------------- image tool */
export function mountImageTool(root, ctx, spec) {
  return mountFileTool(root, ctx, {
    ...spec,
    accept: spec.accept || 'image/*',
    multiple: !!spec.multiple,
    async run(files, o, env) {
      const imgs = [];
      for (const f of files) imgs.push({ file: f, img: await fileToImage(f) });
      return spec.run(imgs, o, env);
    },
  });
}

export function canvasToBlob(canvas, type = 'image/png', quality) {
  return new Promise((res) => canvas.toBlob((b) => res(b), type, quality));
}
export function makeCanvas(w, h) {
  const c = D.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}
export function downloadName(base, ext) {
  const clean = String(base).replace(/\.[^.]+$/, '').replace(/[^\w\u0600-\u06FF.-]+/g, '-').slice(0, 60) || 'file';
  return `${clean}.${ext}`;
}
