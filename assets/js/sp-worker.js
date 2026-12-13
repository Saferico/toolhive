/* sp-worker.js — the sketchplan engine, off the main thread.
   Only the sketchplan tool page ever creates this worker; nothing here loads elsewhere. */
const ROOT = new URL('../../', self.location.href).pathname;
const V = ROOT + 'assets/vendor/pyodide/';
const WHEELS = [
  V + 'wheels/ezdxf-1.4.5-py3-none-any.whl',
  V + 'wheels/pyparsing-3.3.3-py3-none-any.whl',
  V + 'wheels/typing_extensions-4.16.0-py3-none-any.whl',
  V + 'wheels/fonttools-4.69.1-py3-none-any.whl',
];
let py = null;
let booting = null;
const post = (type, extra) => self.postMessage({ type, ...(extra || {}) });

async function boot() {
  post('stage', { stage: 'engine' });
  importScripts(V + 'pyodide.js');
  py = await loadPyodide({ indexURL: V });
  post('stage', { stage: 'packages' });
  await py.loadPackage(['numpy', 'opencv-python']);
  await py.loadPackage('micropip');
  await py.runPythonAsync(`import micropip\nawait micropip.install(${JSON.stringify(WHEELS)})`);
  post('stage', { stage: 'unpack' });
  const zip = new Uint8Array(await (await fetch(ROOT + 'assets/sketchplan/engine.zip')).arrayBuffer());
  py.unpackArchive(zip, 'zip', { extractDir: '/sk' });
  await py.runPythonAsync("import sys\nif '/sk' not in sys.path: sys.path.insert(0, '/sk')");
  post('ready', {});
}

const CONVERT = `
import base64, json, time
from sketchplan.engine import convert_bytes
data = open('/photo.jpg','rb').read()
t0 = time.time()
res = convert_bytes(data)
ms = int((time.time()-t0)*1000)
json.dumps({
  'ms': ms,
  'summary': res.summary,
  'skipped': dict(res.skipped),
  'files': {k: base64.b64encode(v).decode() for k, v in res.files.items()},
})
`;

self.onmessage = async (e) => {
  const msg = e.data || {};
  try {
    if (msg.cmd === 'boot') {
      booting = booting || boot();
      await booting;
      return;
    }
    if (msg.cmd === 'convert') {
      booting = booting || boot();
      await booting;
      post('stage', { stage: 'reading' });
      py.FS.writeFile('/photo.jpg', new Uint8Array(msg.bytes));
      post('stage', { stage: 'writing' });
      const out = await py.runPythonAsync(CONVERT);
      post('done', JSON.parse(out));
    }
  } catch (err) {
    post('error', { message: String((err && err.message) || err).slice(0, 500) });
  }
};
