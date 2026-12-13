/* tests/specs/thin3.mjs — placeholder SVG, colour mixing, time zones, path cleaning. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'placeholder-image', async run(t) {
    await t.open('placeholder-image');
    await t.setValue('[data-input]', '');
    await t.run();
    let dl = await t.downloads();
    assert.equal(dl.length, 1);
    assert.equal(dl[0].filename, 'placeholder-600x400.svg');
    assert.equal(
      dl[0].bytes.toString('utf8'),
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#3366cc"/><text x="300" y="200" font-family="sans-serif" font-size="50" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">600 × 400</text></svg>',
    );
    let kv = await t.kv();
    assert.equal(kv['Size'], '600 × 400');
    assert.equal(kv['File size'], `${dl[0].bytes.length} bytes`);
    const img = await t.images();
    assert.deepEqual(img, [{ w: 600, h: 400 }]);

    await t.setValue('[data-input]', 'Hello <Ada> & co');
    await t.setOpt('w', 1200);
    await t.setOpt('hgt', 630);
    await t.setOpt('bg', '#f00');
    await t.setOpt('fg', '#123456');
    await t.run();
    dl = await t.downloads();
    const svg = dl[0].bytes.toString('utf8');
    assert.equal(dl[0].filename, 'placeholder-1200x630.svg');
    assert.ok(svg.includes('width="1200" height="630"'), svg.slice(0, 120));
    assert.ok(svg.includes('fill="#ff0000"'), '3-digit hex expands');
    assert.ok(svg.includes('fill="#123456"'));
    assert.ok(svg.includes('>Hello &lt;Ada&gt; &amp; co</text>'), 'text is escaped');
    assert.deepEqual(await t.images(), [{ w: 1200, h: 630 }]);

    await t.setOpt('w', 10);
    await mustFail(t, /between 16 and 4000/);
    await t.setOpt('w', 1200);
    await t.run();
    await t.shot('placeholder-image');
  } },

  { id: 'colour-mix', async run(t) {
    await t.open('colour-mix');
    await t.setValue('[data-input]', '#000000\n#ffffff');
    await t.run();
    assert.equal(await t.text(), '#000000 + #ffffff at 50% → #808080');
    let kv = await t.kv();
    assert.equal(kv['Mixed colour'], '#808080');
    assert.equal(kv['Red'], '128');
    assert.equal(kv['Green'], '128');
    assert.equal(kv['Blue'], '128');
    await t.setOpt('ratio', 25);
    await t.run();
    assert.equal(await t.text(), '#000000 + #ffffff at 25% → #404040');
    await t.setValue('[data-input]', '#3366cc\n#ffffff');
    await t.run();
    assert.equal((await t.kv())['Mixed colour'], '#668cd9');
    await t.setValue('[data-input]', '#abc\n#FFF');
    await t.setOpt('ratio', 100);
    await t.run();
    assert.equal((await t.kv())['Mixed colour'], '#ffffff');
    await t.setValue('[data-input]', 'red\nblue');
    await mustFail(t, /two hex colours/);
    await t.setValue('[data-input]', '#3366cc\n#ffffff');
    await t.setOpt('ratio', 40);
    await t.run();
    await t.shot('colour-mix');
  } },

  { id: 'timezone-convert', async run(t) {
    await t.open('timezone-convert');
    await t.setValue('[data-input]', '2026-12-11 09:00');
    await t.setOpt('from', 'Africa/Cairo');
    await t.setOpt('to', 'America/New_York');
    await t.run();
    let kv = await t.kv();
    assert.equal(kv['Converted time'], '2026-12-11 02:00');
    assert.equal(kv['Time difference'], '-7 h');
    assert.equal(kv['From'], 'Africa/Cairo (UTC+2)');
    assert.equal(kv['To'], 'America/New_York (UTC-5)');
    assert.equal(kv['In UTC'], '2026-12-11 07:00');

    await t.setOpt('to', 'Asia/Tokyo');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Converted time'], '2026-12-11 16:00');
    assert.equal(kv['Time difference'], '+7 h');

    await t.setValue('[data-input]', '2026-12-11 00:00');
    await t.setOpt('from', 'UTC');
    await t.setOpt('to', 'Asia/Kolkata');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Converted time'], '2026-12-11 05:30');
    assert.equal(kv['Time difference'], '+5.5 h');

    await t.setValue('[data-input]', '2026-07-01 12:00');
    await t.setOpt('from', 'Europe/London');
    await t.setOpt('to', 'America/Los_Angeles');
    await t.run();
    kv = await t.kv();
    assert.equal(kv['Converted time'], '2026-07-01 04:00', 'summer offsets');
    assert.equal(kv['Time difference'], '-8 h');

    await t.setValue('[data-input]', '11/12/2026 9am');
    await mustFail(t, /YYYY-MM-DD HH:MM/);
    await t.setValue('[data-input]', '2026-12-11 09:00');
    await t.setOpt('from', 'Africa/Cairo');
    await t.setOpt('to', 'America/New_York');
    await t.run();
    await t.shot('timezone-convert');
  } },

  { id: 'path-normalize', async run(t) {
    await t.open('path-normalize');
    await t.setValue('[data-input]', '/a//b/./c/../d\ndocs/../notes.txt\n../../x\n/a/b/');
    await t.run();
    assert.equal(await t.text(), '/a/b/d\nnotes.txt\n../../x\n/a/b/');
    let kv = await t.kv();
    assert.equal(kv['Paths'], '4');
    assert.equal(kv['Changed'], '2');
    assert.equal(kv['Write the result for'], 'Linux / macOS');

    await t.setOpt('style', 'windows');
    await t.setValue('[data-input]', 'C:\\Users\\\\Ada\\..\\Bob\n\\\\server\\\\share\\x');
    await t.run();
    assert.equal(await t.text(), 'C:\\Users\\Bob\n\\\\server\\share\\x');
    assert.equal((await t.kv())['Write the result for'], 'Windows');

    await t.setOpt('style', 'posix');
    await t.setValue('[data-input]', 'C:\\Users\\Ada\\docs');
    await t.run();
    assert.equal(await t.text(), 'C:/Users/Ada/docs');

    await t.setValue('[data-input]', '   ');
    await mustFail(t, /Nothing to clean up/);
    await t.setValue('[data-input]', '/home/ada//docs/../notes.txt');
    await t.run();
    await t.shot('path-normalize');
  } },
];

export default specs;
