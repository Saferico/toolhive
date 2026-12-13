# Contributing

## The one rule

A tool is done when a real input produces the right real output, and an automated
check proves it. A page that renders is not a tool.

## Adding a tool

See "Add a tool" in `README.md`. Two edits: the module, the catalogue row. Then a
check in `tests/specs/`.

## What a good tool looks like

- It does the whole job on the device. No fetch to a server, no API key, no upload.
- It handles a real file, not just a text box, when the job is about files.
- It produces something you can use: a download, copyable text, or a visible result.
- It says what it did. Show sizes, counts, page numbers, not just "Done".
- Both languages: every user-visible string goes through `ctx.s()` with `en` and `ar`.
- It fails loudly. Throw an `Error` with a sentence a person can act on.

## Code conventions

- Plain ES modules, no build step, no framework, no dependencies at runtime.
  Vendored libraries only, in `assets/vendor/`, with their licence noted.
- Use the helpers in `assets/js/kit.js` (`mountTextTool`, `mountFileTool`,
  `mountImageTool`, `resultPanel`). They give you the layout, the download
  buttons, the copy button and the test hooks.
- Keep `[data-run]`, `[data-result]`, `[data-output]` and `a[data-download]`
  intact: the tests and the screenshot pass rely on them.

## Checks

```bash
npm run fixtures
npm test
```

A failing check keeps the tool out of `data/live.json`, and the build only
publishes ids in that file. That is deliberate: the published count is the number
that works.
