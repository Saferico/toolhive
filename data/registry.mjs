/* registry.mjs — the catalogue as data, plus which tools are verified.
 *
 * data/catalogue-part1.mjs ... hold the rows. data/live.json holds the ids whose
 * automated check passed. `tools` is what the site publishes; `allTools` is the
 * full catalogue including anything not verified yet.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOGUE_RAW as PART1 } from './catalogue-part1.mjs';
import { CATALOGUE_RAW as PART2 } from './catalogue-part2.mjs';
import { CATALOGUE_RAW as PART3 } from './catalogue-part3.mjs';
import { CATALOGUE_RAW as PART4 } from './catalogue-part4.mjs';
import { CATALOGUE_RAW as PART5 } from './catalogue-part5.mjs';
import { CATALOGUE_RAW as PART6 } from './catalogue-part6.mjs';
import { CATALOGUE_RAW as PART7 } from './catalogue-part7.mjs';
import { CATALOGUE_RAW as PART8 } from './catalogue-part8.mjs';
import { CATALOGUE_RAW as PART9 } from './catalogue-part9.mjs';
import { CATALOGUE_RAW as PART9B } from './catalogue-part9b.mjs';
import { CATALOGUE_RAW as PART10 } from './catalogue-part10.mjs';
import { CATALOGUE_RAW as PART11 } from './catalogue-part11.mjs';
import { CATALOGUE_RAW as PART12 } from './catalogue-part12.mjs';
import { CATALOGUE_RAW as PART13 } from './catalogue-part13.mjs';
import { CATALOGUE_RAW as PART14 } from './catalogue-part14.mjs';
import { CATALOGUE_RAW as PART15 } from './catalogue-part15.mjs';
import { CATALOGUE_RAW as PART16 } from './catalogue-part16.mjs';
import { CATALOGUE_RAW as PART17 } from './catalogue-part17.mjs';
import { CATALOGUE_RAW as PART18 } from './catalogue-part18.mjs';
import { CATALOGUE_RAW as PART19 } from './catalogue-part19.mjs';
import { CATALOGUE_RAW as PART20 } from './catalogue-part20.mjs';
import { CATALOGUE_RAW as PART21 } from './catalogue-part21.mjs';
import { CATALOGUE_RAW as PART22 } from './catalogue-part22.mjs';
import { CATALOGUE_RAW as PART23 } from './catalogue-part23.mjs';
import { CATALOGUE_RAW as PART24 } from './catalogue-part24.mjs';
import { CATALOGUE_RAW as PART25 } from './catalogue-part25.mjs';
import { CATALOGUE_RAW as PART26 } from './catalogue-part26.mjs';
import { CATALOGUE_RAW as PART27 } from './catalogue-part27.mjs';
import { CATALOGUE_RAW as PART28 } from './catalogue-part28.mjs';
import { CATALOGUE_RAW as PART29 } from './catalogue-part29.mjs';
import { CATALOGUE_RAW as PART30 } from './catalogue-part30.mjs';
import { CATALOGUE_RAW as PART31 } from './catalogue-part31.mjs';
import { CATALOGUE_RAW as PART32 } from './catalogue-part32.mjs';
import { CATALOGUE_RAW as PART33 } from './catalogue-part33.mjs';
import { CATALOGUE_RAW as PART34 } from './catalogue-part34.mjs';
import { CATALOGUE_RAW as PART35 } from './catalogue-part35.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

export const allTools = [...PART1, ...PART2, ...PART3, ...PART4, ...PART5, ...PART6, ...PART7, ...PART8, ...PART9, ...PART9B, ...PART10, ...PART11, ...PART12, ...PART13, ...PART14, ...PART15, ...PART16, ...PART17, ...PART18, ...PART19, ...PART20, ...PART21, ...PART22, ...PART23, ...PART24, ...PART25, ...PART26, ...PART27, ...PART28, ...PART29, ...PART30, ...PART31, ...PART32, ...PART33, ...PART34, ...PART35].map(([id, category, input, title, description, keywords, impl]) => {
  const [te, ta] = title.split('|').map((s) => s.trim());
  const [de, da] = description.split('|').map((s) => s.trim());
  const [ke, ka] = keywords.split('|').map((s) => s.trim());
  return {
    id, slug: id, category, input: input || 'none',
    impl: '/' + String(impl || `tools/${id}.mjs`).replace(/^\/+/, ''),
    title: { en: te, ar: ta },
    description: { en: de, ar: da },
    keywords: { en: ke, ar: ka },
  };
});

const livePath = join(HERE, 'live.json');
const liveIds = existsSync(livePath) ? new Set(JSON.parse(readFileSync(livePath, 'utf8'))) : null;

export const tools = liveIds ? allTools.filter((x) => liveIds.has(x.id)) : allTools;

export function meta(id) {
  return allTools.find((x) => x.id === id) || {};
}

export const duplicateIds = (() => {
  const seen = new Set(), dupes = [];
  for (const x of allTools) { if (seen.has(x.id)) dupes.push(x.id); seen.add(x.id); }
  return dupes;
})();
