/* tests/specs/compare.mjs — line diff with exact counts. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'text-compare', async run(t) {
    await t.setValue('[data-input]', 'alpha\nbeta\ngamma\n---\nalpha\ndelta\ngamma\nepsilon');
    await t.run();
    assert.equal(await t.text(), '+ delta\n+ epsilon\n- beta');
    const kv = await t.kv();
    assert.equal(kv.Added, '2');
    assert.equal(kv.Removed, '1');
    await t.setValue('[data-input]', 'same\n---\nsame');
    await t.run();
    assert.equal(await t.text(), '(identical)');
  } },
];
