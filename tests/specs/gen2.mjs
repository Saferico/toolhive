/* tests/specs/gen2.mjs — Arabic filler text and the box-shadow maker. */
import assert from 'node:assert/strict';

async function mustFail(t, pattern) {
  let msg = null;
  try { await t.run(); } catch (e) { msg = e.message; }
  assert.ok(msg, 'expected the tool to refuse this input');
  assert.match(msg, pattern);
}

export const specs = [
  { id: 'arabic-lorem', async run(t) {
    await t.open('arabic-lorem');
    await t.setOpt('paragraphs', 2);
    await t.setOpt('sentences', 2);
    await t.setOpt('words', 5);
    await t.run();
    const text = (await t.text()).replace(/[\u200e\u200f\u202a-\u202e]/g, '');
    const paras = text.split('\n\n');
    assert.equal(paras.length, 2, 'two paragraphs separated by a blank line');
    assert.equal((text.match(/\./g) || []).length, 4, 'four sentences, four full stops');
    for (const p of paras) {
      const sentences = p.split('. ').map((s) => s.trim()).filter(Boolean);
      assert.equal(sentences.length, 2);
      for (const s of sentences) {
        const words = s.replace(/\.$/, '').split(/\s+/);
        assert.equal(words.length, 5, `sentence "${s}" has 5 words`);
        for (const w of words) assert.ok(/^[\u0600-\u06FF]+$/.test(w), `"${w}" is Arabic`);
      }
    }
    const kv = await t.kv();
    assert.equal(kv['Paragraphs'], '2');
    assert.equal(kv['Sentences per paragraph'], '2');
    assert.equal(kv['Words per sentence'], '5');
    assert.equal(kv['Words'], '20');

    await t.setValue('[data-input]', 'ابدأ من هنا');
    await t.setOpt('paragraphs', 1);
    await t.run();
    assert.equal((await t.text()).split('\n\n').length, 1);
    assert.equal((await t.kv())['Words'], '10');
    const withLead = (await t.text()).replace(/[\u200e\u200f\u202a-\u202e]/g, '');
    assert.ok(withLead.startsWith('ابدأ من هنا. '), 'the opening line comes first');
    assert.equal(withLead.split('. ').length, 2, 'the opening line is one of the sentences');
    await t.shot('arabic-lorem');
  } },

  { id: 'box-shadow', async run(t) {
    await t.open('box-shadow');
    await t.setValue('[data-input]', '#00000033');
    await t.run();
    assert.equal(await t.text(), 'box-shadow: 4px 8px 12px 0px #00000033;');
    let kv = await t.kv();
    assert.equal(kv['Offset X'], '4 px');
    assert.equal(kv['Blur'], '12 px');

    await t.setOpt('x', -6);
    await t.setOpt('y', 0);
    await t.setOpt('blur', 24);
    await t.setOpt('spread', 2);
    await t.run();
    assert.equal(await t.text(), 'box-shadow: -6px 0px 24px 2px #00000033;');

    await t.setOpt('inset', true);
    await t.run();
    assert.equal(await t.text(), 'box-shadow: inset -6px 0px 24px 2px #00000033;');

    await t.setOpt('inset', false);
    await t.setOpt('blur', -5);
    await t.run();
    assert.equal(await t.text(), 'box-shadow: -6px 0px 0px 2px #00000033;', 'a negative blur is clamped to 0');

    await t.setValue('[data-input]', '   ');
    await mustFail(t, /shadow colour/);
    await t.setValue('[data-input]', '#0f172a40');
    await t.setOpt('x', 0);
    await t.setOpt('y', 10);
    await t.setOpt('blur', 30);
    await t.setOpt('spread', -4);
    await t.run();
    await t.shot('box-shadow');
  } },
];

export default specs;
