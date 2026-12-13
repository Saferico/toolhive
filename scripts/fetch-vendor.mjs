#!/usr/bin/env node
/* fetch-vendor.mjs — download the sketchplan engine runtime (Pyodide + wheels).
   The files are pinned and checksum-free by design; run this once after cloning.
   Usage: node scripts/fetch-vendor.mjs */
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const PY = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full';
const PYPI = 'https://files.pythonhosted.org/packages';
const FILES = [
  [`${PY}/pyodide.js`, 'assets/vendor/pyodide/pyodide.js'],
  [`${PY}/pyodide.asm.js`, 'assets/vendor/pyodide/pyodide.asm.js'],
  [`${PY}/pyodide.asm.wasm`, 'assets/vendor/pyodide/pyodide.asm.wasm'],
  [`${PY}/python_stdlib.zip`, 'assets/vendor/pyodide/python_stdlib.zip'],
  [`${PY}/pyodide-lock.json`, 'assets/vendor/pyodide/pyodide-lock.json'],
  [`${PY}/micropip-0.6.0-py3-none-any.whl`, 'assets/vendor/pyodide/micropip-0.6.0-py3-none-any.whl'],
  [`${PY}/packaging-23.2-py3-none-any.whl`, 'assets/vendor/pyodide/packaging-23.2-py3-none-any.whl'],
  [`${PY}/numpy-1.26.4-cp312-cp312-pyodide_2024_0_wasm32.whl`, 'assets/vendor/pyodide/numpy-1.26.4-cp312-cp312-pyodide_2024_0_wasm32.whl'],
  [`${PY}/opencv_python-4.9.0.80-cp312-cp312-pyodide_2024_0_wasm32.whl`, 'assets/vendor/pyodide/opencv_python-4.9.0.80-cp312-cp312-pyodide_2024_0_wasm32.whl'],
  [`${PYPI}/fb/d7/9f420747a1edf562cabff228f8d1f7a16530ad021ea6f84c775ca15dec9b/ezdxf-1.4.5-py3-none-any.whl`, 'assets/vendor/pyodide/wheels/ezdxf-1.4.5-py3-none-any.whl'],
  [`${PYPI}/38/bb/d215ee7c73b61497b28a5503f9f53523f294fcc936762b7caf90e0c1c2b5/pyparsing-3.3.3-py3-none-any.whl`, 'assets/vendor/pyodide/wheels/pyparsing-3.3.3-py3-none-any.whl'],
  [`${PYPI}/49/d3/b8441a820a491ddfc024b0b0cf0393375b75ea13866d9c66727e54c2fc80/typing_extensions-4.16.0-py3-none-any.whl`, 'assets/vendor/pyodide/wheels/typing_extensions-4.16.0-py3-none-any.whl'],
  [`${PYPI}/43/ef/3575cacafe63d7d78b639e815bb3637cd0a66c6365efc5aed636a92cdb12/fonttools-4.69.1-py3-none-any.whl`, 'assets/vendor/pyodide/wheels/fonttools-4.69.1-py3-none-any.whl'],
];

let total = 0;
for (const [url, rel] of FILES) {
  const dest = join(ROOT, rel);
  await mkdir(dirname(dest), { recursive: true });
  try {
    const s = await stat(dest);
    if (s.size > 1000) { console.log(`skip  ${rel} (${s.size} bytes)`); total += s.size; continue; }
  } catch { /* not there yet */ }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1000) throw new Error(`too small, probably an error page: ${url}`);
  await writeFile(dest, buf);
  total += buf.length;
  console.log(`get   ${rel} (${buf.length} bytes)`);
}
console.log(`\nvendor ready: ${(total / 1048576).toFixed(1)} MB in assets/vendor/pyodide`);
