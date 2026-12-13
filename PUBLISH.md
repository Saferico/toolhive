# Publishing

The site is static files. Anything that serves a directory works.

## GitHub Pages

1. Push the repository to GitHub.
2. Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. Wait for the first deployment, then open `https://<user>.github.io/<repo>/`.

If the site lives under a sub-path (`/<repo>/`) rather than the domain root, set
that path in `data/brand.config.mjs` (`domain`) and, in `scripts/build.mjs`,
`ORIGIN`. The pages use root-absolute links (`/tools/...`), which is correct for a
custom domain or a `user.github.io` repository. For a project page under a
sub-path, either use a custom domain (recommended) or serve from a `CNAME` root.

## Any other static host

Netlify, Cloudflare Pages, S3, nginx: point it at the repository root, no build
command needed if you commit the generated pages. If you prefer to build on the
host, set the build command to `npm run build` (no install step is needed for the
build itself; `npm install` is only for the tests).

## After a rename

1. Edit `name`, `domain`, `tagline` and `contact` in `data/brand.config.mjs`.
2. `npm run build`
3. Commit. Titles, meta tags, manifest, footer and the search index all follow.

## Cache

`sw.js` is regenerated on every build with a new cache name, so returning visitors
get the new files on the next load. The old cache is deleted on activation.

## Server requirements: .wasm and .whl content types

The floor-plan tool (sketchplan) ships Pyodide locally: about 77 MB of `.wasm`, `.whl` and `.zip` files under `assets/vendor/pyodide/`. The browser refuses to instantiate the WebAssembly runtime unless `pyodide.asm.wasm` is served as `application/wasm`.

- GitHub Pages serves `.wasm` as `application/wasm` with `.nojekyll` present, which is why `.nojekyll` is committed. Do not delete it: without it Jekyll processes the tree and can serve the runtime with the wrong type.
- Any other static host must map `.wasm` to `application/wasm`, `.whl` and `.zip` to `application/octet-stream`, and must compress `.wasm`, `.whl` and `.zip` (gzip or brotli). Compressed, the first visit downloads about 21.5 MB; uncompressed it is 77 MB.
- The page prints the number of bytes it actually downloaded, so the real figure can be checked on the live host rather than trusted from this file.
- Known difference, recorded so nobody reads it as nondeterminism: the wasm OpenCV build traces the same photo to the same room, wall and opening counts and the same area to three significant figures, but coordinates can differ from the native build in the fourth decimal (sample plan: floor area 62.470 vs 62.469 m2, wall length 39.881 vs 39.879 m, 1,104 vs 1,116 triangles from near-collinear slivers).

## The repository is published as it is

Everything the site needs is committed, including the 77 MB engine runtime under `assets/vendor/pyodide/`. Clone or unzip, push, done. There is no build server, no workflow and no post-clone script: GitHub Pages serves the repository contents directly.

- The binaries are committed as binary files (git stores them untouched; there is no `.gitattributes` text conversion for `.wasm` or `.whl`). Do not run them through any text filter.
- Largest single file: `opencv_python-4.9.0.80-...whl` at 49.5 MB, under GitHub's 100 MB per-file limit. Total repository including history is well under the 1 GB soft limit, but avoid committing the binaries again in future commits: replace them in place with `node scripts/fetch-vendor.mjs` if they ever need updating.
- `.nojekyll` must stay in the repository root. Without it Jekyll processes the tree, which can serve `pyodide.asm.wasm` with the wrong Content-Type and break the floor-plan tool for every visitor.

## Where the site is served from: one setting

`data/brand.config.mjs` has `base: '/'`. That value is applied by the build to every link, every asset, the canonical and hreflang tags, the manifest, the sitemap, the service worker precache and the service worker scope.

- Publishing as a GitHub project page at `https://<user>.github.io/<repo>/` -> set `base: '/<repo>/'`, run `node scripts/build.mjs --all`, commit, push.
- Publishing on a domain root, or a `<user>.github.io` repository -> keep `base: '/'`.
- You can also build once without editing the file: `BRAND_BASE=/repo/ node scripts/build.mjs --all`.

This was tested by building with `base: '/repo/'`, serving the result from a sub-directory, and clicking through in Chrome: home, category links, a tool page running real input, search (143 results), and the floor-plan tool, which loaded its whole engine from the sub-path with zero 4xx responses. If `base` does not match where the site actually sits, every link 404s, so set it before the first push.
