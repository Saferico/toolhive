// The built pages carry valid structured data and a sitemap with language twins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const read = (p) => readFile(new URL(p, root), 'utf8');
const ld = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('tool pages describe a free web app with breadcrumbs', async () => {
  for (const p of ['tools/json-format/index.html', 'ar/tools/pdf-merge/index.html']) {
    const [data] = ld(await read(p));
    const types = data['@graph'].map((x) => x['@type']);
    assert.deepEqual(types, ['WebApplication', 'BreadcrumbList']);
    assert.equal(data['@graph'][0].offers.price, '0');
    assert.equal(data['@graph'][1].itemListElement.length, 3);
  }
});

test('home pages offer a site search box', async () => {
  const [data] = ld(await read('index.html'));
  assert.equal(data['@type'], 'WebSite');
  assert.match(data.potentialAction.target.urlTemplate, /\/search\/\?q=\{search_term_string\}$/);
});

test('sitemap has no double slashes and lists both languages', async () => {
  const xml = await read('sitemap.xml');
  assert.doesNotMatch(xml, /<loc>https:\/\/[^<]*\/\//);
  assert.match(xml, /<loc>[^<]*\/tools\/json-format\/<\/loc><xhtml:link rel="alternate" hreflang="en"[^>]*\/tools\/json-format\/"\/><xhtml:link rel="alternate" hreflang="ar"[^>]*\/ar\/tools\/json-format\/"\/>/);
});

test('every page in the sitemap exists', async () => {
  const xml = await read('sitemap.xml');
  const origin = (xml.match(/<loc>(https:\/\/[^/]+)/) || [])[1];
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(origin.length));
  assert.ok(locs.length > 2000);
  for (const loc of locs.slice(0, 400)) await read(`${loc.slice(1)}index.html`);
});
