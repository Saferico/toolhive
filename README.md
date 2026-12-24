# Toolhive

Free browser tools. Every tool runs inside the visitor's browser tab: nothing is
uploaded, there is no server doing the work, no account and no tracking. The site
is plain static files, so it can be hosted for free and works offline after the
first visit.

1,000 tools across 12 categories, each one with a real implementation, an automated
spec that drives the page in headless Chrome, and a screenshot of the result.

The name in `data/brand.config.mjs` (`Toolhive`) is a placeholder. Change that one
line, rebuild, and every page, title, manifest and footer follows.

What visitors get beyond the tools themselves:

- **Search that forgives typos**, in English and Arabic: "jsno formater" still
  finds the JSON formatter, and Arabic letter forms and diacritics fold together.
- **Your tools**: a star on every tool page saves it, and the home page shows
  saved and recently used tools first. Both lists stay in the browser.
- **Share links**: "Copy link" on a text tool makes a link that reopens it with
  the same input and options and runs it. The state rides in the `#` part of the
  URL, which browsers never send to a server.
- **Ctrl+Enter** (Cmd+Enter on a Mac) runs any tool from its form.
- **Files in and out of text tools**: "Open file" (or dropping a file on the box)
  loads a text file, and "Download" saves the result with the right extension
  (a JSON-to-CSV result is saved as `.csv`). Binary files and files over 10 MB
  are refused with a message.
- **Category filters forgive typos**, like the main search.
- **Search-engine ready**: every tool page carries structured data (a free web
  app with breadcrumbs), the home page offers a site search box to Google, and
  the sitemap pairs each English page with its Arabic twin.

## What is in here

| Path | What it is |
| --- | --- |
| `data/brand.config.mjs` | Product name, domain, tagline, category colours. The only place branding lives. |
| `data/catalogue-part*.mjs` | The catalogue as data: one row per tool (id, category, input type, title, description, keywords in both languages, implementation module), split into files only to keep each one readable. |
| `data/registry.mjs` | Turns catalogue rows into tool objects and filters them by `data/live.json`. |
| `data/live.json` | Ids whose automated check passed. Written by `tests/run.mjs`. The build publishes exactly these. |
| `data/i18n.mjs` | Site chrome strings in English and Arabic, plus the language list. |
| `data/categories.mjs` | Categories, order and blurbs. |
| `tools/` | Tool implementations. One module can export several tools (a family). |
| `assets/js/kit.js` | The shared UI kit: form fields, drop zone, result panel, downloads, canvas helpers. |
| `assets/js/boot-tool.js` | Loads the module for the tool on the page and mounts it. |
| `assets/js/app.js` | Site shell: theme, nav, search, service worker registration. |
| `assets/css/site.css` | The whole stylesheet. Logical properties, so RTL works. |
| `assets/vendor/` | Vendored libraries (pdf-lib, pdf.js, fflate, marked, qrcode). Local files, no CDN. |
| `scripts/build.mjs` | Generates every page, the search index, sitemap, manifest and service worker. |
| `scripts/serve.mjs` | Static server for local preview. |
| `tests/` | Fixtures, specs and the headless-Chrome runner that proves each tool. |
| `screenshots/` | One screenshot per tool, taken after the result is on screen. |

## Run it

Requires Node 18 or newer. No build tooling, no bundler.

```bash
npm install        # only for the test runner (puppeteer-core, pdf-lib, fflate)
npm start          # serves the site at http://127.0.0.1:4173
```

`npm start` serves the files that are already in the repo. To regenerate the pages
after changing the catalogue or the branding:

```bash
npm run build
```

Publishing: see `PUBLISH.md`. Any static host works; the build writes plain
`index.html` files, not a single-page app.

## Add a tool

Two edits, then a rebuild.

1. **Implementation.** Create a module under `tools/`, for example
   `tools/text/slug.mjs`:

   ```js
   import { mountTextTool } from '../../assets/js/kit.js';

   export const tools = {
     'slug-maker': {
       strings: {
         label: { en: 'Your text', ar: 'نصك' },
         done: { en: 'Slug ready', ar: 'الـ slug جاهز' },
       },
       mount(root, ctx) {
         return mountTextTool(root, ctx, {
           input: { label: ctx.s('label'), rows: 4 },
           run: (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
         });
       },
     },
   };
   ```

   `mountTextTool` gives you the form, the run button, the result panel, the copy
   button and the download plumbing. `mountFileTool` does the same for file input,
   `mountImageTool` for images. `ctx.s('key')` returns the string in the page's
   language.

2. **Catalogue row.** Add one line to any `data/catalogue-part*.mjs` (they are all imported by `data/registry.mjs`):

   ```js
   ['slug-maker', 'text', 'text', 'Slug maker | مولّد الـ slug', 'Turn a title into a URL slug. | حوّل العنوان إلى slug صالح للروابط.', 'slug, url slug | slug, رابط', 'tools/text/slug.mjs'],
   ```

   The seventh field is the module. Omit it when the module is `tools/<id>.mjs`.

3. **Prove it.** Add a check to a file in `tests/specs/`, run `npm test`, and the
   tool's id lands in `data/live.json` once it passes. Run `npm run build` and it
   is published in both languages with its own URL, search entry and sitemap line.

Nothing else needs touching: pages, breadcrumbs, related tools, search index,
service-worker cache list and sitemap are all generated from the catalogue.

## Tests

```bash
npm run fixtures   # once: builds sample PDFs, photos, CSV/JSON in tests/fixtures
npm test           # runs every spec, writes data/live.json, screenshots/
npm run test:unit  # fast checks with no browser: search ranking, saved tools, share links, file names, SEO output
npm run check:imports  # every tool module loads and exports its tool
```

GitHub Actions runs the build, `check:imports` and `test:unit` on every push to
`main` and on pull requests (`.github/workflows/checks.yml`).

Each check opens the real page in headless Chrome, uploads a real file or types
real text, presses the real button, then asserts on what the page produced:

- PDFs are re-opened with pdf-lib in Node: page counts, rotation, crop boxes,
  metadata, form fields, extracted text.
- Images are parsed from their bytes: PNG/JPEG headers, dimensions, format.
- Zips are unpacked with fflate and each entry checked.

Screenshots are written to `screenshots/` after the result is on screen, so a tool
that renders but does not compute is visible immediately.

`npm test` needs a Chrome or Chromium binary. Set `CHROME_PATH` if it is not at
`/usr/bin/google-chrome`.

Two more checks stand outside the per-tool suite:

```bash
node scripts/verify.mjs  # every live tool has an impl, a bilingual row, a spec and a screenshot
node tests/ar-check.mjs  # a sample of tools run on their Arabic pages; fails on any English label
```

`scripts/verify.mjs` is the static half of the proof: it refuses a tool that is
published without its implementation file, its Arabic title and description, its
spec, or the screenshot from the last run, and it refuses duplicate ids.
`tests/ar-check.mjs` drives a sample of pages in Arabic and fails if a visible
label comes back as an English word or a raw key.

While adding tools in batches, `sh scripts/test-part.sh catalogue-part20.mjs`
runs only the specs for the ids in one catalogue file. `tests/run.mjs` also takes
`--only=id,id`, `--filter=prefix`, `--no-shots`, `--no-build` and `--parallel=N`
(more pages at once, same checks).

```bash
node tests/offline.mjs   # cut the network, then open and run tools the browser never visited
node tests/gecko.mjs     # the same pages in Firefox: home, Arabic search, tools, dark theme
```

`tests/offline.mjs` loads the home page once so the service worker installs, waits
for the precache to fill, switches the network off, then opens tool pages the
browser has never visited and runs one of them for real. It fails if the precache
is short, if the worker is not controlling the page, or if the Arabic home page
does not load.

`tests/gecko.mjs` needs Playwright's Firefox (`npx playwright install firefox`). It
exists because Safari cannot run on a Linux machine, so a second, unrelated engine
is the cross-browser check.

## Browsers

Tested in Chrome/Chromium (the whole suite) and Firefox (the check above). Safari
has not been run against this site: it needs macOS, and the WebKit build that can
run on Linux needs system libraries (GTK 4, libjxl 0.8, libavif 13) that Ubuntu
22.04 does not ship, so it could not be installed here. Everything the site uses is
supported in Safari 16.4 and later: `color-mix()`, `structuredClone`,
`Array.prototype.at`, `dialog`, and `backdrop-filter` (with the `-webkit-` prefix
included). The site is plain static files with no framework, so a Safari pass is
still owed before the site is advertised as tested there.

## Privacy, in one paragraph

Files are read with the browser's `File` API and processed in the page. There is no
upload, no fetch of your data, no cookie, no analytics and no third-party script.
The only network requests the site makes are for its own files. The service worker
caches them, so the tools keep working offline.

## Licence

MIT. See `LICENSE`. Vendored libraries keep their own licences (all MIT or
Apache-2.0); see `assets/vendor/README.md`.

## The sketchplan engine runtime

The floor-plan tool runs a real Python engine in the browser through Pyodide. Its runtime is 77 MB of pinned binaries (about 21.5 MB compressed over the wire). Those binaries are **not** committed here, because of their size: run `node scripts/fetch-vendor.mjs` once after cloning to download them into `assets/vendor/pyodide/`. The script fetches Pyodide 0.26.4 plus the numpy, OpenCV, ezdxf, pyparsing, typing_extensions and fonttools wheels at the pinned versions, and skips any file already present. Until you run it, every page works except the floor-plan tool, which is the only one that loads the engine.

## Fresh clone

The generated pages, the search index, `sw.js` and `data/live.json` are committed, so a clone serves the site immediately with `npm start`, no build step. Two things are generated instead of committed:

| Not committed | Restore it with |
| --- | --- |
| `assets/vendor/pyodide/` (77 MB engine runtime) | `node scripts/fetch-vendor.mjs` |
| `screenshots/` (one per tool, taken after the result renders) | `npm test` |

```bash
npm install                     # puppeteer-core, pdf-lib, fflate, pdfjs-dist — needed for the tests only
node scripts/fetch-vendor.mjs   # the Pyodide runtime for the floor-plan tool
npm test                        # drives every tool page in headless Chrome, writes screenshots/ and data/live.json
npm start                       # serves the committed pages at http://127.0.0.1:4173
npm run build                   # regenerates the pages after a catalogue or branding change
```
