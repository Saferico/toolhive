/* tests/specs/hash.mjs — digests and checksums.
 * Every expected digest is the published test vector for "abc", the RFC 4231
 * HMAC vector, or the standard CRC-32/Adler-32 check strings, so a wrong
 * implementation cannot pass. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'md5-hash', async run(t) {
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), '900150983cd24fb0d6963f7d28e17f72');
    const kv = await t.kv();
    assert.equal(kv.Algorithm, 'MD5 (128 bit)');
    assert.equal(kv.Base64, 'kAFQmDzST7DWlj99KOF/cg==');
    await t.setValue('[data-input]', '');
    await t.run();
    assert.equal(await t.text(), 'd41d8cd98f00b204e9800998ecf8427e');
  } },
  { id: 'sha1-hash', async run(t) {
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), 'a9993e364706816aba3e25717850c26c9cd0d89d');
    assert.equal((await t.kv()).Algorithm, 'SHA-1 (160 bit)');
  } },
  { id: 'sha256-hash', async run(t) {
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    await t.setValue('[data-input]', 'Hello, world');
    await t.run();
    assert.equal(await t.text(), '4ae7c3b6ac0beff671efa8cf57386151c06e58ca53a78d83f36107316cec125f');
  } },
  { id: 'sha384-hash', async run(t) {
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7');
  } },
  { id: 'sha512-hash', async run(t) {
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f');
    assert.equal((await t.kv()).Algorithm, 'SHA-512 (512 bit)');
  } },
  { id: 'crc32-checksum', async run(t) {
    await t.setValue('[data-input]', 'The quick brown fox jumps over the lazy dog');
    await t.run();
    assert.equal(await t.text(), '414fa339');
    const kv = await t.kv();
    assert.equal(kv['Input size'], '43 bytes');
    assert.equal(kv['Checksum (decimal)'], String(parseInt('414fa339', 16)));
    await t.setValue('[data-input]', '123456789');
    await t.run();
    assert.equal(await t.text(), 'cbf43926');
  } },
  { id: 'adler32-checksum', async run(t) {
    await t.setValue('[data-input]', 'Wikipedia');
    await t.run();
    assert.equal(await t.text(), '11e60398');
    await t.setValue('[data-input]', 'abc');
    await t.run();
    assert.equal(await t.text(), '024d0127');
  } },
  { id: 'hmac-sha256', async run(t) {
    await t.setValue('[data-input]', 'what do ya want for nothing?');
    await t.setOpt('key', 'Jefe');
    await t.run();
    assert.equal(await t.text(), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
    assert.equal((await t.kv()).Algorithm, 'HMAC-SHA256 (256 bit)');
    await t.setValue('[data-input]', 'abc');
    await t.setOpt('key', 'secret');
    await t.run();
    assert.equal(await t.text(), '9946dad4e00e913fc8be8e5d3f7e110a4a9e832f83fb09c345285d78638d8a0e');
  } },
];
