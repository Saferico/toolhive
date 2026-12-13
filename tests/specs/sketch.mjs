/* tests/specs/sketch.mjs — the sketchplan page: real photo in, real CAD file out.
   Slow by nature (about 20 MB of engine), so it runs on its own. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'sketchplan', timeout: 240000, async run(t) {
    await t.upload('[data-input="file"]', 'plan-photo.jpg');
    const status = await t.run();
    assert.match(status.text, /Plan ready/);
    const kv = await t.kv();
    assert.equal(kv.Rooms, '4');
    assert.equal(kv.Walls, '14');
    assert.equal(kv.Doors, '4');
    assert.equal(kv.Windows, '3');
    assert.equal(kv['Floor area'], '62.47 m²');
    const dl = await t.downloads();
    const names = dl.map((d) => d.filename).sort();
    for (const want of ['plan.dxf', 'plan.json', 'plan.svg', 'model.obj', 'model.gltf', 'preview.png', 'sketchplan.ms']) {
      assert.ok(names.includes(want), `missing ${want} in ${names.join(',')}`);
    }
    const dxf = dl.find((d) => d.filename === 'plan.dxf').bytes.toString('latin1');
    assert.ok(dxf.length > 1000, `dxf too small: ${dxf.length} bytes`);
    assert.ok(dxf.includes('SECTION') && dxf.includes('ENTITIES'), 'dxf missing SECTION/ENTITIES');
    const plan = JSON.parse(dl.find((d) => d.filename === 'plan.json').bytes.toString('utf8'));
    assert.equal(plan.rooms.length, 4);
    assert.equal(plan.walls.length, 14);
    assert.equal(plan.image_size.width, 1412);
    const imgs = await t.images();
    assert.ok(imgs.some((i) => i.w > 0), 'preview image did not render');
  } },
];

export default specs;
