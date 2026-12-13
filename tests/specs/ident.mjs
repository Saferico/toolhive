/* tests/specs/ident.mjs — identifier case conversion.
 * The same identifier goes through every direction, so a wrong split shows up
 * as a wrong word list rather than as a plausible-looking string. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'camel-to-snake', async run(t) {
    await t.setValue('[data-input]', 'helloWorldAgain');
    await t.run();
    assert.equal(await t.text(), 'hello_world_again');
    assert.equal((await t.kv())['Word count'], '3');
  } },
  { id: 'snake-to-camel', async run(t) {
    await t.setValue('[data-input]', 'hello_world_again');
    await t.run();
    assert.equal(await t.text(), 'helloWorldAgain');
    assert.equal((await t.kv())['Words found'], 'hello, world, again');
  } },
  { id: 'kebab-to-camel', async run(t) {
    await t.setValue('[data-input]', 'hello-world-again');
    await t.run();
    assert.equal(await t.text(), 'helloWorldAgain');
  } },
  { id: 'camel-to-kebab', async run(t) {
    await t.setValue('[data-input]', 'helloWorldAgain');
    await t.run();
    assert.equal(await t.text(), 'hello-world-again');
    await t.setValue('[data-input]', 'HTTPServerError');
    await t.run();
    assert.equal(await t.text(), 'http-server-error');
  } },
  { id: 'snake-to-kebab', async run(t) {
    await t.setValue('[data-input]', 'hello_world_again');
    await t.run();
    assert.equal(await t.text(), 'hello-world-again');
  } },
  { id: 'kebab-to-snake', async run(t) {
    await t.setValue('[data-input]', 'hello-world-again');
    await t.run();
    assert.equal(await t.text(), 'hello_world_again');
  } },
  { id: 'camel-to-title', async run(t) {
    await t.setValue('[data-input]', 'helloWorldAgain');
    await t.run();
    assert.equal(await t.text(), 'Hello World Again');
  } },
  { id: 'snake-to-title', async run(t) {
    await t.setValue('[data-input]', 'user_first_name');
    await t.run();
    assert.equal(await t.text(), 'User First Name');
  } },
  { id: 'kebab-to-title', async run(t) {
    await t.setValue('[data-input]', 'my-first-post');
    await t.run();
    assert.equal(await t.text(), 'My First Post');
  } },
  { id: 'identifier-words', async run(t) {
    await t.setValue('[data-input]', 'HTTPServerError');
    await t.run();
    assert.equal(await t.text(), 'HTTP\nServer\nError');
    await t.setValue('[data-input]', 'user_firstName-2');
    await t.run();
    assert.equal(await t.text(), 'user\nfirst\nName\n2');
  } },
];
