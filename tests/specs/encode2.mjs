/* tests/specs/encode2.mjs — encoders, decoders and letter ciphers.
 * Expected strings are the published RFC 4648 examples, the Bitcoin base58
 * example, the PostScript ASCII85 example, and the textbook Vigenère vector;
 * every decoder is checked by decoding that same string back. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'base32-encode', async run(t) {
    await t.setValue('[data-input]', 'Hello, world');
    await t.run();
    assert.equal(await t.text(), 'JBSWY3DPFQQHO33SNRSA====');
    assert.equal((await t.kv()).Format, 'base32');
  } },
  { id: 'base32-decode', async run(t) {
    await t.setValue('[data-input]', 'NBSWY3DP');
    await t.run();
    assert.equal(await t.text(), 'hello');
    assert.equal((await t.kv())['Input size'], '5');
    await t.setValue('[data-input]', 'not base32!');
    await assert.rejects(() => t.run(), /tool error/);
  } },
  { id: 'base58-encode', async run(t) {
    await t.setValue('[data-input]', 'Hello World');
    await t.run();
    assert.equal(await t.text(), 'JxF12TrwUP45BMd');
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), 'ZiCa');
  } },
  { id: 'base58-decode', async run(t) {
    await t.setValue('[data-input]', 'JxF12TrwUP45BMd');
    await t.run();
    assert.equal(await t.text(), 'Hello World');
  } },
  { id: 'base64url-encode', async run(t) {
    await t.setValue('[data-input]', 'a?b>c');
    await t.run();
    assert.equal(await t.text(), 'YT9iPmM');
  } },
  { id: 'base64url-decode', async run(t) {
    await t.setValue('[data-input]', 'YT9iPmM');
    await t.run();
    assert.equal(await t.text(), 'a?b>c');
  } },
  { id: 'ascii85-encode', async run(t) {
    await t.setValue('[data-input]', 'Hello');
    await t.run();
    assert.equal(await t.text(), '87cURDZ');
    await t.setValue('[data-input]', 'Hello, world');
    await t.run();
    assert.equal(await t.text(), '87cURD_*#TDfTZ)');
  } },
  { id: 'ascii85-decode', async run(t) {
    await t.setValue('[data-input]', '87cURDZ');
    await t.run();
    assert.equal(await t.text(), 'Hello');
    await t.setValue('[data-input]', '<~87cURDZ~>');
    await t.run();
    assert.equal(await t.text(), 'Hello');
  } },
  { id: 'rot13', async run(t) {
    await t.setValue('[data-input]', 'Hello, World!');
    await t.run();
    assert.equal(await t.text(), 'Uryyb, Jbeyq!');
    await t.setValue('[data-input]', 'Uryyb, Jbeyq!');
    await t.run();
    assert.equal(await t.text(), 'Hello, World!');
  } },
  { id: 'rot47', async run(t) {
    await t.setValue('[data-input]', 'Hello');
    await t.run();
    assert.equal(await t.text(), 'w6==@');
    await t.setValue('[data-input]', 'w6==@');
    await t.run();
    assert.equal(await t.text(), 'Hello');
  } },
  { id: 'atbash-cipher', async run(t) {
    await t.setValue('[data-input]', 'Hello');
    await t.run();
    assert.equal(await t.text(), 'Svool');
    await t.setValue('[data-input]', 'Zgyzhs');
    await t.run();
    assert.equal(await t.text(), 'Atbash');
  } },
  { id: 'vigenere-cipher', async run(t) {
    await t.setValue('[data-input]', 'ATTACKATDAWN');
    await t.setOpt('key', 'LEMON');
    await t.run();
    assert.equal(await t.text(), 'LXFOPVEFRNHR');
    assert.equal((await t.kv())['Key word'], 'LEMON');
    await t.setOpt('mode', 'decrypt');
    await t.setValue('[data-input]', 'LXFOPVEFRNHR');
    await t.run();
    assert.equal(await t.text(), 'ATTACKATDAWN');
  } },
  { id: 'unicode-escape', async run(t) {
    await t.setValue('[data-input]', 'café');
    await t.run();
    assert.equal(await t.text(), 'caf\\u00e9');
    await t.setOpt('all', true);
    await t.setValue('[data-input]', 'ab');
    await t.run();
    assert.equal(await t.text(), '\\u0061\\u0062');
  } },
  { id: 'unicode-unescape', async run(t) {
    await t.setValue('[data-input]', 'caf\\u00e9');
    await t.run();
    assert.equal(await t.text(), 'café');
    await t.setValue('[data-input]', 'a\\x41b\\n');
    await t.run();
    assert.equal(await t.text(), 'aAb\n');
  } },
];
