# Vendored libraries

All of these are local files. The site makes no third-party requests.

| File | Library | Version | Licence |
| --- | --- | --- | --- |
| `pdf-lib.esm.js` | [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT |
| `pdfjs/pdf.min.mjs`, `pdfjs/pdf.worker.min.mjs` | [pdf.js](https://github.com/mozilla/pdf.js) | 4.10.38 | Apache-2.0 |
| `fflate.esm.js` | [fflate](https://github.com/101arrowz/fflate) | 0.8.2 | MIT |
| `marked.esm.js` | [marked](https://github.com/markedjs/marked) | 15.0.7 | MIT |
| `qrcode.esm.js` | [qrcode](https://github.com/soldair/node-qrcode) | 1.5.4 | MIT (bundled with esbuild) |

To update one: `npm i <package>@<version>`, copy the file from `node_modules` as
listed above, and re-run `npm test`.
