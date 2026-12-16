#!/usr/bin/env node
/* verify.mjs — the static half of the proof.
 *
 * The specs prove that each tool works in a browser. This proves that nothing
 * is published without its other parts: an implementation file, a catalogue
 * row with both languages, a spec, and a screenshot from the last run. It also
 * refuses duplicate ids and catalogue rows with missing Arabic text.
 *
 *   node scripts/verify.mjs
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { allTools, tools, duplicateIds } from '../data/registry.mjs';
import { categories } from '../data/categories.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const note = (m) => problems.push(m);

if (duplicateIds.length) note(`duplicate catalogue ids: ${duplicateIds.join(', ')}`);

const catIds = new Set(categories.map((c) => c.id));

/* ---- catalogue rows ---------------------------------------------------- */
for (const t of allTools) {
  if (!catIds.has(t.category)) note(`${t.id}: unknown category ${t.category}`);
  for (const lang of ['en', 'ar']) {
    if (!t.title[lang]) note(`${t.id}: missing ${lang} title`);
    if (!t.description[lang]) note(`${t.id}: missing ${lang} description`);
    if (!t.keywords[lang]) note(`${t.id}: missing ${lang} keywords`);
  }
  if (!existsSync(join(ROOT, t.impl))) note(`${t.id}: implementation ${t.impl} does not exist`);
}

/* ---- specs ------------------------------------------------------------- */
const specDir = join(ROOT, 'tests/specs');
const specIds = new Set();
for (const f of (await readdir(specDir)).filter((x) => x.endsWith('.mjs'))) {
  let mod;
  try {
    mod = await import(pathToFileURL(join(specDir, f)).href);
  } catch (err) {
    if (err && err.code === 'ERR_MODULE_NOT_FOUND') {
      console.error(`verify: ${f} needs the dev dependencies. Run \`npm install\` first.\n  ${err.message}`);
      process.exit(2);
    }
    throw err;
  }
  for (const s of mod.default || mod.specs || []) {
    if (!s || !s.id) { note(`${f}: a spec has no id`); continue; }
    if (specIds.has(s.id)) note(`spec for ${s.id} is defined twice`);
    specIds.add(s.id);
  }
}
for (const t of tools) {
  if (!specIds.has(t.id)) note(`${t.id}: live but has no spec`);
}
for (const id of specIds) {
  if (!tools.some((t) => t.id === id)) note(`spec for ${id} has no live catalogue row`);
}

/* ---- screenshots ------------------------------------------------------- */
const shotDir = join(ROOT, 'screenshots');
const shots = new Set(existsSync(shotDir) ? await readdir(shotDir) : []);
let missingShots = 0;
for (const t of tools) {
  if (!shots.has(`${t.id}.png`)) { missingShots++; note(`${t.id}: no screenshot`); }
}

/* ---- last run ---------------------------------------------------------- */
let lastRun = null;
try {
  lastRun = JSON.parse(await readFile(join(ROOT, 'tests/last-run.json'), 'utf8'));
} catch { /* not run yet */ }
if (lastRun) {
  const failed = (lastRun.results || []).filter((r) => r && !r.ok);
  for (const f of failed) note(`last run failed: ${f.id}`);
}

/* ---- report ------------------------------------------------------------ */
const byCat = categories.map((c) => `${c.id}=${tools.filter((t) => t.category === c.id).length}`);
console.log(`live tools: ${tools.length}   catalogue rows: ${allTools.length}   specs: ${specIds.size}   screenshots: ${shots.size}`);
console.log(`by category: ${byCat.join(' ')}`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 60)) console.log(` - ${p}`);
  if (problems.length > 60) console.log(` ... and ${problems.length - 60} more`);
  process.exitCode = 1;
} else {
  console.log('\nAll checks passed: every live tool has an implementation, a bilingual catalogue row, a spec and a screenshot.');
}
