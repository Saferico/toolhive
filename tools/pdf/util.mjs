/* tools/pdf/util.mjs — shared PDF helpers. */
import { PDFDocument } from '../../assets/vendor/pdf-lib.esm.js';

export const PAGE_SIZES = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  a3: [841.89, 1190.55],
  a5: [419.53, 595.28],
};

export async function loadPdf(bytes) {
  return PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
}

/** "1-3,5,8-" -> [0,1,2,4,7,...] (0-based, in the order written). */
export function parseRanges(input, count) {
  const out = [];
  const parts = String(input || '').split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) throw new Error('page list is empty');
  for (const part of parts) {
    const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw new Error(`cannot read page range "${part}"`);
    const a = parseInt(m[1], 10);
    const b = m[2] ? parseInt(m[2], 10) : a;
    if (a < 1 || b < 1) throw new Error('pages start at 1');
    const from = Math.min(a, b), to = Math.max(a, b);
    for (let i = from; i <= to; i++) {
      if (i > count) throw new Error(`page ${i} is past the last page (${count})`);
      out.push(i - 1);
    }
  }
  return out;
}

export function pageListOrAll(input, count) {
  return String(input || '').trim() ? parseRanges(input, count) : Array.from({ length: count }, (_, i) => i);
}

export function baseName(name) {
  return String(name || 'document').replace(/\.[^.]+$/, '').replace(/[^\w\u0600-\u06FF.-]+/g, '-').slice(0, 50) || 'document';
}

export function pdfBytes(doc) {
  return doc.save({ useObjectStreams: true });
}

export function pageSizeLabel(w, h) {
  const near = (a, b) => Math.abs(a - b) < 2;
  for (const [name, [pw, ph]] of Object.entries(PAGE_SIZES)) {
    if ((near(w, pw) && near(h, ph)) || (near(w, ph) && near(h, pw))) return name.toUpperCase();
  }
  return `${Math.round(w)} × ${Math.round(h)} pt`;
}
