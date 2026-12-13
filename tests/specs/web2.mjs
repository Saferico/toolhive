/* tests/specs/web2.mjs — QR, XML, HTTP status, OG tags, units. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'qr-code', async run(t) {
    await t.open('qr-code');
    await t.setValue('[data-input]', 'https://example.com');
    await t.run();
    const kv = await t.kv();
    const modules = Number(kv.Modules.split(' × ')[0]);
    assert.ok(modules >= 21 && (modules - 21) % 4 === 0, `modules should be a QR size, got ${modules}`);
    assert.equal(kv.Version, String((modules - 17) / 4));
    assert.equal(kv.Characters, '19');
    assert.equal(kv['Error correction'], 'M');

    const found = await t.page.evaluate((n) => {
      const img = document.querySelector('[data-output-image]');
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const scale = Math.round(c.width / (n + 8));
      const at = (mx, my) => {
        const d = g.getImageData((mx + 4) * scale + Math.floor(scale / 2), (my + 4) * scale + Math.floor(scale / 2), 1, 1).data;
        return d[0] < 128;
      };
      return {
        tlBorder: at(0, 0),
        tlRing: at(1, 1),
        tlCentre: at(3, 3),
        trBorder: at(n - 1, 0),
        blBorder: at(0, n - 1),
      };
    }, modules);
    assert.equal(found.tlBorder, true, 'top-left finder border should be dark');
    assert.equal(found.tlRing, false, 'the ring inside the finder should be light');
    assert.equal(found.tlCentre, true, 'the finder centre should be dark');
    assert.equal(found.trBorder, true, 'top-right finder');
    assert.equal(found.blBorder, true, 'bottom-left finder');

    // A scanner reads the quiet zone as paper. Check it is opaque, and that the
    // code still reads after compositing onto a black page (dark theme, dark viewer).
    const paper = await t.page.evaluate((n) => {
      const img = document.querySelector('[data-output-image]');
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const scale = Math.round(c.width / (n + 8));
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) clear += 1;
      const quiet = g.getImageData(Math.floor(scale / 2), Math.floor(scale / 2), 1, 1).data;
      // composite onto black the way a dark viewer would
      const k = document.createElement('canvas');
      k.width = c.width; k.height = c.height;
      const kg = k.getContext('2d');
      kg.fillStyle = '#000000';
      kg.fillRect(0, 0, k.width, k.height);
      kg.drawImage(img, 0, 0);
      const at = (x, y) => kg.getImageData(x, y, 1, 1).data;
      const q = at(Math.floor(scale / 2), Math.floor(scale / 2));
      const centre = at((3 + 4) * scale + Math.floor(scale / 2), (3 + 4) * scale + Math.floor(scale / 2));
      return { clear, quiet: [quiet[0], quiet[1], quiet[2], quiet[3]], onBlackQuiet: q[0], onBlackCentre: centre[0] };
    }, modules);
    assert.equal(paper.clear, 0, 'every pixel of the PNG must be fully opaque');
    assert.deepEqual(paper.quiet, [255, 255, 255, 255], 'the quiet border must be white paper');
    assert.ok(paper.onBlackQuiet > 240, `the quiet border must stay white on a dark page, got ${paper.onBlackQuiet}`);
    assert.ok(paper.onBlackCentre < 20, `the finder centre must stay black on a dark page, got ${paper.onBlackCentre}`);
    await t.shot('qr-code');
  } },

  { id: 'xml-to-json', async run(t) {
    await t.open('xml-to-json');
    await t.setValue('[data-input]', '<catalog><book id="1"><title>Dune</title></book><book id="2"><title>Emma</title></book></catalog>');
    await t.run();
    const json = JSON.parse(await t.text());
    assert.deepEqual(json, { catalog: { book: [{ '@id': '1', title: 'Dune' }, { '@id': '2', title: 'Emma' }] } });
    const kv = await t.kv();
    assert.equal(kv['Root element'], 'catalog');
    assert.equal(kv.Elements, '5');
    assert.equal(kv.Attributes, '2');
    await t.setValue('[data-input]', '<a><b></a>');
    await mustFail(t, /well-formed/);
    await t.setValue('[data-input]', '<catalog><book id="1"><title>Dune</title></book><book id="2"><title>Emma</title></book></catalog>');
    await t.run();
    await t.shot('xml-to-json');
  } },

  { id: 'http-status', async run(t) {
    await t.open('http-status');
    await t.setValue('[data-input]', '404');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv.Code, '404');
    assert.equal(kv.Name, 'Not Found');
    assert.equal(kv.Family, '4xx');
    await t.setValue('[data-input]', '5xx');
    await t.run();
    const rows = (await t.text()).split('\n').filter(Boolean);
    assert.equal(rows.length, 7);
    assert.ok(rows[0].startsWith('500\t'));
    await t.setValue('[data-input]', 'teapot');
    await t.run();
    assert.equal((await t.text()).split('\n').filter(Boolean).length, 1);
    await t.setValue('[data-input]', 'zzz');
    await mustFail(t, /No status code/);
    await t.setValue('[data-input]', '404');
    await t.run();
    await t.shot('http-status');
  } },

  { id: 'og-preview', async run(t) {
    await t.open('og-preview');
    await t.setValue('[data-input]', 'Dune, a review\nWhat the desert does to a family.\nhttps://example.com/dune');
    await t.setOpt('site', 'Example');
    await t.run();
    const out = await t.text();
    const lines = out.split('\n');
    assert.equal(lines[0], '<meta property="og:title" content="Dune, a review">');
    assert.equal(lines[1], '<meta property="og:description" content="What the desert does to a family.">');
    assert.ok(lines.includes('<meta property="og:site_name" content="Example">'));
    assert.ok(lines.includes('<meta name="twitter:card" content="summary">'));
    assert.equal((await t.kv()).Tags, '8');
    await t.shot('og-preview');
  } },

  { id: 'unit-convert', async run(t) {
    await t.open('unit-convert');
    await t.setValue('[data-input]', '1');
    await t.run();
    assert.equal(await t.text(), '1 km = 1000 m');
    await t.setOpt('from', 'lb');
    await t.setOpt('to', 'kg');
    await t.run();
    assert.equal(await t.text(), '1 lb = 0.45359237 kg');
    await t.setOpt('from', 'C');
    await t.setOpt('to', 'F');
    await t.setValue('[data-input]', '100');
    await t.run();
    assert.equal(await t.text(), '100 C = 212 F');
    await t.setOpt('from', 'km');
    await t.setOpt('to', 'kg');
    await mustFail(t, /different things/);
    await t.setOpt('from', 'mi');
    await t.setOpt('to', 'km');
    await t.setValue('[data-input]', '26.2');
    await t.run();
    assert.equal(await t.text(), '26.2 mi = 42.1648128 km');
    await t.shot('unit-convert');
  } },
];
