#!/usr/bin/env node
/* check-imports.mjs — load every live tool's module in Node and check that it
 * exports the tool. Catches broken imports, typos in export names and errors
 * at module load, in a second, without a browser. Not a test of the tools'
 * behaviour: that is what `npm test` does in headless Chrome.
 *
 *   node scripts/check-imports.mjs
 */
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// The shared kit reads the page language at load time; that is all it needs.
globalThis.document = { documentElement: { lang: 'en' } };
globalThis.window = globalThis;

const { tools } = await import(pathToFileURL(join(ROOT, 'data/registry.mjs')).href);
const modules = new Map();
const problems = [];
for (const t of tools) {
  if (!modules.has(t.impl)) {
    try {
      modules.set(t.impl, await import(pathToFileURL(join(ROOT, t.impl)).href));
    } catch (err) {
      modules.set(t.impl, { __error: err });
    }
  }
  const mod = modules.get(t.impl);
  if (mod.__error) { problems.push(`${t.id}: ${t.impl} failed to load: ${String(mod.__error).slice(0, 200)}`); continue; }
  const tool = mod.tools ? mod.tools[t.id] : mod.default;
  if (!tool || typeof tool.mount !== 'function') problems.push(`${t.id}: ${t.impl} does not export a tool with mount()`);
}
console.log(`${tools.length} tools in ${modules.size} modules: ${problems.length ? `${problems.length} problem(s)` : 'all load'}`);
for (const p of problems.slice(0, 50)) console.log(` - ${p}`);
if (problems.length) process.exitCode = 1;
