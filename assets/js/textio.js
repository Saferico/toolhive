/* textio.js — getting text into a text tool from a file, and the result back
   out as a file with a sensible name. No DOM, so it can be tested in Node. */

export const MAX_TEXT_FILE = 10 * 1024 * 1024; // a textarea gets slow past this

const BY_NAME = [
  [/(^|-)ndjson$|(^|-)jsonl$/, 'jsonl'],
  [/(^|-)json$|json-ld|(^|-)schema$/, 'json'],
  [/(^|-)csv$/, 'csv'],
  [/(^|-)tsv$/, 'tsv'],
  [/(^|-)xml$|(^|-)rss$|sitemap/, 'xml'],
  [/(^|-)ya?ml$/, 'yaml'],
  [/(^|-)toml$/, 'toml'],
  [/(^|-)ini$/, 'ini'],
  [/(^|-)env$/, 'env'],
  [/(^|-)html?$|html-table|html-list/, 'html'],
  [/markdown|(^|-)md$/, 'md'],
  [/(^|-)sql$|sql-/, 'sql'],
  [/(^|-)css$|css-/, 'css'],
  [/(^|-)svg$/, 'svg'],
  [/typescript/, 'ts'],
  [/go-struct/, 'go'],
  [/rust-struct/, 'rs'],
  [/python/, 'py'],
  [/php-array/, 'php'],
  [/(^|-)srt$/, 'srt'],
];

function sniff(text) {
  const t = String(text || '').trimStart();
  if (/^<\?xml/i.test(t)) return /<svg[\s>]/i.test(t.slice(0, 400)) ? 'svg' : 'xml';
  if (/^<svg[\s>]/i.test(t)) return 'svg';
  if (/^(<!doctype html|<html[\s>])/i.test(t)) return 'html';
  if (/^[[{]/.test(t)) {
    try { JSON.parse(t); return 'json'; } catch { /* not JSON */ }
  }
  return null;
}

/* The extension for a tool's output: what a converter converts *to* first
   ("json-to-csv" gives csv), then what the text plainly is, then the tool's
   own name, then plain text. */
export function outputExtension(toolId, text) {
  const id = String(toolId || '').toLowerCase();
  const target = id.includes('-to-') ? id.slice(id.lastIndexOf('-to-') + 4) : '';
  if (target) for (const [re, ext] of BY_NAME) if (re.test(target)) return ext;
  const sniffed = sniff(text);
  if (sniffed) return sniffed;
  if (!target) {
    for (const [re, ext] of BY_NAME) if (re.test(id)) return ext;
    // "json-format", "csv-sort": the format named at the start of the id.
    const TOKENS = { json: 'json', jsonl: 'jsonl', ndjson: 'jsonl', csv: 'csv', tsv: 'tsv', xml: 'xml', yaml: 'yaml', yml: 'yaml',
      toml: 'toml', ini: 'ini', env: 'env', html: 'html', markdown: 'md', md: 'md', sql: 'sql', css: 'css', svg: 'svg' };
    for (const token of id.split('-')) if (TOKENS[token]) return TOKENS[token];
  }
  return 'txt';
}

export function outputFileName(toolId, text) {
  const base = String(toolId || 'result').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'result';
  return `${base}.${outputExtension(toolId, text)}`;
}

export function mimeFor(ext) {
  return {
    json: 'application/json', jsonl: 'application/x-ndjson', csv: 'text/csv', tsv: 'text/tab-separated-values',
    xml: 'application/xml', svg: 'image/svg+xml', html: 'text/html', md: 'text/markdown', yaml: 'application/yaml',
    css: 'text/css', sql: 'application/sql',
  }[ext] || 'text/plain';
}

/* Is this file something a text tool can read? Binary files (images, PDFs,
   archives) are refused instead of filling the box with garbage. */
export function looksLikeText(file) {
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  if (type.startsWith('text/')) return true;
  if (/(json|xml|yaml|toml|csv|javascript|sql|x-sh|svg)/.test(type)) return true;
  if (!type || type === 'application/octet-stream') {
    return /\.(txt|md|markdown|csv|tsv|json|jsonl|ndjson|xml|ya?ml|toml|ini|env|log|html?|css|js|mjs|ts|sql|srt|vtt|svg|py|go|rs|php|rb|java|c|h|cpp|sh)$/.test(name);
  }
  return false;
}
